import { useEffect, useState } from "react";

const stops = [
  { value: 18, label: "LOW RISK", color: "#38c987" },
  { value: 52, label: "MEDIUM RISK", color: "var(--c1)" },
  { value: 86, label: "HIGH RISK", color: "#ff6262" },
];
const arcs = [ // [color, shape]
  ["#38c987", "M 55 205 A 145 145 0 0 1 91.2 102.4"],
  ["#ffce00", "M 91.2 102.4 A 145 145 0 0 1 308.8 102.4"],
  ["#ff6262", "M 308.8 102.4 A 145 145 0 0 1 345 205"],
];

export default function RiskMeter() {
  const [index, setIndex] = useState(0); // which level is showing
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % stops.length), 2600);
    return () => clearInterval(timer); // stop on leaving the page
  }, []);
  const stop = stops[index];

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-[var(--c1)] bg-[var(--bg)] p-6 text-center">
      <p>Risk overview</p>
      <svg viewBox="0 0 400 235" className="mt-4 w-full" aria-hidden="true">
        {arcs.map(([color, d]) => <path key={color} d={d} stroke={color} strokeWidth="24" fill="none" />)}
        <g className="transition-transform duration-1000 motion-reduce:transition-none"
          style={{ transformOrigin: "200px 205px", transform: `rotate(${-90 + stop.value * 1.8}deg)` }}>
          <line x1="200" y1="205" x2="200" y2="83" stroke="var(--c3)" strokeWidth="5" strokeLinecap="round" />
        </g>
        <circle cx="200" cy="205" r="13" fill="#ffce00" />
      </svg>
      <h3 className="font-extrabold" style={{ color: stop.color }}>{stop.label}</h3>
      <p>{stop.value}% assessed risk level</p>
    </div>
  );
}