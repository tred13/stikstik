import React from "react";
import { Composition } from "remotion";
import { EpisodeShort } from "./engine/Episode";
import { FPS, TOTAL } from "@story";

export const Root: React.FC = () => (
  <Composition id="Short" component={EpisodeShort} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
);
