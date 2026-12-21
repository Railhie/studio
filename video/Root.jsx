import React from "react";
import { Composition } from "remotion";
import StoryVideo from "./StoryVideo";
import plan from "../output/project.json";

const FPS = 30;
const frames = (p) => Math.max(30, Math.round(p.totalSeconds * FPS));

export const Root = () => (
  <Composition
    id="StoryVideo"
    component={StoryVideo}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={frames(plan)}
    defaultProps={{ plan }}
    calculateMetadata={({ props }) => ({ durationInFrames: frames(props.plan) })}
  />
);
