import React from "react";
import { useCurrentFrame, useVideoConfig, spring } from "remotion";

// ====== Sukat ng stickman (sa pixels, bago i-scale) ======
const LEG_UP = 70;
const LEG_LOW = 70;
const ARM_UP = 55;
const ARM_LOW = 55;
const TORSO = 100;
const HEAD_R = 36;

const rad = (d) => (d * Math.PI) / 180;
// Angle: 0 = diretso pababa, 90 = pasulong, 180 = pataas
const seg = ([x, y], angle, len) => [x + Math.sin(rad(angle)) * len, y + Math.cos(rad(angle)) * len];
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

// ====== POSES: dito pinapagalaw ang mga braso at binti ======
// Bawat pose ay nagbabalik ng anggulo ng [itaas, ibaba] ng braso/binti.
export function getPose(name, t) {
  const sw = (f) => Math.sin(t * Math.PI * 2 * f);
  const cw = (f) => Math.cos(t * Math.PI * 2 * f);
  const base = {
    lean: 0, dy: 0, rot: 0, headTilt: 0, tears: false,
    la: [-8, -4], ra: [8, 4], ll: [-5, -5], rl: [5, 5],
  };

  switch (name) {
    case "walk": {
      const s = sw(1.4), c = cw(1.4);
      return {
        ...base, lean: 3, dy: -Math.abs(s) * 4,
        ll: [32 * s, 32 * s - 30 * Math.max(0, c)],
        rl: [-32 * s, -32 * s - 30 * Math.max(0, -c)],
        la: [-28 * s, -28 * s + 18],
        ra: [28 * s, 28 * s + 18],
      };
    }
    case "run": {
      const s = sw(2.4), c = cw(2.4);
      return {
        ...base, lean: 14, dy: -Math.abs(s) * 22,
        ll: [58 * s, 58 * s - 75 * Math.max(0, c)],
        rl: [-58 * s, -58 * s - 75 * Math.max(0, -c)],
        la: [-60 * s, -60 * s + 85],
        ra: [60 * s, 60 * s + 85],
      };
    }
    case "wave":
      return { ...base, ra: [150, 150 + 30 * sw(2.5)], la: [-8, -4 + sw(0.6) * 4] };
    case "point":
      return { ...base, lean: 3, ra: [88, 88], la: [-10, -6] };
    case "sit":
      return { ...base, lean: -2, ll: [80, 2], rl: [88, 4], la: [20, 62], ra: [26, 66] };
    case "jump": {
      const u = Math.abs(sw(0.8));
      return {
        ...base, dy: -150 * u,
        ll: [28 * u, -10 * u], rl: [-12 * u, -50 * u],
        la: [20 + 130 * u, 30 + 130 * u], ra: [20 + 130 * u, 30 + 130 * u],
      };
    }
    case "think":
      return { ...base, headTilt: 8, ra: [40, 172], la: [-10, -4], lean: 1 };
    case "cry":
      return {
        ...base, tears: true, headTilt: 14, lean: 6, dy: sw(5) * 3,
        la: [30, 165], ra: [34, 168],
      };
    case "celebrate": {
      const u = Math.abs(sw(1.2));
      return {
        ...base, dy: -70 * u,
        ll: [-16, -16 - 10 * u], rl: [16, 16 - 10 * u],
        la: [-150 - 20 * sw(2.4), -150 - 20 * sw(2.4)],
        ra: [150 + 20 * sw(2.4), 150 + 20 * sw(2.4)],
      };
    }
    case "fall": {
      const p = clamp(t / 0.6, 0, 1);
      const e = p * p;
      return {
        ...base, rot: 86 * e, headTilt: 10 * e,
        la: [-100 - 40 * sw(5) * (1 - p), -100 - 40 * sw(5) * (1 - p)],
        ra: [100 + 40 * sw(5.5) * (1 - p), 100 + 40 * sw(5.5) * (1 - p)],
        ll: [-14, -14], rl: [20, 20],
      };
    }
    case "shrug":
      return { ...base, la: [-62, -160], ra: [62, 160], headTilt: 6 };
    default: // stand
      return { ...base, la: [-8 + sw(0.5) * 3, -4], ra: [8 - sw(0.5) * 3, 4], dy: sw(0.5) * 2 };
  }
}

// ====== Isang linya na may outline (para kita kahit anong background) ======
function Limb({ a, b, color, outline, w = 12 }) {
  return (
    <>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={outline} strokeWidth={w + 7} strokeLinecap="round" />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={w} strokeLinecap="round" />
    </>
  );
}

