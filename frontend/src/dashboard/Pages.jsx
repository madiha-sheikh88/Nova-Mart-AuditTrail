import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api";

const errorText = (e) => e.response?.data?.message || "Something went wrong";

// load a list from the backend
function useList(url) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(Boolean(url));
  const load = useCallback(() => {
    if (!url) return;
    api.get(url).then((r) => setRows(r.data)).catch((e) => toast.error(errorText(e))).finally(() => setLoading(false));
  }, [url]);
  useEffect(() => { load(); }, [load]);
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

function Table({ head, rows, loading }) {
  if (loading) return <p className="muted">Loading...</p>;
  if (!rows.length) return <p className="muted">No records yet.</p>;
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map(({ id, cells }) => <tr key={id}>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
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
  const approve = (id, role) => run(api.patch(`/auth/requests/${id}/approve`, { role }), "Approved", requests.load);

  return (
    <Panel title="Pending access requests">
      <Table loading={requests.loading} head={["Name", "Email", "Action"]} rows={requests.rows.map((u) => ({
        id: u._id,
        cells: [u.name, u.email,
          <div className="row-actions">
            <button className="primary-btn" onClick={() => approve(u._id, "auditor")}>Approve as auditor</button>
            <button className="secondary-btn" onClick={() => approve(u._id, "manager")}>Approve as manager</button>
            <button className="secondary-btn" onClick={() => run(api.patch(`/auth/requests/${u._id}/reject`), "Rejected", requests.load)}>Reject</button>
          </div>],
      }))} />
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
            <input name="title" placeholder="Audit title" required />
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
        <Table loading={findings.loading} head={["Finding", "Description", "Audit", "Severity", "Category"]} rows={findings.rows.map((f) => ({
          id: f._id,
          cells: [f.title, f.description, f.audit?.title, <span className="pill">{f.severity}</span>, f.category],
        }))} />
      </Panel>
    </>
  );
}

// ===== PROOF PICTURES =====
function Proof({ actionId, canUpload }) {
  const [files, setFiles] = useState(null);
  const show = () => api.get(`/evidence/action/${actionId}`).then((r) => setFiles(r.data)).catch((e) => toast.error(errorText(e)));
  const upload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const data = new FormData();
    data.append("type", "action");
    data.append("refId", actionId);
    data.append("file", file);
    e.target.value = "";
    run(api.post("/evidence", data), "Proof uploaded", show);
  };

  return (
    <div className="proof">
      {canUpload && <label className="secondary-btn">Upload proof<input type="file" accept="image/*,.pdf" onChange={upload} hidden /></label>}
      <button className="secondary-btn" onClick={show}>View proof</button>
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
  const review = (id, status) => run(api.patch(`/actions/${id}/review`, { status }), "Reviewed", actions.load);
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
          cells: [a.task, a.finding?.title, new Date(a.dueDate).toLocaleDateString("en-GB"), <span className="pill">{a.status}</span>, next(a), <Proof actionId={a._id} canUpload={manager && a.status !== "approved"} />],
        }))} />
      </Panel>
    </>
  );
}

export const PAGES = { Branches, Approvals, Audits, Findings, "Corrective Actions": Actions };