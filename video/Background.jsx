import React from "react";
import { useCurrentFrame } from "remotion";

export const W = 1080;
export const H = 1920;
export const GROUND_Y = 1450; // linya ng lupa

const SKIES = {
  day: ["#7cc8f5", "#d9f2ff"],
  night: ["#080b24", "#2a2763"],
  sunset: ["#4b2a6b", "#ff8a5c"],
  storm: ["#2c3345", "#6a7388"],
  indoor: ["#e9d8c4", "#d8c1a6"],
};

const SKY_ELEMENTS = ["sun", "moon", "stars", "cloud"];
const SLOTS = [170, 900, 540, 330, 760, 980];

// ---------- mga bagay sa langit ----------
function Sun() {
  return (
    <g>
      <circle cx={850} cy={330} r={150} fill="#ffe27a" opacity={0.25} />
      <circle cx={850} cy={330} r={100} fill="#ffd23f" />
    </g>
  );
}
function Moon() {
  return (
    <g>
      <defs>
        <radialGradient id="moonglow"><stop offset="0" stopColor="#fffbe0" stopOpacity="0.35" /><stop offset="1" stopColor="#fffbe0" stopOpacity="0" /></radialGradient>
        <mask id="moonmask">
          <rect x={0} y={0} width={W} height={H} fill="#fff" />
          <circle cx={880} cy={305} r={80} fill="#000" />
        </mask>
      </defs>
      <circle cx={830} cy={330} r={190} fill="url(#moonglow)" />
      <circle cx={830} cy={330} r={85} fill="#f7f2c9" mask="url(#moonmask)" />
    </g>
  );
}
function Stars({ frame }) {
  const pts = Array.from({ length: 28 }, (_, i) => [
    (i * 197 + 60) % W,
    120 + ((i * 331) % 900),
    2 + (i % 3),
  ]);
  return (
    <g fill="#fff">
      {pts.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} opacity={0.5 + 0.5 * Math.sin(frame / 9 + i * 1.7)} />
      ))}
    </g>
  );
}
function Cloud({ frame, i }) {
  const x = ((i * 420 + frame * 0.6 + 100) % (W + 400)) - 200;
  const y = 260 + i * 170;
  return (
    <g fill="#fff" opacity={0.92} transform={`translate(${x} ${y})`}>
      <circle cx={0} cy={0} r={46} /><circle cx={50} cy={-22} r={58} />
      <circle cx={110} cy={0} r={48} /><rect x={-10} y={0} width={130} height={40} rx={20} />
    </g>
  );
}

