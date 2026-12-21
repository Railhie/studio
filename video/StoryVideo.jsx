import React from "react";
import {
  AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, interpolate, spring, Easing,
  OffthreadVideo, staticFile,
} from "remotion";
import { Background, W, H } from "./Background";
import { CityBackground3D } from "./CityBackground3D";
import { Stickman } from "./Stickman";

const CHAR_Y = 1500; // kung saan nakatayo ang paa ng mga stickman
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const DRIFT = { walk: 55, run: 190 }; // px kada segundo

// ====== Isang scene ======
function SceneView({ scene, plan, dur }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Transition papasok at palabas
  const inP = scene.id === 1 ? 1 : clamp(frame / 10, 0, 1); // walang fade-in ang unang scene
  const outP = clamp((dur - frame) / 8, 0, 1);
  const ease = Easing.out(Easing.cubic);
  let opacity = 1, tx = 0, zoom = 1;
  if (scene.transition === "fade") opacity = Math.min(inP, outP);
  if (scene.transition === "slide") { tx = (1 - ease(inP)) * 160; opacity = Math.min(inP * 2, outP); }
  if (scene.transition === "zoom") { zoom = 1 + (1 - ease(inP)) * 0.14; opacity = Math.min(inP * 2, outP); }
  zoom += (frame / dur) * 0.035; // dahan-dahang zoom para buhay ang shot

  // Subtitle pop-in
  const sub = spring({ frame: frame - 6, fps, config: { damping: 13, stiffness: 140 } });

  const use3D = plan.use3DBackground !== false;
  // Support Google Flow / Veo / Blender .mp4 clips placed in public/
  const videoSrc = scene.videoClip || plan.videoClip || null;
  const resolvedVideo = videoSrc
    ? (videoSrc.startsWith("http") ? videoSrc : staticFile(videoSrc.replace(/^\//, "")))
    : null;

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity, transform: `translateX(${tx}px) scale(${zoom})`, transformOrigin: "50% 70%" }}>
        {resolvedVideo ? (
          <OffthreadVideo
            src={resolvedVideo}
            muted
            style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", top: 0, left: 0 }}
          />
        ) : use3D ? (
          <CityBackground3D width={W} height={H} background={scene.background} palette={plan.palette} dur={dur} />
        ) : (
          <Background background={scene.background} palette={plan.palette} />
        )}
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
          {scene.cast.map((a, i) => {
            const ch = plan.characters.find((c) => c.id === a.characterId);
            if (!ch) return null;
            const dir = a.facing === "left" ? -1 : 1;
            const x = clamp((a.x / 100) * W + dir * (DRIFT[a.pose] || 0) * t, 90, W - 90);
            return (
              <Stickman key={i} character={ch} cast={a} x={x} y={CHAR_Y + (i % 2) * 18}
                accent={plan.palette.accent} delay={i * 4} />
            );
          })}
        </svg>
      </AbsoluteFill>

      {scene.subtitle ? (
        <div style={{ position: "absolute", left: 50, right: 50, bottom: 140, textAlign: "center", opacity: Math.min(1, outP * 2) }}>
          <span style={{
            display: "inline-block", padding: "20px 34px", borderRadius: 30,
            background: "rgba(0,0,0,0.62)", color: "#fff", fontSize: 62, fontWeight: 800,
            lineHeight: 1.22, fontFamily: "Arial, Helvetica, sans-serif",
            borderBottom: `8px solid ${plan.palette.accent}`,
            transform: `scale(${clamp(sub, 0, 1.06)})`,
          }}>
            {scene.subtitle}
          </span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
}

// ====== Title / hook sa simula ======
function Hook({ text, accent }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 10, stiffness: 110 } });
  const out = interpolate(frame, [62, 78], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (!text || frame > 80) return null;
  return (
    <div style={{ position: "absolute", top: 170, left: 50, right: 50, textAlign: "center", opacity: out, transform: `scale(${clamp(pop, 0, 1.05)})` }}>
      <span style={{
        display: "inline-block", fontSize: 86, fontWeight: 900, lineHeight: 1.12, color: accent,
        fontFamily: "Arial Black, Arial, Helvetica, sans-serif",
        WebkitTextStroke: "10px #000", paintOrder: "stroke fill",
        textShadow: "0 10px 0 rgba(0,0,0,.35)",
      }}>
        {text}
      </span>
    </div>
  );
}

// ====== Ang buong video ======
export default function StoryVideo({ plan }) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  let start = 0;

  return (
    <AbsoluteFill style={{ background: plan.palette.bg }}>
      {plan.scenes.map((s) => {
        const dur = Math.round(s.seconds * fps);
        const from = start;
        start += dur;
        return (
          <Sequence key={s.id} from={from} durationInFrames={dur}>
            <SceneView scene={s} plan={plan} dur={dur} />
          </Sequence>
        );
      })}

      <Hook text={plan.hook} accent={plan.palette.accent} />

      {/* progress bar sa taas */}
      <div style={{ position: "absolute", top: 0, left: 0, height: 10, width: `${(frame / durationInFrames) * 100}%`, background: plan.palette.accent }} />
    </AbsoluteFill>
  );
}
