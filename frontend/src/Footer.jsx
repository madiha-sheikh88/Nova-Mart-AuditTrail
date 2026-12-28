import { useLayoutEffect, useRef } from "react"; // React hooks
import gsap from "gsap"; // animation

export default function Footer({ onSignIn }) {
  const root = useRef(null); // the footer
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(".pen", { x: 40, y: 62 }); // pen start
      gsap.timeline({ repeat: -1 }) // write, erase, repeat
        .to(".ink", { attr: { width: 320 }, duration: 1.6, ease: "none" }) // write name
        .to(".pen", { x: 280, duration: 1.6, ease: "none" }, 0) // pen follows
        .to(".pen", { y: 48, duration: 0.08, repeat: 19, yoyo: true }, 0) // wiggle
        .to(".ink", { attr: { x: 320, width: 0 }, duration: 0.6 }, "+=1.2") // vanish
        .to(".pen", { x: 40, duration: 0.6 }, "<"); // return
    }, root);
    return () => ctx.revert(); // cleanup
  }, []);
  return (
    <footer ref={root} className="bg-[var(--s2)] px-6 py-10 text-center text-[var(--c3)]">
      <div className="flex items-center justify-center gap-8">
        <a href="/Nova_Mart_Sample_Policies.pdf" target="_blank" rel="noreferrer" className="hover:text-[#ffce00]">Policies</a>
        <button onClick={onSignIn} className="primary">Sign in</button>
      </div>
      <svg viewBox="0 0 320 90" className="mx-auto mt-4 w-full max-w-sm" role="img" aria-label="Madiha Sheikh">
        <clipPath id="sign"><rect className="ink" x="0" y="0" width="0" height="90" /></clipPath>
        <text x="160" y="58" textAnchor="middle" clipPath="url(#sign)" className="hand" fontSize="42" fill="var(--c1)">Madiha Sheikh</text>
        <path className="pen" d="M0 0L4-12L20-34L28-28L12-6Z" fill="var(--c3)" />
      </svg>
      <p className="text-sm text-[#aaa]">© 2026 All rights reserved to Madiha Sheikh</p>
    </footer>
  );
}
