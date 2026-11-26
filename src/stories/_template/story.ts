// TEMPLATE. Copy this folder to src/stories/epNNN_name, then edit story.ts and choreo.ts. Nothing under src/engine changes.
// Run:  EPISODE=epNNN_name npx remotion studio src/index.ts      check: node scripts/check.mjs epNNN_name
import { D0 } from "../../engine/layout";
import type { V3, BridgeState } from "../../engine/layout";
import { dolly, zoom, pushK, makeCamera, makeDof, makeLayers } from "../../engine/storykit";
import type { Cam, Dof, Fg, Key, Light } from "../../engine/storykit";
export { FPS, D0 } from "../../engine/layout";
export type { V3, BridgeState, Cam, Dof, Fg };

export const TOTAL = 150; // EDIT: length in frames (30 = one second)
export const FLASH_AT = -1000; // EDIT: frame of a white flash (or leave: none)

/** EDIT: shots 1..n in order, frames contiguous. tau(t) = story time in seconds at t seconds into the film
 *  (use tau to run the action on its own clock; the camera and the cast both read it). */
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: TOTAL, light: "day", tau: (t) => t },
];
/** EDIT: crossfade length in frames when shot id begins, e.g. { 2: 8 }. Cuts need no entry. */
export const XFADE: Record<number, number> = {};
export const { shotAt, layersAt } = makeLayers(SHOTS, XFADE);

// ---- the bridge ----
/** what the bridge does in shot id at film time t. Calm: all zeros. bounce = deck motion in metres (negative = down). */
export const bridgeState = (_id: number, _t: number): BridgeState => ({ bounce: 0, drop: 0, snap: 0, collapsed: false });
export const SNAP = 1e9; // no collapse in this story
/** z of the walking group's front row at story time tau (used by cameras that follow the group) */
export const front = (tau: number) => -16 - 1.6 * tau;
const Fz = (id: number, f: number) => front(SHOTS[id - 1].tau(f / 30));

// ---- camera ----
// dolly(pos, look, k): camera slides toward the look point (k from pushK = slow push-in); zoom(pos, look, fov, k): lens zoom.
// Key: { f: start frame, dur: glide length in frames, cut: true = jump }.   Coordinates: x right, y up (deck = D0 = 6), z along the bridge.
// The near bank (sign, officer) is at z -31; a camera at z -39 looking toward +z sees them with the bridge behind.
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => { const F = Fz(1, f); return dolly([1.2, D0 + 1.5, F - 6], [0, D0 + 1.3, F + 1], pushK(f, 0, 0.002), { fov: 40 }); } }],
};
export const { camAt, keyEnd } = makeCamera(CAMS, []); // 2nd argument: impact kicks [[film seconds, strength]]

// ---- lens: depth of field ----
// cInf = blur radius in px at 1080x1920 for things at infinity (0 = all sharp, 8-15 = soft background). focus = world point (default: camera look point).
export const DOF: Dof[] = [{ f: 0, cInf: 0 }];
export const dofAt = makeDof(DOF);

/** optional framing props in front of the lens: { a, b, kit: "plant_bushDetailed" | "cart" | ..., pos: [x, D0, z], s: height in m, yaw } */
export const FOREGROUND: Fg[] = [];
