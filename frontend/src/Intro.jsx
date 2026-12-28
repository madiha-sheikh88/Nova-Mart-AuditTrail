/* ========== IMPORTS ========== */
import { useLayoutEffect, useRef, useState } from "react"; // React hooks
import gsap from "gsap"; // animation library

/* ========== DATA ========== */
const nGrid = ["10001", "11001", "10101", "10011", "10001"]; // grid that draws N
const mGrid = ["10001", "11011", "10101", "10001", "10001"]; // grid that draws M
const toDots = (grid, centre, letter) => grid.flatMap((row, r) => // go through rows
  [...row].flatMap((v, c) => v === "1" ? [{ x: centre + (c - 2) * 30, y: 200 + r * 34, letter }] : []) // "1" becomes a dot
);
const aDots = [...toDots(nGrid, 500, "n"), ...toDots(mGrid, 700, "m")]; // all dots of N and M
const colors = ["var(--c1)", "var(--c2)", "var(--c3)"]; // the three theme colours
const trails = [1, 2, 3]; // three fading copies behind each dot
const ring = (slot, turn = 0) => { // point on the circle
  const angle = (slot * 2 * Math.PI) / aDots.length + turn; // one slot per dot
  return { x: 600 + 200 * Math.cos(angle), y: 400 + 200 * Math.sin(angle) }; // angle to x and y
};