// ====== Mukha ======
function Face({ cx, cy, expression, ink, t }) {
  const fx = cx + 6;
  const eye = (dx, r = 4.5) => <circle cx={fx + dx} cy={cy - 4} r={r} fill={ink} />;
  const stroke = { stroke: ink, strokeWidth: 4, strokeLinecap: "round", fill: "none" };
  const blink = Math.sin(t * 3.1) > 0.985 ? 0.2 : 1;

  switch (expression) {
    case "happy":
      return (
        <g>
          <g transform={`translate(0 ${cy - 4}) scale(1 ${blink}) translate(0 ${-(cy - 4)})`}>{eye(-9)}{eye(9)}</g>
          <path d={`M ${fx - 12} ${cy + 10} Q ${fx} ${cy + 26} ${fx + 12} ${cy + 10}`} {...stroke} />
        </g>
      );
    case "laugh":
      return (
        <g>
          <path d={`M ${fx - 15} ${cy - 2} Q ${fx - 9} ${cy - 11} ${fx - 3} ${cy - 2}`} {...stroke} />
          <path d={`M ${fx + 3} ${cy - 2} Q ${fx + 9} ${cy - 11} ${fx + 15} ${cy - 2}`} {...stroke} />
          <path d={`M ${fx - 13} ${cy + 9} Q ${fx} ${cy + 36} ${fx + 13} ${cy + 9} Z`} fill={ink} />
        </g>
      );
    case "sad":
      return (
        <g>
          {eye(-9)}{eye(9)}
          <path d={`M ${fx - 16} ${cy - 13} L ${fx - 4} ${cy - 18}`} {...stroke} strokeWidth={3} />
          <path d={`M ${fx + 16} ${cy - 13} L ${fx + 4} ${cy - 18}`} {...stroke} strokeWidth={3} />
          <path d={`M ${fx - 10} ${cy + 20} Q ${fx} ${cy + 9} ${fx + 10} ${cy + 20}`} {...stroke} />
        </g>
      );
    case "angry":
      return (
        <g>
          {eye(-9)}{eye(9)}
          <path d={`M ${fx - 17} ${cy - 15} L ${fx - 3} ${cy - 8}`} {...stroke} strokeWidth={4.5} />
          <path d={`M ${fx + 17} ${cy - 15} L ${fx + 3} ${cy - 8}`} {...stroke} strokeWidth={4.5} />
          <path d={`M ${fx - 11} ${cy + 20} Q ${fx} ${cy + 10} ${fx + 11} ${cy + 20}`} {...stroke} />
        </g>
      );
    case "surprised":
      return (
        <g>
          {eye(-9, 6)}{eye(9, 6)}
          <path d={`M ${fx - 16} ${cy - 15} Q ${fx - 9} ${cy - 22} ${fx - 2} ${cy - 15}`} {...stroke} strokeWidth={3} />
          <path d={`M ${fx + 2} ${cy - 15} Q ${fx + 9} ${cy - 22} ${fx + 16} ${cy - 15}`} {...stroke} strokeWidth={3} />
          <circle cx={fx} cy={cy + 17} r={7} {...stroke} />
        </g>
      );
    case "scared": {
      const shake = Math.sin(t * 40) * 1.2;
      return (
        <g transform={`translate(${shake} 0)`}>
          <circle cx={fx - 9} cy={cy - 4} r={8} {...stroke} strokeWidth={3} />
          <circle cx={fx + 9} cy={cy - 4} r={8} {...stroke} strokeWidth={3} />
          <circle cx={fx - 9} cy={cy - 4} r={2.5} fill={ink} />
          <circle cx={fx + 9} cy={cy - 4} r={2.5} fill={ink} />
          <path d={`M ${fx - 16} ${cy - 16} L ${fx - 3} ${cy - 21}`} {...stroke} strokeWidth={3} />
          <path d={`M ${fx + 16} ${cy - 16} L ${fx + 3} ${cy - 21}`} {...stroke} strokeWidth={3} />
          <path d={`M ${fx - 12} ${cy + 19} q 4 -7 8 0 t 8 0 t 8 0`} {...stroke} strokeWidth={3} />
          <path d={`M ${cx + 40} ${cy - 20} q 6 12 0 16 q -6 -4 0 -16 Z`} fill="#5bc0ff" />
        </g>
      );
    }
    case "think":
      return (
        <g>
          {eye(-9)}{eye(9)}
          <path d={`M ${fx - 16} ${cy - 13} L ${fx - 3} ${cy - 14}`} {...stroke} strokeWidth={3} />
          <path d={`M ${fx + 3} ${cy - 20} Q ${fx + 10} ${cy - 25} ${fx + 17} ${cy - 17}`} {...stroke} strokeWidth={3} />
          <path d={`M ${fx - 6} ${cy + 17} L ${fx + 9} ${cy + 14}`} {...stroke} />
        </g>
      );
    default: // neutral
      return (
        <g>
          <g transform={`translate(0 ${cy - 4}) scale(1 ${blink}) translate(0 ${-(cy - 4)})`}>{eye(-9)}{eye(9)}</g>
          <path d={`M ${fx - 9} ${cy + 15} L ${fx + 9} ${cy + 15}`} {...stroke} />
        </g>
      );
  }
}

