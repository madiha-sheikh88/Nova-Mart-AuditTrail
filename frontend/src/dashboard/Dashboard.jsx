import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import "./Dashboard.css";
import { PAGES } from "./Pages";
import toast from "react-hot-toast";

// ===== ICONS (plain SVG, no library) =====
const PATHS = {
  "Overview": "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z",
  "Branches": "M4 21V3h12v18M16 9h4v12M2 21h20M8 7h4M8 11h4M8 15h4",
  "Approvals": "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 11l2 2 4-4",
  "Audits": "M9 4h6v3H9zM9 5H5v16h14V5h-4M8 14l3 3 5-6",
  "Findings": "M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h4",
  "Risks": "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8v5M12 16h.01",
  "Corrective Actions": "M10 6h11M10 12h11M10 18h11M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2",
  "Compliance": "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4",
  "Policies": "M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4zM12 6v15",
  shield: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8 12l3 3 5-6",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M19 5l-1 1M6 18l-1 1",
  moon: "M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M5 5l14 14M19 5L5 19",
  logout: "M9 4H4v16h5M15 8l4 4-4 4M19 12H9",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  "Activity Logs": "M3 12h4l3-8 4 16 3-8h4", // zigzag icon
  "Audit Summaries": "M4 20V10M10 20V4M16 20v-7M22 20H2", // bar chart icon
  home: "M3 11l9-8 9 8M5 10v10h14V10", // house icon
    lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
};

const Icon = ({ name, size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);

const MENUS = {
  admin: ["Overview", "Branches", "Approvals", "Audits", "Audit Summaries", "Findings", "Risks", "Corrective Actions", "Compliance", "Policies", "Activity Logs"], // admin sidebar
  auditor: ["Overview", "Audits", "Audit Summaries", "Findings", "Risks", "Corrective Actions", "Compliance", "Policies"],
  manager: ["Overview", "Audits", "Audit Summaries", "Findings", "Corrective Actions", "Compliance", "Policies"],
};

function ChangePassword({ theme, close }) {
  const save = async (e) => {
    e.preventDefault(); // stop page reload
    try {
      await api.patch("/auth/change-password", Object.fromEntries(new FormData(e.currentTarget)));
      toast.success("Password changed");
      close();
    } catch (err) {
      toast.error(err.response?.data?.message || "Cannot reach the server");
    }
  };

  return (
    <div className={`overlay ${theme}`} style={{ background: "#15151599" }}>
      <form className="modal" onSubmit={save}>
        <h3>Change password</h3>
        <div className="field"><input name="current" type="password" placeholder="Current password" required /></div>
        <div className="field"><input name="password" type="password" placeholder="New password (8+)" minLength={8} required /></div>
        <button className="primary">Save</button>
        <button type="button" onClick={close}>Cancel</button>
      </form>
    </div>
  );
}

export default function Dashboard({ theme, flip, toggle }) { // toggle is the switch from the landing page
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("Overview");
  const [open, setOpen] = useState(false);
    const [changing, setChanging] = useState(false); // is the password box open
  const go = useNavigate();

  useEffect(() => {
    api.get("/auth/me")
      .then((res) => setUser(res.data))
      .catch(() => go("/login", { replace: true }));
  }, [go]);

  const logout = async () => {
    await api.post("/auth/logout");
    go("/login");
  };

  if (!user) return <div className={`audit-app theme-${theme}`}><div className="content-wrap">Loading...</div></div>;
  const Page = PAGES[page];
  return (
    <div className={`audit-app theme-${theme}`}>
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand">
          <b><span>N</span>OVA <span>M</span>ART</b>
          <button className="mobile-close" aria-label="Close menu" onClick={() => setOpen(false)}><Icon name="close" size={18} /></button>
        </div>
        <div className="side-caption">WORKSPACE</div>
        <nav>
          {MENUS[user.role].map((label) => (
            <button key={label} className={`nav-item ${page === label ? "active" : ""}`} onClick={() => { setPage(label); setOpen(false); }}>
              <Icon name={label} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item" onClick={() => go("/")}><Icon name="home" /><span>Home</span></button>
          <button className="nav-item" onClick={() => setChanging(true)}><Icon name="lock" /><span>Change password</span></button>
          <button className="nav-item" onClick={logout}><Icon name="logout" /><span>Log out</span></button>
          <div className="side-user">
            <div className="avatar-small"><Icon name="user" /></div>
            <div><b>{user.name}</b><small>{user.role}</small></div>
          </div>
        </div>
      </aside>
      {open && <div className="sidebar-scrim" onClick={() => setOpen(false)} />}

      <main className="main-area">
        <header className="topbar">
          <div className="top-left">
            <button className="mobile-menu" aria-label="Open menu" onClick={() => setOpen(true)}><Icon name="menu" size={20} /></button>
            <div className="breadcrumb">Workspace <span>/</span> <b>{page}</b></div>
          </div>
          <div className="top-actions">
            {toggle}
          </div>
        </header>
        <div className="content-wrap">
          {Page ? <Page user={user} setPage={setPage} /> : ( // if the page exists, show it
            <div className="panel page-placeholder"><h2>{page}</h2><p>Coming in the next step.</p></div>
          )}
        </div>
      </main>
       {changing && <ChangePassword theme={theme} close={() => setChanging(false)} />}
    </div>
  );
}
