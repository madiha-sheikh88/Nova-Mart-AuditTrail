/* ========== IMPORTS ========== */
import { useState } from "react"; // remembers values
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation } from "react-router-dom"; // pages
import toast, { Toaster } from "react-hot-toast"; // small messages
import Home from "./Home"; // landing page
import Intro from "./Intro"; // your animation
import api from "./api"; // talks to the backend
import Dashboard from "./dashboard/Dashboard"; // the new dashboard
import "./App.css"; // styles
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google"; // Google button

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

/* ========== LOGIN FIELD ========== */
function Field({ name, type = "text", hint }) {
  const [show, setShow] = useState(false); // is password visible
  const secret = type === "password"; // is this a password box
  return (
    <div className="field">
      <input name={name} type={secret && show ? "text" : type} placeholder={hint} aria-label={hint} required minLength={secret ? 8 : undefined} />
      {secret && <button type="button" aria-label="Show password" onClick={() => setShow(!show)}>{show ? "🙈" : "👁"}</button>}
    </div>
  );
}

/* ========== FORGOT PASSWORD ========== */
function Forgot({ close }) {
  const [email, setEmail] = useState(""); // empty means we are still on step 1

  const send = async (e) => {
    e.preventDefault(); // stop page reload
    const data = Object.fromEntries(new FormData(e.currentTarget)); // the inputs
    try {
      if (!email) { // step 1: ask for a code
        await api.post("/auth/forgot-password", data);
        setEmail(data.email); // remember it, move to step 2
        toast.success("If that email is registered, a code was sent");
      } else { // step 2: code + new password
        await api.post("/auth/reset-password", { ...data, email });
        toast.success("Password changed. Please log in.");
        close();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Cannot reach the server");
    }
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Reset password">
      <form key={email ? "reset" : "ask"} className="modal" onSubmit={send}>
        <h2>Reset password</h2>
        {!email ? (
          <Field name="email" type="email" hint="Your email" />
        ) : (
          <>
            <Field name="code" hint="6-digit code" />
            <Field name="password" type="password" hint="New password (8+ characters)" />
          </>
        )}
        <button className="primary">{email ? "Change password" : "Send code"}</button>
        <button type="button" className="text-sm" onClick={close}>Cancel</button>
      </form>
    </div>
  );
}
/* ========== LOGIN PAGE ========== */
function Login({ theme, flip }) {
  const [signUp, setSignUp] = useState(Boolean(useLocation().state?.signUp)); // which side of the card
  const [busy, setBusy] = useState(false); // show loader
  const [sent, setSent] = useState(false); // show approval popup
    const [forgot, setForgot] = useState(false); // is the reset box open
  const go = useNavigate(); // changes page

  const send = async (e, url) => { // runs when a form is submitted
    e.preventDefault(); // stop page reload
    const form = e.currentTarget; // the form
    setBusy(true); // loader on
    try {
      await api.post(url, Object.fromEntries(new FormData(form))); // send the inputs
      if (url.endsWith("login")) go("/dashboard"); // logged in
      else { form.reset(); setSent(true); } // request sent
    } catch (err) {
      toast.error(err.response?.data?.message || "Cannot reach the server"); // show problem
    }
    setBusy(false); // loader off
  };

  const googleSignIn = async ({ credential }) => { // runs after choosing a Google account
    try {
      const { data } = await api.post("/auth/google", { credential }); // send proof to backend
      if (data.pending) setSent(true); // show "waiting for approval"
      else go("/dashboard"); // logged in
    } catch (err) {
      toast.error(err.response?.data?.message || "Cannot reach the server"); // show problem
    }
  };
  const google = <GoogleLogin onSuccess={googleSignIn} onError={() => toast.error("Google sign in failed")} />; // real button
  return (
    <main className={`auth ${theme}`}>
      <div className="flex w-full items-center justify-between p-4"><Link to="/" className="nova-logo" aria-label="NOVA MART"><span>N</span>OVA <span>M</span>ART</Link><div className="flex items-center gap-4"><Link to="/" className="tab">Home</Link><Toggle theme={theme} flip={flip} /></div></div>
      <div className="my-4 flex gap-3">
        <button className={!signUp ? "tab on" : "tab"} onClick={() => setSignUp(false)}>Log in</button>
        <button className={signUp ? "tab on" : "tab"} onClick={() => setSignUp(true)}>Sign up</button>
      </div>
      <div className="flip">
        <div className={signUp ? "flip-inner turned" : "flip-inner"}>
          <form className="face" inert={signUp} onSubmit={(e) => send(e, "/auth/login")}>
            <h2>Log in</h2>
            <Field name="email" type="email" hint="Your email" />
            <Field name="password" type="password" hint="Your password" />
            <button className="primary">Log in</button>
            {google}
            <button type="button" className="text-sm" onClick={() => setForgot(true)}>Forgot your password?</button>
          </form>
          <form className="face back" inert={!signUp} onSubmit={(e) => send(e, "/auth/request-access")}>
            <h2>Sign up</h2>
            <Field name="name" hint="Your full name" />
            <Field name="email" type="email" hint="Your email" />
            <Field name="password" type="password" hint="Password (8+ characters)" />
            <button className="primary">Request access</button>
            {google}
          </form>
        </div>
      </div>
      {forgot && <Forgot close={() => setForgot(false)} />}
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

// ===== 404 PAGE =====
function NotFound() { // shown for a wrong address
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center p-6" style={{ background: "#171819", color: "#f5f5f2" }}>
      <h1 className="text-7xl font-extrabold" style={{ color: "#ffce00" }}>404</h1>
      <p>Page not found.</p>
      <a href="/" className="rounded-lg px-5 py-2 font-bold" style={{ background: "#ffce00", color: "#1c1c1c" }}>Go to home</a>
    </div>
  );
}

/* ========== APP AND ROUTES ========== */
export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark"); // saved theme, or dark
  const [seen, setSeen] = useState(false); // intro already played
  const flip = () => setTheme((t) => { // switch mode
    const next = t === "dark" ? "light" : "dark"; // the opposite one
    localStorage.setItem("theme", next); // remember it
    return next; // apply it
  });
  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
    <BrowserRouter>
      <Toaster toastOptions={{ style: { background: "#252525", color: "#fff", border: "1px solid #ffce00" } }} />
      <Routes>
        <Route path="/" element={<Intro theme={theme} seen={seen} onDone={setSeen}><Home ready={seen} toggle={<Toggle theme={theme} flip={flip} />} /></Intro>} />
        <Route path="/login" element={<Login theme={theme} flip={flip} />} />
        <Route path="/dashboard" element={<Dashboard theme={theme} flip={flip} />} />
        <Route path="*" element={<NotFound />} /> {/* any other address */}
        <Route path="/dashboard" element={<Dashboard theme={theme} flip={flip} toggle={<Toggle theme={theme} flip={flip} />} />} />
      </Routes>
    </BrowserRouter>
    </GoogleOAuthProvider>
  );
}