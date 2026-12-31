import { Children, useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api";
import Overview from "./Overview"; // brings in the new page
import { jsPDF } from "jspdf"; // creates the PDF
import autoTable from "jspdf-autotable"; // draws tables in it
import { POLICIES } from "./policies"; // the shared list
import { io } from "socket.io-client"; // live connection
const socket = io(); // connect once
socket.on("connect", () => console.log("socket connected")); // shows the connection works


const errorText = (e) => e.response?.data?.message || "Something went wrong";

// load a list from the backend
function useList(url) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(Boolean(url));
  const load = useCallback(() => {
    if (!url) return;
    api.get(url).then((r) => setRows(r.data)).catch((e) => toast.error(errorText(e))).finally(() => setLoading(false));
  }, [url]);
  useEffect(() => {
  load(); // first load
  socket.on("changed", load); // reload when something changes
  return () => socket.off("changed", load); // stop listening on leaving
}, [load]);
  return { rows, loading, load };
}

// save something, show a message, reload
async function run(request, message, after) {
  try { await request; toast.success(message); after(); return true; }
  catch (e) { toast.error(errorText(e)); return false; }
}

async function submit(e, url, message, after) {
  e.preventDefault();
  const form = e.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  if (!data.manager) delete data.manager;
  if (await run(api.post(url, data), message, after)) form.reset();
}

const PER_PAGE = 8;
const FILTERS = ["Status", "Severity", "Level", "Category", "Branch"];
const RANK = { low: 1, medium: 2, high: 3, critical: 4 };

// get the plain text inside a table cell
function textOf(node) {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  if (!node?.props) return "";
  if (node.type === "select") {
    const picked = Children.toArray(node.props.children).find((o) => o.props.value === node.props.value);
    return picked ? textOf(picked.props.children) : "";
  }
  return textOf(node.props.children);
}

// makes dates and severity levels sort in the right order
const sortKey = (cell) => {
  const t = textOf(cell);
  return String(RANK[t] || t.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, "$3-$2-$1"));
};

function Table({ head, rows, loading }) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({});
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(1);

  if (loading) return <p className="muted">Loading...</p>;
  if (!rows.length) return <p className="muted">No records yet.</p>;

  let shown = rows.filter((r) =>
    r.cells.map(textOf).join(" ").toLowerCase().includes(search.toLowerCase()) &&
    Object.entries(filters).every(([i, value]) => !value || textOf(r.cells[i]) === value));

  if (sort) {
    shown = [...shown].sort((a, b) =>
      sortKey(a.cells[sort.col]).localeCompare(sortKey(b.cells[sort.col]), undefined, { numeric: true }) * sort.dir);
  }

  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const current = Math.min(page, pages);
  const visible = shown.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <>
      <div className="data-form">
        <input placeholder="Search..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        {head.map((h, i) => FILTERS.includes(h) && (
          <select key={h} value={filters[i] || ""} onChange={(e) => { setFilters({ ...filters, [i]: e.target.value }); setPage(1); }}>
            <option value="">{h}: all</option>
            {[...new Set(rows.map((r) => textOf(r.cells[i])))].filter(Boolean).map((v) => <option key={v}>{v}</option>)}
          </select>
        ))}
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr>{head.map((h, i) => (
            <th key={h} style={{ cursor: "pointer" }} onClick={() => setSort({ col: i, dir: sort?.col === i ? -sort.dir : 1 })}>
              {h} {sort?.col === i ? (sort.dir === 1 ? "▲" : "▼") : ""}
            </th>
          ))}</tr></thead>
          <tbody>{visible.map(({ id, cells }) => <tr key={id}>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {!shown.length && <p className="muted">No matching records.</p>}
      <div className="row-actions">
        <button className="secondary-btn" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
        <small className="muted">Page {current} of {pages}</small>
        <button className="secondary-btn" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
      </div>
    </>
  );
}

const Panel = ({ title, children }) => (
  <div className="panel page-panel"><div className="section-title"><h3>{title}</h3></div>{children}</div>
);

