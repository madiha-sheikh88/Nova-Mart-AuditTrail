/* ========== IMPORTS ========== */
import { useState } from "react"; // remembers values
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation } from "react-router-dom"; // pages
import axios from "axios"; // talks to the backend
import toast, { Toaster } from "react-hot-toast"; // small messages
import { Eye, EyeOff, Mail, Lock, User } from "lucide-react"; // icons
import Intro from "./Intro"; // your animation
import "./App.css"; // styles

const api = axios.create({ baseURL: "http://localhost:5000/api", withCredentials: true }); // send cookies

/* ========== THEME TOGGLE (From Uiverse.io by 3HugaDa3, MIT) ========== */
function Toggle({ theme, flip }) {
  return (
    <label className="cosmic-toggle">
      <input className="toggle" type="checkbox" aria-label="Light mode" checked={theme === "light"} onChange={flip} />
      <div className="slider">
        <div className="cosmos" />
        {[0, 1, 2].map((n) => <div key={n} className="energy-line" />)}
        <div className="toggle-orb"><div className="inner-orb" /><div className="ring" /></div>
        <div className="particles">{[30, 60, 90, 120, 150, 180].map((a) => <div key={a} className="particle" style={{ "--angle": `${a}deg` }} />)}</div>
      </div>
    </label>
  );
}

/* ========== LOADER (From Uiverse.io by ZacharyCrespin, MIT) ========== */
const Loader = () => (
  <div className="overlay" role="status" aria-label="Loading">
    <div className="loader">{[1, 2, 3, 4, 5, 6, 7].map((n) => <div key={n} className="loader-square" />)}</div>
  </div>
);

/* ========== FRONT PAGE ========== */
const cards = [ // [id, title, text]
  ["features", "Audits", "Plan audits, assign auditors and follow each one on a timeline."],
  ["roles", "Three roles", "Admin, Auditor and Branch Manager each get their own dashboard."],
  ["policies", "Compliance", "Policies, risk scores, due dates and evidence in one place."],
];
function Home({ theme, flip }) {
  const go = useNavigate(); // changes page
  return (
    <div id="home" className="flex min-h-full flex-col items-center px-4">
      <nav className="capsule">
        {["home", "features", "roles", "policies"].map((id) => (
          <button key={id} className="capitalize" onClick={() => document.getElementById(id).scrollIntoView({ behavior: "smooth" })}>{id}</button>
        ))}
        <Toggle theme={theme} flip={flip} />
      </nav>
      <header className="py-24 text-center">
        <h1 className="text-5xl font-bold">NOVA MART</h1>
        <p className="mt-2 text-2xl" style={{ color: "var(--c2)" }}>AuditTrail</p>
        <p className="mt-3 mb-8">Compliance, risk and audit management.</p>
        {/* From Uiverse.io by gharsh11032000 (loud-chicken-53), MIT */}
        <button className="animated-button mx-auto" onClick={() => go("/login")}>
          <span className="arr-2">→</span><span className="text">Sign in</span><span className="circle" /><span className="arr-1">→</span>
        </button>
      </header>
      <section className="flex flex-wrap justify-center gap-10 pb-20">
        {cards.map(([id, title, text]) => ( // From Uiverse.io by gharsh11032000 (tasty-frog-49), MIT
          <article key={id} id={id} className="card"><h2 className="heading">{title}</h2><p>{text}</p></article>
        ))}
      </section>
      <footer className="mt-auto w-full border-t py-6 text-center text-sm" style={{ borderColor: "var(--c1)" }}>
        NOVA MART AuditTrail. Demo project for a fictional company.
      </footer>
    </div>
  );
}

/* ========== LOGIN FIELD ========== */
function Field({ icon: Icon, name, type = "text", hint }) {
  const [show, setShow] = useState(false); // is password visible
  const secret = type === "password"; // is this a password box
  return (
    <div className="field">
      <Icon size={18} />
      <input name={name} type={secret && show ? "text" : type} placeholder={hint} aria-label={hint} required minLength={secret ? 8 : undefined} />
      {secret && <button type="button" aria-label="Show password" onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>}
    </div>
  );
}