// ---------- mga bagay sa lupa (base = y ng ilalim) ----------
function Ground({ type, x, base, frame, night }) {
  const win = night ? "#ffe58a" : "#a9dcff";
  switch (type) {
    case "tree":
      return (
        <g>
          <rect x={x - 16} y={base - 220} width={32} height={220} fill="#7a4b24" />
          <circle cx={x} cy={base - 270} r={100} fill="#2f8f46" />
          <circle cx={x - 65} cy={base - 225} r={72} fill="#2a8040" />
          <circle cx={x + 65} cy={base - 225} r={72} fill="#35a04f" />
        </g>
      );
    case "house":
      return (
        <g>
          <rect x={x - 140} y={base - 230} width={280} height={230} fill="#ead2ad" />
          <polygon points={`${x - 170},${base - 230} ${x},${base - 360} ${x + 170},${base - 230}`} fill="#b5483a" />
          <rect x={x - 30} y={base - 120} width={60} height={120} rx={6} fill="#6b3f22" />
          <rect x={x - 115} y={base - 180} width={56} height={56} fill={win} stroke="#6b3f22" strokeWidth={5} />
          <rect x={x + 59} y={base - 180} width={56} height={56} fill={win} stroke="#6b3f22" strokeWidth={5} />
        </g>
      );
    case "building":
      return (
        <g>
          <rect x={x - 110} y={base - 560} width={220} height={560} fill="#5f6d8c" />
          {Array.from({ length: 18 }, (_, i) => (
            <rect key={i} x={x - 80 + (i % 3) * 56} y={base - 520 + Math.floor(i / 3) * 85} width={36} height={52}
              fill={night && i % 4 !== 0 ? "#ffe58a" : "#bcd6f0"} />
          ))}
        </g>
      );
    case "road":
      return (
        <g>
          <rect x={0} y={base - 10} width={W} height={150} fill="#44464f" />
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x={i * 150 + 20} y={base + 55} width={80} height={10} fill="#f1e9a0" />
          ))}
        </g>
      );
    case "grass":
      return (
        <g stroke="#3a9a48" strokeWidth={6} strokeLinecap="round">
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d={`M ${x - 120 + i * 18} ${base + 8} l ${(i % 2 ? 8 : -8)} -34`} />
          ))}
        </g>
      );
    case "mountain":
      return (
        <g>
          <polygon points={`0,${GROUND_Y} 260,${GROUND_Y - 380} 520,${GROUND_Y}`} fill="#6b7a99" />
          <polygon points={`380,${GROUND_Y} 700,${GROUND_Y - 520} 1060,${GROUND_Y}`} fill="#58688a" />
          <polygon points={`700,${GROUND_Y - 520} 640,${GROUND_Y - 420} 700,${GROUND_Y - 440} 760,${GROUND_Y - 420}`} fill="#fff" />
        </g>
      );
    case "bed":
      return (
        <g>
          <rect x={x - 150} y={base - 90} width={300} height={90} rx={8} fill="#8b5a2b" />
          <rect x={x - 140} y={base - 130} width={280} height={50} rx={10} fill="#e8eef7" />
          <rect x={x - 130} y={base - 120} width={80} height={36} rx={14} fill="#fff" />
          <rect x={x - 40} y={base - 125} width={170} height={45} rx={8} fill="#4f7cc8" />
        </g>
      );
    case "mirror":
      return (
        <g>
          <rect x={x - 80} y={base - 520} width={160} height={330} rx={30} fill="#8b6b3a" />
          <rect x={x - 65} y={base - 505} width={130} height={300} rx={22} fill="#cfe9f5" />
          <polygon points={`${x - 40},${base - 490} ${x - 10},${base - 490} ${x - 55},${base - 400}`} fill="#fff" opacity={0.6} />
        </g>
      );
    case "window":
      return (
        <g>
          <rect x={x - 90} y={base - 520} width={180} height={220} fill={win} stroke="#7a5a3a" strokeWidth={10} />
          <line x1={x} y1={base - 520} x2={x} y2={base - 300} stroke="#7a5a3a" strokeWidth={8} />
          <line x1={x - 90} y1={base - 410} x2={x + 90} y2={base - 410} stroke="#7a5a3a" strokeWidth={8} />
        </g>
      );
    case "door":
      return (
        <g>
          <rect x={x - 70} y={base - 300} width={140} height={300} rx={8} fill="#7a4a26" />
          <rect x={x - 50} y={base - 275} width={100} height={110} rx={6} fill="#8b5a30" />
          <circle cx={x + 42} cy={base - 140} r={9} fill="#f2c94c" />
        </g>
      );
    case "car":
      return (
        <g>
          <rect x={x - 150} y={base - 110} width={300} height={80} rx={20} fill="#d64545" />
          <path d={`M ${x - 90} ${base - 110} L ${x - 55} ${base - 175} L ${x + 60} ${base - 175} L ${x + 100} ${base - 110} Z`} fill="#c23b3b" />
          <path d={`M ${x - 70} ${base - 112} L ${x - 45} ${base - 162} L ${x + 50} ${base - 162} L ${x + 82} ${base - 112} Z`} fill="#bfe3f7" />
          <circle cx={x - 90} cy={base - 28} r={34} fill="#222" /><circle cx={x - 90} cy={base - 28} r={14} fill="#aaa" />
          <circle cx={x + 90} cy={base - 28} r={34} fill="#222" /><circle cx={x + 90} cy={base - 28} r={14} fill="#aaa" />
        </g>
      );
    case "bench":
      return (
        <g fill="#7a4a26">
          <rect x={x - 120} y={base - 90} width={240} height={20} />
          <rect x={x - 120} y={base - 150} width={240} height={16} />
          <rect x={x - 100} y={base - 70} width={16} height={70} />
          <rect x={x + 84} y={base - 70} width={16} height={70} />
        </g>
      );
    case "table":
      return (
        <g fill="#8b5a2b">
          <rect x={x - 120} y={base - 130} width={240} height={22} rx={4} />
          <rect x={x - 100} y={base - 108} width={18} height={108} />
          <rect x={x + 82} y={base - 108} width={18} height={108} />
        </g>
      );
    case "desk":
      return (
        <g>
          <rect x={x - 150} y={base - 150} width={300} height={22} rx={4} fill="#7a5230" />
          <rect x={x - 140} y={base - 128} width={90} height={128} fill="#8b6035" />
          <rect x={x + 120} y={base - 128} width={20} height={128} fill="#8b6035" />
          <rect x={x - 20} y={base - 230} width={110} height={80} rx={6} fill="#1f2937" />
          <rect x={x - 10} y={base - 222} width={90} height={60} fill="#60a5fa" />
        </g>
      );
    case "lamp":
      return (
        <g>
          {night && (
            <>
              <defs><radialGradient id="lampglow"><stop offset="0" stopColor="#ffe58a" stopOpacity="0.45" /><stop offset="1" stopColor="#ffe58a" stopOpacity="0" /></radialGradient></defs>
              <circle cx={x} cy={base - 340} r={190} fill="url(#lampglow)" />
            </>
          )}
          <rect x={x - 6} y={base - 320} width={12} height={320} fill="#444" />
          <polygon points={`${x - 40},${base - 320} ${x + 40},${base - 320} ${x + 24},${base - 380} ${x - 24},${base - 380}`} fill={night ? "#ffe58a" : "#f0d070"} />
        </g>
      );
    case "fence":
      return (
        <g fill="#a9743f">
          {Array.from({ length: 9 }, (_, i) => (
            <polygon key={i} points={`${x - 170 + i * 42},${base} ${x - 170 + i * 42},${base - 120} ${x - 160 + i * 42},${base - 138} ${x - 150 + i * 42},${base - 120} ${x - 150 + i * 42},${base}`} />
          ))}
          <rect x={x - 175} y={base - 100} width={360} height={14} />
          <rect x={x - 175} y={base - 55} width={360} height={14} />
        </g>
      );
    case "water":
      return (
        <g>
          <ellipse cx={x} cy={base + 60} rx={230} ry={50} fill="#3b9ae1" />
          <ellipse cx={x - 40 + Math.sin(frame / 15) * 10} cy={base + 56} rx={60} ry={9} fill="none" stroke="#bfe6ff" strokeWidth={4} />
        </g>
      );
    case "clock": {
      const a = (frame / 30) * 6;
      return (
        <g transform={`translate(${x} ${base - 460})`}>
          <circle r={85} fill="#fff" stroke="#333" strokeWidth={10} />
          <line x1={0} y1={0} x2={0} y2={-55} stroke="#222" strokeWidth={8} strokeLinecap="round" transform={`rotate(${a / 12})`} />
          <line x1={0} y1={0} x2={0} y2={-70} stroke="#d64545" strokeWidth={5} strokeLinecap="round" transform={`rotate(${a})`} />
          <circle r={7} fill="#222" />
        </g>
      );
    }
    default:
      return null;
  }
}

