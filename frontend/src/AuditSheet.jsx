import { useLayoutEffect, useRef } from "react"; // React hooks
import gsap from "gsap"; // animation

const items = ["Cash sheets signed", "Exits are clear", "Extinguisher checked", "Stock counted"]; // checklist

export default function AuditSheet() {
  const root = useRef(null); // the drawing
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const bars = gsap.utils.toArray(".reveal-bar"); // hides unwritten text
      const ticks = gsap.utils.toArray(".tick"); // tick marks
      gsap.set(".pen", { x: 240, y: 300 }); // pen start
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 2 }); // loop forever
      items.forEach((_, i) => {
        const y = 95 + i * 40; // row height
        tl.to(".pen", { x: 72, y, duration: 0.35 }) // go to line start
          .to(bars[i], { attr: { width: 190 }, duration: 1.1, ease: "none" }) // reveal writing
          .to(".pen", { x: 230, duration: 1.1, ease: "none" }, "<") // pen follows
          .to(".pen", { y: y - 8, duration: 0.09, repeat: 11, yoyo: true }, "<") // handwriting wiggle
          .to(".pen", { x: 49, y: y - 1, duration: 0.3 }) // go to box
          .to(ticks[i], { attr: { "stroke-dashoffset": 0 }, duration: 0.3 }); // draw tick
      });
      tl.to(".pen", { x: 260, y: 325, duration: 0.4 }) // pen leaves
        .fromTo(".stamp", { opacity: 0, scale: 2.5, svgOrigin: "150 268" }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2)" }); // stamp lands
      gsap.fromTo(".glass", { x: 235, y: 100 }, { keyframes: { x: [235, 100, 210, 235], y: [100, 200, 160, 100] }, duration: 9, repeat: -1 }); // magnifier moves
    }, root);
    return () => ctx.revert(); // cleanup
  }, []);
  return (
    <svg ref={root} viewBox="0 0 300 330" className="w-full max-w-[460px] justify-self-center drop-shadow-xl" role="img" aria-label="Audit checklist being completed and approved">
      <rect x="20" y="14" width="250" height="300" rx="10" fill="#f5f4ef" />
      <rect x="110" y="4" width="70" height="20" rx="6" fill="#aaa" />
      <text x="40" y="55" className="hand" fontSize="24" fill="#1c1c1c">Branch audit sheet</text>
      {items.map((t, i) => {
        const y = 95 + i * 40;
        return (
          <g key={t}>
            <clipPath id={`line${i}`}><rect className="reveal-bar" x="72" y={y - 22} width="0" height="32" /></clipPath>
            <rect x="40" y={y - 16} width="18" height="18" fill="none" stroke="#1c1c1c" />
            <text x="72" y={y} className="hand" fontSize="20" fill="#1c1c1c" clipPath={`url(#line${i})`}>{t}</text>
            <path className="tick" d={`M43 ${y - 8}l6 7l13 -17`} fill="none" stroke="#1f7a4d" strokeWidth="4" strokeDasharray="40" strokeDashoffset="40" />
          </g>
        );
      })}
      <g className="stamp" opacity="0"><g transform="translate(150 268) rotate(-14)">
        <rect x="-70" y="-22" width="140" height="44" rx="6" fill="none" stroke="#1f7a4d" strokeWidth="4" />
        <text textAnchor="middle" y="8" fontSize="22" fontWeight="700" fill="#1f7a4d">APPROVED</text>
      </g></g>
      <g className="pen"><path d="M0 0L8-18L18-10Z" fill="#1c1c1c" /><path d="M8-18L46-68L56-60L18-10Z" fill="#ffce00" stroke="#1c1c1c" /></g>
      <g className="glass"><circle r="26" fill="#fff3" stroke="#8b7100" strokeWidth="6" /><path d="M19 19L44 44" stroke="#8b7100" strokeWidth="10" strokeLinecap="round" /></g>
    </svg>
  );
}