/* ========== COMPONENT ========== */
function Intro({ theme, seen, onDone, children }) {
  const container = useRef(null); // the main element
  const svgRef = useRef(null); // the SVG
  const timeline = useRef(null); // the animation, used by Skip
  const [done, setDone] = useState(false); // true when the logo is in the corner
  const [run, setRun] = useState(0); // changing this replays the intro

  useLayoutEffect(() => { // runs before the screen is painted
    let docked = false; // remembers if the logo has moved
    let ctx; // holds all GSAP work for easy cleanup

    ctx = gsap.context((self) => { // only targets elements inside our container

      /* ===== LOGO TO LEFT CORNER ===== */
      const place = (duration) => { // moves the logo, taking "duration" seconds
        const ctm = svgRef.current.getScreenCTM(); // how SVG units map to screen pixels
        const toSvg = (x, y) => new DOMPoint(x, y).matrixTransform(ctm.inverse()); // pixels to SVG units
        const box = container.current.querySelector(".logo-word").getBBox(); // size of NOVA MART
        const scale = 22 / (64 * ctm.a); // makes the text 22px
        const spot = toSvg(20, 32); // top left corner
        gsap.to(".logo-word", { x: spot.x - scale * box.x, y: spot.y - scale * (box.y + box.height / 2), scale, svgOrigin: "0 0", duration, ease: "power3.inOut" }); // move logo
      };
      self.add("place", place); // lets the resize handler use it

      self.add("dock", () => { // runs when the intro ends or is skipped
        docked = true; // logo is now in the corner
        setDone(true); // changes Skip into Replay
        place(1.1); // move the logo
        onDone(true); // remember the intro was seen
        gsap.to(".backdrop, .extra", { opacity: 0, duration: 0.8 }); // fade intro background and tagline
        gsap.to(".page", { autoAlpha: 1, duration: 0.8, delay: 0.5 }); // show the new page
      });

      const tl = gsap.timeline({ onComplete: () => ctx.dock() }); // dock when finished
      timeline.current = tl; // save for Skip

      /* ===== 1. TWO BOUNCING BALLS ===== */
      tl.to(".ball", { attr: { rx: 65, ry: 65 }, duration: 0.6, stagger: 0.2, ease: "back.out(1.6)" }, 0); // balls grow
      [[".ball-0", 330, 0.8], [".ball-1", 470, 1]].forEach(([ball, height, start]) => { // one bounces up, one down
        tl.to(ball, { attr: { cy: height }, duration: 0.35, ease: "power2.out" }, start); // jump
        tl.to(ball, { attr: { cy: 400 }, duration: 0.35, ease: "power2.in" }, start + 0.35); // return
        tl.to(ball, { attr: { rx: 80, ry: 52 }, duration: 0.1, yoyo: true, repeat: 1 }, start + 0.7); // squash
      });

      /* ===== 2. DOT WAVE ===== */
      tl.to(".ball-0", { attr: { cx: 200, rx: 28, ry: 28 }, duration: 0.8 }, 1.9); // first ball goes left
      tl.to(".ball-1", { attr: { cx: 1000, rx: 28, ry: 28 }, duration: 0.8 }, 1.9); // second goes right
      const wave = { t: 0 }; // a number that acts as the wave's clock
      tl.to(wave, {
        t: 2.4, duration: 2.4, ease: "none", // count steadily for 2.4 seconds
        onUpdate: () => aDots.forEach((_, i) => { // on each frame, update every dot
          const grow = gsap.utils.clamp(0, 1, (wave.t - i * 0.05) / 0.4); // dots appear one by one
          gsap.set(`#dot-${i}`, {
            attr: { cx: 260 + i * (680 / (aDots.length - 1)), cy: 400 + Math.sin(wave.t * 5 - i * 0.6) * 80 * grow }, // sine makes the wave
            opacity: grow // fade in
          });
        })
      }, 1.9);

      /* ===== 3. EVERYTHING INTO A CIRCLE ===== */
      aDots.forEach((_, i) => { // each dot
        const p = ring(i); // its place on the circle
        tl.to(`#dot-${i}`, { attr: { cx: p.x, cy: p.y }, duration: 0.8, ease: "power2.inOut" }, 4.3); // curl in
      });
      [0, 1].forEach((k) => { // the two balls
        const p = ring((k * aDots.length) / 2 + 0.5); // opposite places between dots
        tl.to(`.ball-${k}`, { attr: { cx: p.x, cy: p.y }, duration: 0.8, ease: "power2.inOut" }, 4.3); // join circle
      });

      const spin = { a: 0 }; // rotation angle
      tl.to(spin, {
        a: Math.PI * 2, duration: 3, ease: "power2.inOut", // one full turn, slow at both ends
        onUpdate: () => {
          aDots.forEach((_, i) => { // move each dot
            const p = ring(i, spin.a); // new position
            gsap.set(`#dot-${i}`, { attr: { cx: p.x, cy: p.y } }); // apply it
            trails.forEach((j) => { // its trail
              const q = ring(i, spin.a - j * 0.07); // slightly behind
              const strength = Math.sin(spin.a / 2) * (0.4 - j * 0.09); // invisible at start and end
              gsap.set(`#trail-${i}-${j}`, { attr: { cx: q.x, cy: q.y }, opacity: strength }); // apply it
            });
          });
          [0, 1].forEach((k) => { // move both balls too
            const p = ring((k * aDots.length) / 2 + 0.5, spin.a); // new position
            gsap.set(`.ball-${k}`, { attr: { cx: p.x, cy: p.y } }); // apply it
          });
        }
      }, 5.1);

      /* ===== 4. FORM THE LETTER A ===== */
      tl.to(".ball", { opacity: 0, duration: 0.5 }, 8.1); // balls fade out
      aDots.forEach((point, i) => { // each dot flies to its place in the A
        tl.to(`#dot-${i}`, { attr: { cx: point.x, cy: point.y, r: 10 }, duration: 1, ease: "power2.inOut" }, 8.1 + i * 0.025);
      });
      tl.fromTo(".pulse", { attr: { r: 130 }, opacity: 1 },
        { attr: { r: 320 }, opacity: 0, duration: 0.9, immediateRender: false }, 9.5); // pulse ring

      /* ===== 5. BRAND NAME ===== */
      tl.to(".side-n", { x: -110, duration: 0.7, ease: "power2.inOut" }, 10.5); // N splits left
      tl.to(".side-m", { x: 110, duration: 0.7, ease: "power2.inOut" }, 10.5); // M splits right
      tl.to(".logo-mark", { opacity: 0, duration: 0.5 }, 11.3); // dots fade out
      tl.fromTo(".w-n, .w-m", { opacity: 0 }, { opacity: 1, duration: 0.5 }, 11.3); // real N and M appear
      tl.fromTo(".w-ova, .w-art", { opacity: 0, x: -50 }, { opacity: 1, x: 0, duration: 0.8, stagger: 0.25 }, 11.9); // "ova" and "art" join
      tl.to(".underline", { attr: { x1: 400, x2: 800 }, opacity: 1, duration: 0.6 }, 13); // draw line
      tl.fromTo(".sub, .tagline", { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.3 }, 13.2); // AuditTrail, catch line
      tl.to({}, { duration: 1 }); // short pause before docking

    }, container);
    // skip only after ctx exists, because finishing the timeline calls ctx.dock()
    if ((seen && run === 0) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) timeline.current.progress(1);

    const onResize = () => docked && ctx.place(0); // keep logo in the corner on resize
    window.addEventListener("resize", onResize); // listen for resizing

    return () => { // cleanup
      window.removeEventListener("resize", onResize); // stop listening
      ctx.revert(); // undo all animations
    };
  }, [run]); // run again on Replay

  /* ========== BUTTON ACTIONS ========== */
  const skip = () => timeline.current.progress(1); // jump to the end
  const replay = () => { onDone(false); setDone(false); setRun((n) => n + 1); }; // reset and start again

  /* ========== SCREEN ========== */
  return (
    <main ref={container} className={`animation-container ${theme}`}>
      <div className="page" key={`page-${run}`}>{children}</div>
      <div className="backdrop" key={`bg-${run}`} />
      <div className="controls">
        <button className="skip-button" onClick={done ? replay : skip}>{done ? "Replay intro" : "Skip intro"}</button>
      </div>

      <svg key={run} ref={svgRef} className="motion-svg" viewBox="0 0 1200 800">
        <ellipse className="ball ball-0" cx="500" cy="400" rx="0" ry="0" fill={colors[0]} />
        <ellipse className="ball ball-1" cx="700" cy="400" rx="0" ry="0" fill={colors[1]} />
        <circle className="pulse" cx="600" cy="260" r="0" opacity="0" />

        <g className="logo-mark">
          {aDots.map((_, i) => ( // draw trails and main dot for each position
            <g key={i} className={`side-${aDots[i].letter}`}>
              {trails.map((j) => (
                <circle key={j} id={`trail-${i}-${j}`} r={12 - j * 2} opacity="0" fill={colors[i % 3]} />
              ))}
              <circle id={`dot-${i}`} className="dot" r="12" opacity="0" fill={colors[i % 3]} />
            </g>
          ))}
        </g>

        <g className="logo-word" fontSize="64" fontWeight="700">
          {[["w-n", 380, 52, "N"], ["w-ova", 434, 150, "OVA"], ["w-m", 616, 62, "M"], ["w-art", 680, 140, "ART"]].map(([name, x, width, text]) => (
            <text key={name} className={`word ${name}`} x={x} y="420" textLength={width} lengthAdjust="spacingAndGlyphs">{text}</text>
          ))}
        </g>
        <g className="extra">
          <text className="sub" x="600" y="488" textAnchor="middle">AuditTrail</text>
          <line className="underline" x1="600" x2="600" y1="515" y2="515" opacity="0" />
          <text className="tagline" x="600" y="560" textAnchor="middle">Real-time tracking for real-time teams.</text>
        </g>
      </svg>
    </main>
  );
}

export default Intro;