import type { BridgeState, V3 } from "./layout";
import type { Cam, Fg, ShotBase } from "./storykit";
import type { CamInfo, Stage } from "./cast";

/** everything the engine needs from a story: src/stories/<episode>/index.ts must provide all of it */
export interface StoryModule {
  TOTAL: number; // length in frames at 30 fps
  FLASH_AT: number; // frame of the white flash (use -1000 for none)
  SHOTS: readonly ShotBase[]; // ids 1..n in order, contiguous frame ranges [a, b)
  layersAt(f: number): { id: number; alpha: number }[];
  camAt(id: number, f: number): Cam;
  dofAt(f: number): { cInf: number; focus?: (f: number) => V3 };
  FOREGROUND: readonly Fg[];
  bridgeState(id: number, t: number): BridgeState; // what the bridge does (bounce, collapse); calm story: all zeros
  SNAP: number; // when the bolt snaps (calm story: any large number)
  front(tau: number): number; // z of the marching column front (calm story: any function)
  stage(id: number, t: number, b: BridgeState, cam: CamInfo): Stage; // who stands where
  snapFx(tau: number, at: V3, out: Stage): void; // effects of the collapse (calm story: do nothing)
  splashFx(tau: number, out: Stage): void;
  creakFx(t: number, pts: V3[], out: Stage, size?: number): void;
  SIGN_AT: V3; // where the sign post stands
  signVisible(id: number): boolean;
}
