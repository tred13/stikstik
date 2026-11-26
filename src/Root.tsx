import React from "react";
import { Composition } from "remotion";
import { EpisodeShort } from "./engine/Episode";
import { TOTAL } from "@story";
import { FPS } from "./engine/layout";

export const Root: React.FC = () => (
  <Composition id="Short" component={EpisodeShort} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
);