/* ========== LOGIN PAGE ========== */
function Login({ theme, flip }) {
  const [signUp, setSignUp] = useState(false); // which side of the card
  const [busy, setBusy] = useState(false); // show loader
  const [sent, setSent] = useState(false); // show approval popup
  const go = useNavigate(); // changes page

  const send = async (e, url) => { // runs when a form is submitted
    e.preventDefault(); // stop page reload
    const form = e.currentTarget; // the form
    setBusy(true); // loader on
    try {
      const { data } = await api.post(url, Object.fromEntries(new FormData(form))); // send the inputs
      if (url.endsWith("login")) go("/dashboard", { state: data.user }); // logged in
      else { form.reset(); setSent(true); } // request sent
    } catch (err) {
      toast.error(err.response?.data?.message || "Cannot reach the server"); // show problem
    }
    setBusy(false); // loader off
  };

  const google = <button type="button" className="google" onClick={() => toast("Google sign in is coming soon")}>Sign in with Google</button>; // UI only for now

  return (
    <main className={`auth ${theme}`}>
      <div className="flex w-full items-center justify-between p-4"><Link to="/" className="font-bold">NOVA MART</Link><Toggle theme={theme} flip={flip} /></div>
      <div className="my-4 flex gap-3">
        <button className={!signUp ? "tab on" : "tab"} onClick={() => setSignUp(false)}>Log in</button>
        <button className={signUp ? "tab on" : "tab"} onClick={() => setSignUp(true)}>Sign up</button>
      </div>
      <div className="flip">
        <div className={signUp ? "flip-inner turned" : "flip-inner"}>
          <form className="face" inert={signUp} onSubmit={(e) => send(e, "/auth/login")}>
            <h2>Log in</h2>
            <Field icon={Mail} name="email" type="email" hint="Your email" />
            <Field icon={Lock} name="password" type="password" hint="Your password" />
            <button className="primary">Log in</button>
            {google}
            <button type="button" className="text-sm" onClick={() => toast("Password reset is coming soon")}>Forgot your password?</button>
          </form>
          <form className="face back" inert={!signUp} onSubmit={(e) => send(e, "/auth/request-access")}>
            <h2>Sign up</h2>
            <Field icon={User} name="name" hint="Your full name" />
            <Field icon={Mail} name="email" type="email" hint="Your email" />
            <Field icon={Lock} name="password" type="password" hint="Password (8+ characters)" />
            <button className="primary">Request access</button>
            {google}
          </form>
        </div>
      </div>
      {busy && <Loader />}
      {sent && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Request sent">
          <div className="modal">
            <h2>Request sent</h2>
            <p>Your request was sent to the admin for approval. You can log in after it is approved.</p>
            <button className="primary" autoFocus onClick={() => { setSent(false); setSignUp(false); }}>OK</button>
          </div>
        </div>
      )}
    </main>
  );
}

/* ========== TEMPORARY DASHBOARD ========== */
function Dashboard({ theme }) {
  const { state: user } = useLocation(); // user from login
  const go = useNavigate(); // changes page
  const logout = async () => { await api.post("/auth/logout"); go("/login"); }; // end session
  return (
    <main className={`auth justify-center ${theme}`}>
      <h1 className="text-2xl">{user ? `Welcome ${user.name} (${user.role})` : "Please log in"}</h1>
      <button className="primary" onClick={logout}>{user ? "Log out" : "Go to login"}</button>
    </main>
  );
}

/* ========== APP AND ROUTES ========== */
export default function App() {
  const [theme, setTheme] = useState("dark"); // dark or light
  const [seen, setSeen] = useState(false); // intro already played
  const flip = () => setTheme((t) => (t === "dark" ? "light" : "dark")); // switch mode
  return (
    <BrowserRouter>
      <Toaster toastOptions={{ style: { background: "#1b1530", color: "#F5F3FF", border: "1px solid #A78BFA" } }} />
      <Routes>
        <Route path="/" element={<Intro theme={theme} seen={seen} onDone={() => setSeen(true)}><Home theme={theme} flip={flip} /></Intro>} />
        <Route path="/login" element={<Login theme={theme} flip={flip} />} />
        <Route path="/dashboard" element={<Dashboard theme={theme} />} />
      </Routes>
    </BrowserRouter>
  );
}