// ===== BRANCHES =====
function Branches() {
  const branches = useList("/branches");
  const users = useList("/auth/users");
  const managers = users.rows.filter((u) => u.role === "manager" && u.isActive);
  const options = managers.map((m) => <option key={m._id} value={m._id}>{m.name}</option>);

  return (
    <>
      <Panel title="Add branch">
        <form className="data-form" onSubmit={(e) => submit(e, "/branches", "Branch created", branches.load)}>
          <input name="name" placeholder="Branch name" required />
          <input name="city" placeholder="City" required />
          <select name="manager"><option value="">No manager yet</option>{options}</select>
          <button className="primary-btn">Add branch</button>
        </form>
      </Panel>
      <Panel title="Branches">
        <Table loading={branches.loading} head={["Branch", "City", "Manager"]} rows={branches.rows.map((b) => ({
          id: b._id,
          cells: [b.name, b.city,
          <select value={b.manager?._id || ""} onChange={(e) => run(api.patch(`/branches/${b._id}/manager`, { manager: e.target.value }), "Manager assigned", branches.load)}>
            <option value="" disabled>Choose manager</option>{options}
          </select>],
        }))} />
      </Panel>
    </>
  );
}

// ===== APPROVALS =====
function Approvals() {
  const requests = useList("/auth/requests");
  const approve = (id, name, role) => window.confirm(`Approve ${name} as ${role}?`) &&
    run(api.patch(`/auth/requests/${id}/approve`, { role }), "Approved", requests.load);
  const reject = (id, name) => window.confirm(`Reject ${name}'s request?`) &&
    run(api.patch(`/auth/requests/${id}/reject`), "Rejected", requests.load);

  return (
    <Panel title="Pending access requests">
      <Table loading={requests.loading} head={["Name", "Email", "Action"]} rows={requests.rows.map((u) => ({
        id: u._id,
        cells: [u.name, u.email,
        <div className="row-actions">
          <button className="primary-btn" onClick={() => approve(u._id, u.name, "auditor")}>Approve as auditor</button>
          <button className="secondary-btn" onClick={() => approve(u._id, u.name, "manager")}>Approve as manager</button>
          <button className="secondary-btn" onClick={() => reject(u._id, u.name)}>Reject</button>
        </div>],
      }))} />
    </Panel>
  );
}
// ===== AUDIT CHECKLIST (auditor) =====
const CATEGORY = { CSH: "financial", ITS: "it-security", SAF: "compliance", INV: "operational", HR: "compliance" }; // rule ID to finding category