export function Background({ background, palette }) {
  const frame = useCurrentFrame();
  const sky = background.sky || "day";
  const [c1, c2] = SKIES[sky] || SKIES.day;
  const night = sky === "night" || sky === "storm";
  const indoor = sky === "indoor";
  const els = background.elements || [];

  const skyEls = els.filter((e) => SKY_ELEMENTS.includes(e));
  const groundEls = els.filter((e) => !SKY_ELEMENTS.includes(e));
  const behind = groundEls.filter((e) => e === "mountain");
  const roads = groundEls.filter((e) => e === "road");
  const front = groundEls.filter((e) => e !== "mountain" && e !== "road");

  const groundColor = indoor ? "#b98a5c" : palette.ground;

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id={`sky-${sky}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c1} />
          <stop offset="1" stopColor={c2} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill={`url(#sky-${sky})`} />

      {skyEls.includes("stars") && <Stars frame={frame} />}
      {skyEls.includes("sun") && <Sun />}
      {skyEls.includes("moon") && <Moon />}
      {skyEls.includes("cloud") && [0, 1].map((i) => <Cloud key={i} frame={frame} i={i} />)}
      {behind.map((e) => <Ground key={e} type={e} x={0} base={GROUND_Y} frame={frame} night={night} />)}

      {/* lupa / sahig */}
      <rect x={0} y={GROUND_Y} width={W} height={H - GROUND_Y} fill={groundColor} />
      {indoor && <rect x={0} y={GROUND_Y} width={W} height={14} fill="#8c6238" />}
      {night && !indoor && <rect x={0} y={GROUND_Y} width={W} height={H - GROUND_Y} fill="#00001e" opacity={0.38} />}
      {!indoor && <rect x={0} y={GROUND_Y} width={W} height={10} fill="rgba(0,0,0,0.12)" />}

      {roads.map((e) => <Ground key={e} type={e} x={0} base={GROUND_Y} frame={frame} night={night} />)}
      {front.map((e, i) => (
        <Ground key={e + i} type={e} x={SLOTS[i % SLOTS.length]} base={GROUND_Y + 30} frame={frame} night={night} />
      ))}
      {night && !indoor && <rect x={0} y={0} width={W} height={GROUND_Y} fill="#00001e" opacity={0.12} />}
    </svg>
  );
}
