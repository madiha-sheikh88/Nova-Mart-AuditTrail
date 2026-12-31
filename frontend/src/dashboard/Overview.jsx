// ================= IMPORTS =================
import { useEffect, useState } from "react"; // state remembers values, effect runs on load
import api from "../api"; // your axios setup
import { io } from "socket.io-client"; // live connection
const socket = io(); // connect once

// ================= HELPERS =================
const COLORS = { critical: "#dc6657", high: "#e9a23b", medium: "#e5ca63", low: "#8eaa92" }; // risk colours
const count = (list, test) => list.filter(test).length; // how many items pass a test
const percent = (part, total) => (total ? Math.round((part / total) * 100) : 0); // safe percentage
const today = () => new Date(new Date().setHours(0, 0, 0, 0)); // today at midnight
const isLate = (a) => a.status !== "completed" && new Date(a.dueDate) < today(); // unfinished and past due
const shortDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }); // like 30 Dec

function healthScore(audits, items, actions) { // higher is better
  const parts = []; // only measures that have data
  if (audits.length) parts.push(percent(count(audits, (a) => !isLate(a)), audits.length)); // audits not late
  if (items.length) parts.push(percent(count(items, (i) => i.status !== "overdue"), items.length)); // compliance on time
  if (actions.length) parts.push(percent(count(actions, (a) => a.status === "approved"), actions.length)); // actions closed
  return parts.length ? Math.round(parts.reduce((s, n) => s + n, 0) / parts.length) : null; // average, or nothing
}

function lastSixMonths() { // builds the six month boxes
  return [5, 4, 3, 2, 1, 0].map((back) => { // oldest first
    const d = new Date(); // today
    d.setDate(1); // avoids skipping a month on the 31st
    d.setMonth(d.getMonth() - back); // go back some months
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleString("en", { month: "short" }) }; // id and name
  });
}
const monthKey = (value) => `${new Date(value).getFullYear()}-${new Date(value).getMonth()}`; // month id of a record

// ================= DATA =================
function useOverview(role) { // loads only what this role may see
  const [data, setData] = useState(null); // null means still loading
  const [tick, setTick] = useState(0); // NEW: counts changes

  useEffect(() => { // NEW: listens for changes
    const refresh = () => setTick((t) => t + 1); // add 1 to the counter
    socket.on("changed", refresh); // run it when the server says "changed"
    return () => socket.off("changed", refresh); // stop listening on leaving
  }, []); // set up once

  useEffect(() => { // runs on open and after each change
    const urls = { // name: address
      audits: role === "admin" ? "/audits" : "/audits/mine", // all or own
      findings: "/findings", // findings
      actions: "/actions", // corrective actions
      compliance: "/compliance", // compliance items
    };
    if (role !== "manager") urls.risks = "/risks"; // managers cannot read risks
    if (role === "admin") { urls.branches = "/branches"; urls.requests = "/auth/requests"; } // admin extras
    Promise.all(Object.entries(urls).map(([name, url]) => // request everything together
      api.get(url).then((r) => [name, r.data]).catch(() => [name, []]) // a failed one becomes empty
    )).then((pairs) => setData({ risks: [], branches: [], requests: [], ...Object.fromEntries(pairs) })); // save
  }, [role, tick]); // NEW: reload when tick changes

  return data; // give it to the page
}

// ================= SMALL PIECES =================
const Panel = ({ title, sub, wide, children }) => (
  <div className={`panel ${wide ? "span-two" : ""}`}>
    <div className="section-title"><div><h3>{title}</h3><p>{sub}</p></div></div>
    {children}
  </div>
);

const Stat = ({ label, value, note, accent }) => (
  <div className={`stat-card ${accent ? "stat-accent" : ""}`}>
    <div className="stat-top"><span>{label}</span></div>
    <strong>{value}</strong>
    <div className="stat-note">{note}</div>
  </div>
);

const Bars = ({ rows }) => (
  <div className="branch-chart">
    {rows.map(([name, value], index) => (
      <div className="branch-row" key={index}>
        <span>{name}</span>
        <div className="bar-bg"><i style={{ width: `${value ?? 0}%` }} /></div>
        <b>{value ?? "-"}</b>
      </div>
    ))}
  </div>
);