// ====== Sumbrero ======
function Hat({ type, cx, cy, color }) {
  const top = cy - HEAD_R;
  const ol = { stroke: "rgba(0,0,0,0.35)", strokeWidth: 2 };
  switch (type) {
    case "cap":
      return (
        <g>
          <path d={`M ${cx - 37} ${cy - 6} A 37 36 0 0 1 ${cx + 37} ${cy - 6} Z`} fill={color} {...ol} />
          <rect x={cx + 8} y={cy - 12} width={52} height={9} rx={4} fill={color} {...ol} />
        </g>
      );
    case "tophat":
      return (
        <g>
          <rect x={cx - 24} y={top - 46} width={48} height={50} fill="#1d1d1f" {...ol} />
          <rect x={cx - 24} y={top - 12} width={48} height={8} fill={color} />
          <rect x={cx - 40} y={top + 2} width={80} height={9} rx={4} fill="#1d1d1f" {...ol} />
        </g>
      );
    case "beanie":
      return (
        <g>
          <path d={`M ${cx - 37} ${cy - 4} A 37 40 0 0 1 ${cx + 37} ${cy - 4} Z`} fill={color} {...ol} />
          <rect x={cx - 38} y={cy - 12} width={76} height={11} rx={5} fill="rgba(0,0,0,0.25)" />
          <circle cx={cx} cy={top - 6} r={10} fill="#fff" {...ol} />
        </g>
      );
    case "crown":
      return (
        <polygon
          points={`${cx - 27},${top + 6} ${cx - 27},${top - 24} ${cx - 13},${top - 9} ${cx},${top - 28} ${cx + 13},${top - 9} ${cx + 27},${top - 24} ${cx + 27},${top + 6}`}
          fill="#f5c518" {...ol}
        />
      );
    case "party":
      return (
        <g>
          <polygon points={`${cx - 22},${top + 4} ${cx + 22},${top + 4} ${cx},${top - 62}`} fill={color} {...ol} />
          <circle cx={cx} cy={top - 64} r={7} fill="#fff" />
        </g>
      );
    default:
      return null;
  }
}

// ====== Props na hawak ======
function Prop({ type, hand, handL, color, outline, cx, cy }) {
  const [hx, hy] = hand;
  switch (type) {
    case "glasses":
      return (
        <g fill="none" stroke={outline === "#fff" ? "#fff" : "#222"} strokeWidth={4}>
          <circle cx={cx + 6 - 10} cy={cy - 4} r={11} />
          <circle cx={cx + 6 + 10} cy={cy - 4} r={11} />
          <line x1={cx + 6 - 1} y1={cy - 4} x2={cx + 6 + 1} y2={cy - 4} />
        </g>
      );
    case "coffee":
      return (
        <g>
          <rect x={hx - 13} y={hy - 28} width={26} height={30} rx={4} fill="#fff" stroke="#6b4423" strokeWidth={3} />
          <rect x={hx - 13} y={hy - 18} width={26} height={8} fill="#6b4423" />
          <path d={`M ${hx - 5} ${hy - 36} q -5 -8 0 -14 M ${hx + 5} ${hy - 36} q -5 -8 0 -14`} stroke="#aaa" strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      );
    case "phone":
      return <rect x={hx - 9} y={hy - 26} width={18} height={30} rx={4} fill="#111" stroke="#7dd3fc" strokeWidth={3} />;
    case "umbrella":
      return (
        <g>
          <line x1={hx} y1={hy + 20} x2={hx} y2={hy - 95} stroke="#444" strokeWidth={5} strokeLinecap="round" />
          <path d={`M ${hx - 70} ${hy - 90} Q ${hx} ${hy - 190} ${hx + 70} ${hy - 90} Q ${hx + 35} ${hy - 105} ${hx} ${hy - 90} Q ${hx - 35} ${hy - 105} ${hx - 70} ${hy - 90} Z`} fill={color} stroke="rgba(0,0,0,.35)" strokeWidth={3} />
        </g>
      );
    case "sword":
      return (
        <g strokeLinecap="round">
          <line x1={hx - 14} y1={hy + 16} x2={hx + 70} y2={hy - 90} stroke="#cfd8dc" strokeWidth={8} />
          <line x1={hx - 22} y1={hy - 6} x2={hx + 6} y2={hy + 12} stroke="#8d6e63" strokeWidth={8} />
        </g>
      );
    case "bag":
      return (
        <g>
          <rect x={handL[0] - 20} y={handL[1] - 2} width={40} height={36} rx={5} fill={color} stroke="rgba(0,0,0,.4)" strokeWidth={3} />
          <path d={`M ${handL[0] - 10} ${handL[1] - 2} q 10 -16 20 0`} stroke="rgba(0,0,0,.5)" strokeWidth={4} fill="none" />
        </g>
      );
    default:
      return null;
  }
}

