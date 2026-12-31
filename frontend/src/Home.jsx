import { useLayoutEffect, useRef, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom"; // change page
import gsap from "gsap"; // animation
import { ScrollTrigger } from "gsap/ScrollTrigger"; // scroll effects
import RiskMeter from "./RiskMeter"; // animated risk meter
import Sections from "./Sections"; // page sections
import Footer from "./Footer"; // footer
import api from "./api";

gsap.registerPlugin(ScrollTrigger); // switch scroll effects on
const links = [["Home", "home"], ["Features", "platform"], ["Roles", "roles"], ["Functions", "functions"]]; // navbar items

export default function Home({ ready, toggle }) {
  const go = useNavigate(); // page changer
  const [isAuthenticated, setIsAuthenticated] = useState(false);

useEffect(() => {
  api.get("/auth/me")
    .then(() => setIsAuthenticated(true))
    .catch(() => setIsAuthenticated(false));
}, []);
  const root = useRef(null); // whole page
  useLayoutEffect(() => { // start animations after the intro
    if (!ready) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".char", { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.12, delay: 0.4 }); // typing effect
      const scroller = root.current.closest(".page"); // the part that scrolls
      gsap.utils.toArray("h2, blockquote").forEach((el, i) => { // each section heading
        gsap.from(el, {
          ...(i % 2 ? { y: 80 } : { x: -140 }), opacity: 0, duration: 1.1, ease: "power3.out", // left, then from below
          scrollTrigger: { trigger: el, scroller, start: "top 88%", toggleActions: "play none none reverse" }
        });
      });
      gsap.utils.toArray("section p:not(.accordion-panel p)").forEach((el) => { // paragraphs appear slowly with scroll
        gsap.from(el, { y: 30, opacity: 0, scrollTrigger: { trigger: el, scroller, start: "top 95%", end: "top 70%", scrub: true } });
      });
    }, root);
    return () => ctx.revert(); // cleanup
  }, [ready]);
  return (
    <div id="home" ref={root}>
      <div className="sticky top-0 z-20 flex h-16 items-center justify-center bg-[var(--bg)] max-lg:h-auto max-lg:pt-14 max-lg:pb-2">
        <nav className="capsule lg:h-12">
          {links.map(([name, id]) => <button key={id} onClick={() => document.getElementById(id).scrollIntoView({ behavior: "smooth" })}>{name}</button>)}
          <a href="/Nova_Mart_Sample_Policies.pdf" target="_blank" rel="noreferrer">Policies</a>
          <button
  onClick={() => {
    if (isAuthenticated) {
      go("/dashboard");
    } else {
      go("/login");
    }
  }}
>
  Dashboard
</button>
          {toggle}
        </nav>
        <div className="absolute right-4 max-lg:top-2">
          <button
            className="animated-button signup-btn"
            onClick={() => {
              const token = localStorage.getItem("token");

              if (token) {
                go("/dashboard");
              } else {
                go("/login", { state: { signUp: false } });
              }
            }}
          >
            <span className="arr-2">→</span>
            <span className="text">
              {localStorage.getItem("token") ? "Dashboard" : "Sign Up"}
            </span>
            <span className="circle" />
            <span className="arr-1">→</span>
          </button>
        </div>
      </div>
      <header className="mx-auto grid max-w-[1180px] items-center gap-10 px-6 py-14 md:grid-cols-2">
        <div>
          <h1 className="font-extrabold tracking-tight leading-tight" aria-label="Beyond Auditing Towards Accountability">
            {["Beyond Auditing", "Towards", "Accountability"].map((line, n) => (
              <span key={line} aria-hidden="true" className={`block ${n === 2 ? "text-[var(--c1)]" : ""}`}>
                {[...line].map((c, i) => <span key={i} className="char">{c}</span>)}
              </span>
            ))}
          </h1>
          <p className="my-8 max-w-md opacity-70">Transform audit findings into meaningful action. Identify vulnerabilities, monitor risks, assign responsibilities, and ensure every issue moves towards resolution.</p>
          <button className="animated-button" onClick={() => go("/login")}>
            <span className="arr-2">→</span><span className="text">Sign in</span><span className="circle" /><span className="arr-1">→</span>
          </button>
        </div>
        {ready && <RiskMeter />}
      </header>
      <Sections />
      <Footer onSignIn={() => go("/login")} />
    </div>
  );
}