function Checklist({ audits }) {
  const [auditId, setAuditId] = useState(""); // chosen audit
  const findings = useList("/findings"); // to know what is already added
  const audit = audits.find((a) => a._id === auditId); // the chosen audit
  const policy = audit && POLICIES.find((p) => audit.title.includes(p.code)); // its policy

  const addFinding = ([id, requirement, question, evidence, , risk]) => // runs when "No" is clicked
    run(api.post("/findings", {
      audit: auditId, // which audit
      title: `${id}: ${requirement}`, // finding name
      description: `Checklist failed: ${question} Evidence expected: ${evidence}.`, // what went wrong
      severity: risk.toLowerCase(), // High becomes high
      category: CATEGORY[id.split("-")[0]], // SAF-1 gives SAF
    }), "Finding added", findings.load);

  return (
    <Panel title="Audit checklist">
      <div className="data-form">
        <select value={auditId} onChange={(e) => setAuditId(e.target.value)}>
          <option value="">Choose audit</option>
          {audits.filter((a) => POLICIES.some((p) => a.title.includes(p.code))).map((a) => ( // checklist audits only
            <option key={a._id} value={a._id}>{a.title} - {a.branch?.name}</option>
          ))}
        </select>
      </div>

      {policy && policy.rules.map((rule) => { // one question per rule
        const added = findings.rows.some((f) => f.audit?._id === auditId && f.title.startsWith(`${rule[0]}:`)); // already a finding?
        return (
          <div className="activity-row" key={rule[0]}>
            <div style={{ flex: 1 }}><b>{rule[0]}: {rule[2]}</b><small>Check: {rule[3]}</small></div>
            {added
              ? <span className="pill">Finding added</span>
              : <button className="secondary-btn" onClick={() => addFinding(rule)}>No, add finding</button>}
          </div>
        );
      })}
    </Panel>
  );
}
// ===== AUDITS =====
function Audits({ user }) {
  const isAdmin = user.role === "admin";
  const audits = useList(isAdmin ? "/audits" : "/audits/mine");
  const branches = useList(isAdmin ? "/branches" : null);
  const users = useList(isAdmin ? "/auth/users" : null);

  const status = (a) => user.role === "auditor"
    ? <select value={a.status} onChange={(e) => run(api.patch(`/audits/${a._id}/status`, { status: e.target.value }), "Status updated", audits.load)}>
      <option value="pending">Pending</option><option value="in-progress">In progress</option><option value="completed">Completed</option>
    </select>
    : <span className="pill">{a.status}</span>;

  return (
    <>
      {isAdmin && (
        <Panel title="Schedule audit">
          <form className="data-form" onSubmit={(e) => submit(e, "/audits", "Audit created", audits.load)}>
            <select name="title" required>
              <option value="">Choose checklist</option>
              {POLICIES.map((p) => { // one option per policy
                const title = `${p.title} (${p.code})`; // saved as the audit title
                return <option key={p.code} value={title}>{title}</option>;
              })}
            </select>
            <select name="branch" required><option value="">Choose branch</option>
              {branches.rows.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
            </select>
            <select name="auditor" required><option value="">Choose auditor</option>
              {users.rows.filter((u) => u.role === "auditor" && u.isActive).map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
            </select>
            <input name="dueDate" type="date" required />
            <button className="primary-btn">Create audit</button>
          </form>
        </Panel>
      )}
      <Panel title="Audits">
        <Table loading={audits.loading} head={["Title", "Branch", "Auditor", "Due date", "Status"]} rows={audits.rows.map((a) => ({
          id: a._id,
          cells: [a.title, a.branch?.name, a.auditor?.name || user.name, new Date(a.dueDate).toLocaleDateString("en-GB"), status(a)],
        }))} />
      </Panel>
      {user.role === "auditor" && <Checklist audits={audits.rows} />}
    </>
  );
}

// ===== FINDINGS =====
function Findings({ user }) {
  const auditor = user.role === "auditor";
  const findings = useList("/findings");
  const audits = useList(auditor ? "/audits/mine" : null);

  return (
    <>
      {auditor && (
        <Panel title="Record finding">
          <form className="data-form" onSubmit={(e) => submit(e, "/findings", "Finding saved", findings.load)}>
            <select name="audit" required><option value="">Choose audit</option>
              {audits.rows.map((a) => <option key={a._id} value={a._id}>{a.title}</option>)}
            </select>
            <input name="title" placeholder="Title" required />
            <input name="description" placeholder="Description" required />
            <select name="severity">{["low", "medium", "high", "critical"].map((s) => <option key={s}>{s}</option>)}</select>
            <select name="category">{["financial", "operational", "it-security", "compliance"].map((s) => <option key={s}>{s}</option>)}</select>
            <button className="primary-btn">Save finding</button>
          </form>
        </Panel>
      )}
      <Panel title="Findings">
        <Table loading={findings.loading} head={["Finding", "Description", "Audit", "Severity", "Category", "Evidence"]} rows={findings.rows.map((f) => ({
          id: f._id,
          cells: [f.title, f.description, f.audit?.title, <span className="pill">{f.severity}</span>, f.category,
          <Proof type="finding" id={f._id} canUpload={auditor} />],
        }))} />
      </Panel>
    </>
  );
}

// ===== PROOF PICTURES =====
function Proof({ type = "action", id, canUpload }) {
  const [files, setFiles] = useState(null);
  const show = () => api.get(`/evidence/${type}/${id}`).then((r) => setFiles(r.data)).catch((e) => toast.error(errorText(e)));
  const toggle = () => (files ? setFiles(null) : show());
  const upload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const data = new FormData();
    data.append("type", type);
    data.append("refId", id);
    data.append("file", file);
    e.target.value = "";
    run(api.post("/evidence", data), "Proof uploaded", show);
  };

  return (
    <div className="proof">
      {canUpload && <label className="secondary-btn">Upload proof<input type="file" accept="image/*,.pdf" onChange={upload} hidden /></label>}
      <button className="secondary-btn" onClick={toggle}>{files ? "Hide proof" : "View proof"}</button>
      {files?.length === 0 && <small className="muted">No proof yet</small>}
      {files?.map((f) => (
        <a key={f._id} href={f.url} target="_blank" rel="noreferrer">
          {/\.(png|jpe?g|webp|gif)$/i.test(f.url) ? <img src={f.url} alt={f.fileName} /> : f.fileName}
        </a>
      ))}
    </div>
  );
}

// ===== CORRECTIVE ACTIONS =====
function Actions({ user }) {
  const auditor = user.role === "auditor";
  const manager = user.role === "manager";
  const actions = useList("/actions");
  const findings = useList(auditor ? "/findings" : null);
  const review = (id, status) => window.confirm(`Mark this action as ${status}?`) &&
    run(api.patch(`/actions/${id}/review`, { status }), "Reviewed", actions.load);
  const respond = (e, id) => {
    e.preventDefault();
    const response = new FormData(e.currentTarget).get("response");
    run(api.patch(`/actions/${id}/submit`, { response }), "Submitted", actions.load);
  };

  const next = (a) => {
    if (manager && ["pending", "rejected"].includes(a.status))
      return <form className="data-form" onSubmit={(e) => respond(e, a._id)}><input name="response" placeholder="Your response" required /><button className="primary-btn">Submit</button></form>;
    if (auditor && a.status === "submitted")
      return <div className="row-actions"><button className="primary-btn" onClick={() => review(a._id, "approved")}>Approve</button><button className="secondary-btn" onClick={() => review(a._id, "rejected")}>Reject</button></div>;
    return a.response || "-";
  };

  return (
    <>
      {auditor && (
        <Panel title="Assign corrective action">
          <form className="data-form" onSubmit={(e) => submit(e, "/actions", "Action assigned", actions.load)}>
            <select name="finding" required><option value="">Choose finding</option>
              {findings.rows.map((f) => <option key={f._id} value={f._id}>{f.title}</option>)}
            </select>
            <input name="task" placeholder="What must be done" required />
            <input name="dueDate" type="date" required />
            <button className="primary-btn">Assign</button>
          </form>
        </Panel>
      )}
      <Panel title="Corrective actions">
        <Table loading={actions.loading} head={["Task", "Finding", "Due date", "Status", "Response", "Proof"]} rows={actions.rows.map((a) => ({
          id: a._id,
          cells: [a.task, a.finding?.title, new Date(a.dueDate).toLocaleDateString("en-GB"), <span className="pill">{a.status}</span>, next(a), <Proof id={a._id} canUpload={manager && a.status !== "approved"} />],
        }))} />
      </Panel>
    </>
  );
}

// ===== RISKS =====
function Risks() {
  const risks = useList("/risks");
  const branches = useList("/branches");
  const scale = [1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>);

  return (
    <>
      <Panel title="Add risk">
        <form className="data-form" onSubmit={(e) => submit(e, "/risks", "Risk saved", risks.load)}>
          <input name="title" placeholder="Risk title" required />
          <select name="branch" required><option value="">Choose branch</option>
            {branches.rows.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
          </select>
          <input name="requirement" placeholder="Related requirement" />
          <select name="likelihood" required><option value="">Likelihood (1-5)</option>{scale}</select>
          <select name="impact" required><option value="">Impact (1-5)</option>{scale}</select>
          <button className="primary-btn">Save risk</button>
        </form>
      </Panel>
      <Panel title="Risk register">
        <Table loading={risks.loading} head={["Risk", "Branch", "Requirement", "Likelihood", "Impact", "Score", "Level"]} rows={risks.rows.map((r) => ({
          id: r._id,
          cells: [r.title, r.branch?.name, r.requirement || "-", r.likelihood, r.impact, r.score, <span className="pill">{r.level}</span>],
        }))} />
      </Panel>
    </>
  );
}
// ===== fill rule =====

const DAYS = { Daily: 1, Weekly: 7, Monthly: 30, Quarterly: 90, "Half-yearly": 180 }; // frequency as days
const RULES = POLICIES.flatMap((p) => p.rules); // all requirements in one list

function fillRule(e) { // runs when a requirement is chosen
  const rule = RULES.find((r) => r[0] === e.target.value); // find it by ID
  if (!rule) return; // nothing chosen
  const fields = e.target.form.elements; // the form's boxes
  fields.policyCode.value = rule[0]; // ID, like SAF-1
  fields.title.value = rule[1]; // requirement text
  fields.everyDays.value = DAYS[rule[4]]; // days from frequency
}
// ===== COMPLIANCE =====
function ComplianceItems({ user }) {
  const admin = user.role === "admin";
  const manager = user.role === "manager";
  const items = useList("/compliance");
  const branches = useList(admin ? "/branches" : null);

  return (
    <>
      {admin && (
        <Panel title="Add compliance item">
          <form className="data-form" onSubmit={(e) => submit(e, "/compliance", "Item saved", items.load)}>
            <select required onChange={fillRule}>
              <option value="">Choose requirement</option>
              {POLICIES.map((p) => ( // one group per policy
                <optgroup key={p.code} label={p.title}>
                  {p.rules.map((r) => <option key={r[0]} value={r[0]}>{r[0]} - {r[1]} ({r[4]})</option>)}
                </optgroup>
              ))}
            </select>
            <input type="hidden" name="title" />
            <input type="hidden" name="policyCode" />
            <select name="branch" required><option value="">Choose branch</option>
              {branches.rows.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
            </select>
            <input name="everyDays" type="number" min="1" placeholder="Repeat every (days)" required />
            <input name="nextDue" type="date" required />
            <button className="primary-btn">Save item</button>
          </form>
        </Panel>
      )}
      <Panel title="Compliance">
        {admin && <button className="primary-btn" onClick={() => run(api.post("/compliance/remind"), "Reminders processed", items.load)}>Email reminders</button>}
        <Table loading={items.loading} head={["Title", "Next due", "Status", "Last done", "Action", "Policy", "Branch", "Proof"]} rows={items.rows.map((c) => {
          const last = c.history?.at(-1)?.doneAt;
          const lastText = last ? new Date(last).toLocaleDateString("en-GB") : "Never";
          const doneToday = last && new Date(last).toDateString() === new Date().toDateString();
          return {
            id: c._id,
            cells: [c.title, new Date(c.nextDue).toLocaleDateString("en-GB"), <span className="pill">{c.status}</span>, lastText,
            !manager ? "-" : doneToday ? <span className="pill">✓ Done today</span> : <button className="primary-btn" onClick={() => run(api.patch(`/compliance/${c._id}/done`), "Marked done", items.load)}>Mark done</button>,
            c.policyCode, c.branch?.name, <Proof type="compliance" id={c._id} canUpload={manager} />],
          };
        })} />
      </Panel>
    </>
  );
}
function ActivityLogs() {
  const logs = useList("/logs"); // load the logs
  return (
    <Panel title="Activity logs">
      <Table loading={logs.loading} head={["When", "User", "Role", "Action", "Details"]} rows={logs.rows.map((l) => ({
        id: l._id, // row key
        cells: [new Date(l.createdAt).toLocaleString("en-GB"), l.user?.name || "-", l.user?.role || "-", l.action, l.details || "-"], // columns
      }))} />
    </Panel>
  );
}
// ===== CSV DOWNLOAD =====
function downloadCSV(fileName, table) { // table = list of rows
  const clean = (value) => { // makes one cell safe
    let text = String(value); // turn into text
    if (text.length > 1 && /^[=+\-@]/.test(text)) text = "'" + text; // stop Excel running it as a formula
    return `"${text.replace(/"/g, '""')}"`; // wrap in quotes, double any inner quotes
  };
  const csv = table.map((row) => row.map(clean).join(",")).join("\r\n"); // commas between cells, new line per row
  const file = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }); // create the file in memory
  const link = document.createElement("a"); // invisible link
  link.href = URL.createObjectURL(file); // point it at the file
  link.download = fileName; // name of the saved file
  link.click(); // start the download
  URL.revokeObjectURL(link.href); // free the memory
}

// ===== PDF REPORT =====
function downloadPDF(audit, findings, actions) {
  const doc = new jsPDF(); // blank A4 page
  const date = (d) => new Date(d).toLocaleDateString("en-GB"); // readable date

  doc.setFontSize(18); // big text
  doc.text("Nova Mart - Audit Report", 14, 18); // heading (words, left, top)

  autoTable(doc, { // details table
    startY: 26, // below the heading
    body: [
      ["Audit", audit.title],
      ["Branch", audit.branch?.name || "-"],
      ["Auditor", audit.auditor?.name || "-"],
      ["Due date", date(audit.dueDate)],
      ["Status", audit.status],
    ],
  });

  autoTable(doc, { // findings table
    startY: doc.lastAutoTable.finalY + 8, // below the previous table
    head: [["Finding", "Severity", "Category", "Description"]],
    body: findings.length
      ? findings.map((f) => [f.title, f.severity, f.category, f.description]) // one row each
      : [["No findings", "-", "-", "-"]], // shown when empty
    headStyles: { fillColor: [28, 28, 28], textColor: [255, 206, 0] }, // your theme colours
  });

  autoTable(doc, { // actions table
    startY: doc.lastAutoTable.finalY + 8, // below findings
    head: [["Corrective action", "Status", "Due", "Response"]],
    body: actions.length
      ? actions.map((a) => [a.task, a.status, date(a.dueDate), a.response || "-"]) // one row each
      : [["No actions", "-", "-", "-"]], // shown when empty
    headStyles: { fillColor: [28, 28, 28], textColor: [255, 206, 0] }, // same colours
  });

  doc.save(`${audit.title}-report.pdf`); // download it
}

// ===== AUDIT SUMMARIES =====
function Summaries({ user }) {
  const audits = useList(user.role === "admin" ? "/audits" : "/audits/mine"); // all or own
  const findings = useList("/findings"); // findings
  const actions = useList("/actions"); // corrective actions
  const loading = audits.loading || findings.loading || actions.loading; // wait for all three
  const head = ["Audit", "Branch", "Auditor", "Due", "Status", "Findings", "High/Critical", "Open actions"]; // headings

  const data = audits.rows.map((a) => { // plain values, one row per audit
    const mine = findings.rows.filter((f) => f.audit?._id === a._id); // its findings
    const ids = mine.map((f) => f._id); // their ids
    const open = actions.rows.filter((x) => ids.includes(x.finding?._id) && x.status !== "approved"); // unfinished
    const serious = mine.filter((f) => f.severity === "high" || f.severity === "critical"); // important
    const due = new Date(a.dueDate).toLocaleDateString("en-GB"); // readable date
    return { id: a._id, values: [a.title, a.branch?.name || "-", a.auditor?.name || "-", due, a.status, mine.length, serious.length, open.length] }; // same order as head
  });

  const rows = data.map((r, index) => { // rows for the screen
    const audit = audits.rows[index]; // the matching audit
    const mine = findings.rows.filter((f) => f.audit?._id === audit._id); // its findings
    const ids = mine.map((f) => f._id); // their ids
    const its = actions.rows.filter((x) => ids.includes(x.finding?._id)); // all its actions
    const button = <button className="secondary-btn" onClick={() => downloadPDF(audit, mine, its)}>PDF</button>; // report button
    const cells = r.values.map((v, i) => (i === 4 ? <span className="pill">{v}</span> : v)); // status as a pill
    return { id: r.id, cells: [...cells, button] }; // add the button at the end
  });
  return (
    <Panel title="Audit summaries">
      <button className="primary-btn" disabled={loading || !data.length}
        onClick={() => downloadCSV("audit-summaries.csv", [head, ...data.map((r) => r.values)])}>
        Download CSV
      </button>
      <Table loading={loading} head={[...head, "Report"]} rows={rows} />
    </Panel>
  );
}
// ===== POLICIES =====
function Policies() {
  const [search, setSearch] = useState(""); // what is typed
  const shown = POLICIES.filter((p) => // keep matching policies
    JSON.stringify(p).toLowerCase().includes(search.toLowerCase())); // search all its text

  return (
    <>
      <div className="data-form">
        <input placeholder="Search policies..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {shown.length === 0 && <p className="muted">No matching policy.</p>}
      {shown.map((p) => ( // one panel per policy
        <Panel key={p.code} title={`${p.title} (${p.code}) - ${p.department}`}>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>ID</th><th>Requirement</th><th>Checklist question</th><th>Evidence</th><th>Frequency</th><th>Risk if failed</th></tr></thead>
              <tbody>
                {p.rules.map((rule) => ( // one row per requirement
                  <tr key={rule[0]}>{rule.map((cell, i) => <td key={i}>{cell}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ))}
    </>
  );
}
export const PAGES = { Overview, Branches, Approvals, Audits, Findings, Risks, Compliance: ComplianceItems, "Corrective Actions": Actions, "Activity Logs": ActivityLogs, "Audit Summaries": Summaries, Policies }; // menu name: page