// ====== ANG STICKMAN ======
// x, y = saan nakatayo ang paa (sa pixels ng video)
export function Stickman({ character, cast, x, y, scale = 2.3, accent = "#ffcc00", delay = 0 }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const p = getPose(cast.pose, t);
  const color = character.color;
  const outline = luminance(color) > 0.55 ? "#1b1b1f" : "#ffffff";
  const ink = luminance(color) > 0.55 ? "#1b1b1f" : "#ffffff";
  const hatColor = luminance(color) > 0.8 ? "#d64550" : color;

  // Ang taas ng balakang para dumikit ang paa sa lupa
  const legReach = (l) => LEG_UP * Math.cos(rad(l[0])) + LEG_LOW * Math.cos(rad(l[1]));
  const hipY = -Math.max(legReach(p.ll), legReach(p.rl)) + p.dy;
  const hip = [0, hipY];

  const kneeL = seg(hip, p.ll[0], LEG_UP), footL = seg(kneeL, p.ll[1], LEG_LOW);
  const kneeR = seg(hip, p.rl[0], LEG_UP), footR = seg(kneeR, p.rl[1], LEG_LOW);

  const shoulder = [0, hipY - TORSO];
  const elbowL = seg(shoulder, p.la[0], ARM_UP), handL = seg(elbowL, p.la[1], ARM_LOW);
  const elbowR = seg(shoulder, p.ra[0], ARM_UP), handR = seg(elbowR, p.ra[1], ARM_LOW);

  const head = [shoulder[0] + p.headTilt * 0.6, shoulder[1] - HEAD_R - 6];

  const pop = spring({ frame: frame - delay, fps, config: { damping: 11, stiffness: 120 } });
  const flip = cast.facing === "left" ? -1 : 1;
  const s = scale * clamp(pop, 0, 1.15);

  return (
    <g transform={`translate(${x} ${y}) scale(${flip * s} ${s})`} opacity={clamp(pop * 1.5, 0, 1)}>
      <ellipse cx={0} cy={4} rx={62} ry={12} fill="rgba(0,0,0,0.28)" />
      <g transform={`translate(0 ${-p.rot * 0.22}) rotate(${p.rot})`}>
        {/* binti */}
        <Limb a={hip} b={kneeL} color={color} outline={outline} />
        <Limb a={kneeL} b={footL} color={color} outline={outline} />
        <Limb a={hip} b={kneeR} color={color} outline={outline} />
        <Limb a={kneeR} b={footR} color={color} outline={outline} />

        {/* katawan (may konting yuko) */}
        <g transform={`rotate(${p.lean} ${hip[0]} ${hip[1]})`}>
          <Limb a={hip} b={shoulder} color={color} outline={outline} w={13} />
          <Limb a={shoulder} b={elbowL} color={color} outline={outline} />
          <Limb a={elbowL} b={handL} color={color} outline={outline} />
          <Limb a={shoulder} b={elbowR} color={color} outline={outline} />
          <Limb a={elbowR} b={handR} color={color} outline={outline} />

          <Prop type={character.prop === "glasses" ? "none" : character.prop} hand={handR} handL={handL} color={accent} outline={outline} cx={head[0]} cy={head[1]} />

          {/* ulo */}
          <g transform={`rotate(${p.headTilt} ${head[0]} ${head[1] + HEAD_R})`}>
            <circle cx={head[0]} cy={head[1]} r={HEAD_R + 3.5} fill={outline} />
            <circle cx={head[0]} cy={head[1]} r={HEAD_R} fill={color} />
            <Face cx={head[0]} cy={head[1]} expression={cast.expression} ink={ink} t={t} />
            {p.tears && (
              <g fill="#5bc0ff">
                {[0, 1].map((i) => {
                  const k = ((t * 1.6 + i * 0.5) % 1);
                  return <circle key={i} cx={head[0] + 6 + (i ? 9 : -9)} cy={head[1] + 4 + k * 60} r={5 * (1 - k * 0.5)} opacity={1 - k} />;
                })}
              </g>
            )}
            <Hat type={character.hat} cx={head[0]} cy={head[1]} color={hatColor} />
            {character.prop === "glasses" && (
              <Prop type="glasses" hand={handR} handL={handL} color={accent} outline={outline} cx={head[0]} cy={head[1]} />
            )}
          </g>
        </g>
      </g>
    </g>
  );
}
