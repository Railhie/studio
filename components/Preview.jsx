"use client";
import { Player } from "@remotion/player";
import StoryVideo from "@/video/StoryVideo";

// Ito ang video preview na lalabas mismo sa localhost:3000
export default function Preview({ plan }) {
  const frames = Math.max(30, Math.round(plan.totalSeconds * 30));
  return (
    <Player
      component={StoryVideo}
      inputProps={{ plan }}
      durationInFrames={frames}
      fps={30}
      compositionWidth={1080}
      compositionHeight={1920}
      acknowledgeRemotionLicense
      controls
      loop
      clickToPlay
      style={{ width: 360, height: 640, borderRadius: 16, overflow: "hidden", border: "1px solid #2a3145" }}
    />
  );
}