// ================= CHARTS =================
function RiskRing({ list, field, caption }) { // donut split by level
  const rows = Object.keys(COLORS).map((level) => [level, count(list, (x) => x[field] === level)]); // count each level
  let start = 0; // where the next slice begins
  const slices = rows.map(([level, n]) => { // one slice each
    const end = start + percent(n, list.length); // where it ends
    const slice = `${COLORS[level]} ${start}% ${end}%`; // css text
    start = end; // move on
    return slice; // keep it
  });
  const background = list.length ? `conic-gradient(${slices.join(",")})` : "var(--surface2)"; // grey if empty
  return (
    <div className="risk-donut">
      <div className="risk-ring" style={{ background }}><b>{list.length}</b><small>{caption}</small></div>
      <div className="risk-legend">
        {rows.map(([level, n]) => (
          <div key={level}><i style={{ background: COLORS[level] }} /><span>{level}</span><b>{n}</b></div>
        ))}
      </div>
    </div>
  );
}

function Bubbles({ audits, actions }) { // layered monthly bubbles
  const months = lastSixMonths().map((m) => { // add counts to each month
    const mine = audits.filter((a) => monthKey(a.createdAt) === m.key); // audits of that month
    return { ...m, total: mine.length, done: count(mine, (a) => a.status === "completed"), fixes: count(actions, (a) => monthKey(a.createdAt) === m.key) }; // totals
  });
  const max = Math.max(1, ...months.flatMap((m) => [m.total, m.fixes])); // biggest number
  const size = (n) => (n ? 28 + (n / max) * 62 : 0); // number to circle width
  const circle = (type, n) => <span className={`bubble ${type}`} style={{ width: size(n), height: size(n), display: n ? "block" : "none" }} />; // one circle
  return (
    <div className="bubble-chart">
      <div className="bubble-legend">
        <span><i className="dot" />Audits (large)</span>
        <span><i className="dot muted" />Completed (middle)</span>
        <span><i className="dot outline" />Actions (solid)</span>
      </div>
      <div className="bubble-row">
        {months.map((m) => (
          <div className="bubble-period" key={m.key} title={`${m.total} audits, ${m.done} done, ${m.fixes} actions`}>
            <div className="bubble-stack">
              {circle("bubble-back", m.total)}
              {circle("bubble-mid", m.done)}
              {circle("bubble-front", m.fixes)}
            </div>
            <strong>{m.label}</strong>
            <small>{m.total} audits</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function Trend({ findings }) { // line of findings per month
  const months = lastSixMonths(); // six months
  const totals = months.map((m) => count(findings, (f) => monthKey(f.createdAt) === m.key)); // findings in each
  const max = Math.max(1, ...totals); // biggest
  const line = totals.map((n, i) => `${i * 120},${130 - (n / max) * 110}`).join(" "); // x,y points
  return (
    <div className="trend-chart">
      <svg viewBox="0 0 600 150" preserveAspectRatio="none">
        <polygon points={`0,150 ${line} 600,150`} fill="#ffce00" opacity="0.18" />
        <polyline points={line} fill="none" stroke="#d6a900" strokeWidth="3" />
      </svg>
      <div className="trend-labels">{months.map((m, i) => <span key={m.key}>{m.label} ({totals[i]})</span>)}</div>
    </div>
  );
}

function Timer() { // optional work timer, not saved
  const [seconds, setSeconds] = useState(0); // time passed
  const [running, setRunning] = useState(false); // on or off
  useEffect(() => { // starts and stops the ticking
    if (!running) return; // do nothing when paused
    const id = setInterval(() => setSeconds((s) => s + 1), 1000); // add 1 each second
    return () => clearInterval(id); // stop on pause or leave
  }, [running]); // react to start/pause
  const text = new Date(seconds * 1000).toISOString().slice(11, 19); // hh:mm:ss
  return (
    <>
      <div className="timer-face"><b>{text}</b></div>
      <div className="timer-buttons">
        <button className="primary-btn" onClick={() => setRunning(!running)}>{running ? "Pause" : "Start"}</button>
        <button className="secondary-btn" onClick={() => { setRunning(false); setSeconds(0); }}>Reset</button>
      </div>
    </>
  );
}

function Calendar({ audits }) { // due dates and the audits on them
  const [view, setView] = useState(() => new Date(today().setDate(1))); // month on screen
  const [picked, setPicked] = useState(null); // clicked day
  const year = view.getFullYear(), month = view.getMonth(); // parts of the month
  const days = new Date(year, month + 1, 0).getDate(); // days in month
  const blanks = (view.getDay() + 6) % 7; // empty boxes, week starts Monday
  const on = (day) => audits.filter((a) => new Date(a.dueDate).toDateString() === new Date(year, month, day).toDateString()); // due that day
  const move = (step) => { setView(new Date(year, month + step, 1)); setPicked(null); }; // change month
  const list = picked // which audits to list
    ? on(picked) // the clicked day
    : audits.filter((a) => a.status !== "completed" && new Date(a.dueDate) >= today()).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)).slice(0, 4); // next four
  return (
    <div className="dashboard-grid lower-grid">
      <Panel title="Due audits calendar" sub="Select a date">
        <div className="calendar-head">
          <button onClick={() => move(-1)}>‹</button>
          <b>{view.toLocaleString("en", { month: "long", year: "numeric" })}</b>
          <button onClick={() => move(1)}>›</button>
        </div>
        <div className="calendar-grid">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span className="weekday" key={i}>{d}</span>)}
          {Array.from({ length: blanks }, (_, i) => <span key={`blank${i}`} />)}
          {Array.from({ length: days }, (_, i) => i + 1).map((d) => (
            <button key={d} className={picked === d ? "selected" : ""} onClick={() => setPicked(d)}>
              {d}{on(d).length > 0 && <i />}
            </button>
          ))}
        </div>
      </Panel>
<Panel title={picked ? "Due on this date" : "Upcoming due dates"} sub="Audits and compliance">
        {list.length === 0 && <p className="muted">Nothing due</p>}
        {list.map((a) => (
          <div className="upcoming-item" key={a._id}>
            <div className="date-block"><b>{new Date(a.dueDate).getDate()}</b><small>{new Date(a.dueDate).toLocaleString("en", { month: "short" })}</small></div>
            <div className="upcoming-info"><b>{a.title}</b><small>{a.branch?.name}</small></div>
            <span className="pill">{isLate(a) ? "overdue" : a.status}</span>
          </div>
        ))}
      </Panel>
    </div>
  );
}

// ================= OVERVIEW PAGE =================
export default function Overview({ user, setPage }) {
  const data = useOverview(user.role); // load
  if (!data) return <div className="panel">Loading...</div>; // wait
  const { audits, findings, actions, compliance, risks, branches, requests } = data; // unpack

  const admin = user.role === "admin", auditor = user.role === "auditor"; // role flags
  const open = actions.filter((a) => a.status !== "approved"); // unfinished actions
  const late = count(audits, isLate); // overdue audits
  const soon = count(audits, (a) => a.status !== "completed" && !isLate(a) && new Date(a.dueDate) - today() <= 7 * 86400000); // due in 7 days
  const riskScore = percent(risks.reduce((s, r) => s + r.score, 0), risks.length * 25); // average out of 100
  const health = healthScore(audits, compliance, actions); // own health
  const hour = new Date().getHours(); // current hour
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"; // text

  const branchRows = branches.map((b) => [b.name, healthScore( // score per branch
    audits.filter((a) => a.branch?._id === b._id), // its audits
    compliance.filter((i) => i.branch?._id === b._id), // its compliance
    actions.filter((a) => b.manager && a.assignedTo === b.manager._id) // its manager's actions
  )]);

  const statusRows = [ // [name, number, dot colour]
    ["Closed", count(actions, (a) => a.status === "approved"), "green"],
    ["Pending", count(actions, (a) => a.status === "pending"), "yellow"],
    ["Awaiting review", count(actions, (a) => a.status === "submitted"), "blue"],
    ["Rejected", count(actions, (a) => a.status === "rejected"), "red"],
    ["Overdue", count(open, (a) => new Date(a.dueDate) < today()), "red"],
  ];
  const statusList = (
    <div className="action-list">
      {statusRows.map(([name, n, color]) => (
        <div key={name}><span><i className={`status-dot ${color}`} />{name}</span><b>{n}</b></div>
      ))}
    </div>
  );

  const titles = findings.map((f) => f.title.trim().toLowerCase()); // all finding names
  const repeats = [...new Set(titles)].map((t) => [t, count(titles, (x) => x === t)]).filter(([, n]) => n > 1); // seen twice or more

  const activity = [ // newest changes, until activity logs are built
    ...findings.map((f) => ({ id: f._id, text: `Finding: ${f.title}`, date: f.createdAt })),
    ...actions.map((a) => ({ id: a._id, text: `Action ${a.status}: ${a.task}`, date: a.updatedAt })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5); // latest five

  return (
    <>
      <div className="welcome-row">
        <div><h1>{greeting}, {user.name}</h1><p>Here is your audit and risk snapshot.</p></div>
        <div className="date-chip">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
      </div>

      <div className="stats-grid">
        {admin ? <>
          <Stat label="Total branches" value={branches.length} note="Across the organization" />
          <Stat label="Total audits" value={audits.length} note={`${count(audits, (a) => a.status === "in-progress")} in progress`} />
          <Stat label="Overall risk score" value={`${riskScore}/100`} note="Lower is better" accent />
          <Stat label="Pending approvals" value={requests.length} note="Access requests" />
          <Stat label="Overdue audits" value={late} note="Require attention" />
          <Stat label="Open corrective actions" value={open.length} note="All branches" />
        </> : auditor ? <>
          <Stat label="Assigned audits" value={audits.length} note={`${late} overdue`} />
          <Stat label="Due soon" value={soon} note="Next 7 days" accent />
          <Stat label="Awaiting review" value={count(actions, (a) => a.status === "submitted")} note="Submitted actions" />
          <Stat label="My findings" value={findings.length} note={`${count(findings, (f) => f.severity === "high" || f.severity === "critical")} high or critical`} />
        </> : <>
          <Stat label="Branch health score" value={health === null ? "-" : `${health}/100`} note="Higher is better" accent />
          <Stat label="Overdue compliance" value={count(compliance, (i) => i.status === "overdue")} note="Items past due" />
          <Stat label="Open corrective actions" value={open.length} note="Your branch" />
          <Stat label="Upcoming audits" value={soon} note="Next 7 days" />
        </>}
      </div>

      {admin ? (
        <div className="dashboard-grid main-grid">
          <Panel wide title="Branch health comparison" sub="Audits, compliance and actions"><Bars rows={branchRows} /></Panel>
          <Panel title="Risk distribution" sub="All branches"><RiskRing list={risks} field="level" caption="Risks" /></Panel>
          <Panel wide title="Audit performance over time" sub="Last six months"><Bubbles audits={audits} actions={actions} /></Panel>
          <Panel title="Corrective action status" sub="All branches">
            {statusList}
            <button className="wide-link" onClick={() => setPage("Corrective Actions")}>View corrective actions</button>
          </Panel>
        </div>
      ) : auditor ? (
        <div className="dashboard-grid main-grid">
          <Panel wide title="My audit progress" sub="Based on audit status">
            <Bars rows={audits.slice(0, 6).map((a) => [a.title, { pending: 0, "in-progress": 50, completed: 100 }[a.status]])} />
          </Panel>
          <Panel title="My findings by severity" sub="Assigned audits"><RiskRing list={findings} field="severity" caption="Findings" /></Panel>
          <Panel wide title="Audit performance over time" sub="Your audits"><Bubbles audits={audits} actions={actions} /></Panel>
          <Panel title="Audit time tracker" sub="Not saved after you leave"><Timer /></Panel>
        </div>
      ) : (
        <div className="dashboard-grid main-grid">
          <Panel wide title="Corrective action progress" sub="Your branch">
            <div className="action-progress">
              <div className="donut" style={{ "--value": `${percent(statusRows[0][1], actions.length)}%` }}>
                <div><b>{percent(statusRows[0][1], actions.length)}%</b></div><span>Resolved</span>
              </div>
              {statusList}
            </div>
          </Panel>
          <Panel title="Findings by category" sub="Share of your findings (%)">
            <Bars rows={["financial", "operational", "it-security", "compliance"].map((c) => [c, percent(count(findings, (f) => f.category === c), findings.length)])} />
          </Panel>
          <Panel wide title="Findings trend" sub="Fewer is better"><Trend findings={findings} /></Panel>
          <Panel title="Repeat findings" sub="Same title more than once">
            {repeats.length === 0 && <p className="muted">No repeat findings.</p>}
            {repeats.map(([title, n]) => (
              <div className="repeat-item" key={title}><b>{title}</b><small>Seen {n} times</small></div>
            ))}
          </Panel>
        </div>
      )}

      <Calendar audits={[
        ...audits, // all your audits
        ...compliance.map((c) => ({ // turn each reminder into a calendar entry
          _id: c._id, // unique key
          title: `Compliance ${c.policyCode}: ${c.title}`, // label to tell it apart
          branch: c.branch, // branch name
          dueDate: c.nextDue, // the date to mark
          status: c.status, // ok, due soon or overdue
        })),
      ]} />

      <Panel title="Recent activity" sub="Latest findings and actions">
        {activity.length === 0 && <p className="muted">Nothing yet.</p>}
        {activity.map((x) => (
          <div className="activity-row" key={x.id}>
            <span className="activity-bullet">•</span>
            <div><b>{x.text}</b><small>{shortDate(x.date)}</small></div>
          </div>
        ))}
      </Panel>
    </>
  );
}