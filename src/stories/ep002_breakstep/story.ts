// Episode 2 "Break Step": golden hour at the near bank. A column marches in lockstep toward the officer at the sign, reads it,
// and breaks step; the officer relaxes. Built on the template: same world, same cast, new timeline.
import { D0 } from "../../engine/layout";
import type { V3, BridgeState } from "../../engine/layout";
import { dolly, zoom, pushK, makeCamera, makeDof, makeLayers } from "../../engine/storykit";
import type { Cam, Dof, Fg, Key, Light } from "../../engine/storykit";
export { FPS, D0 } from "../../engine/layout";
export type { V3, BridgeState, Cam, Dof, Fg };

export const TOTAL = 390; // 13 s
export const FLASH_AT = -1000;
export const BREAK = 7.0; // film second at which the column breaks step (a cut hides the pose change)

export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 120, light: "golden", tau: (t) => t }, // wide: officer at the sign, column far on the bridge
  { id: 2, a: 120, b: 210, light: "golden", tau: (t) => t }, // the column from in front, they read the sign
  { id: 3, a: 210, b: 300, light: "golden", tau: (t) => t }, // the officer, the step breaks behind him
  { id: 4, a: 300, b: 390, light: "golden", tau: (t) => t }, // wide: they stroll out of step across the bank
];
export const XFADE: Record<number, number> = {};
export const { shotAt, layersAt } = makeLayers(SHOTS, XFADE);

export const bridgeState = (_id: number, _t: number): BridgeState => ({ bounce: 0, drop: 0, snap: 0, collapsed: false });
export const SNAP = 1e9;
/** z of the column's front row while marching toward the near bank (-z) at 1.6 m/s */
export const front = (tau: number) => -20 - 1.6 * Math.min(tau, BREAK);
const Fz = (id: number, f: number) => front(SHOTS[id - 1].tau(f / 30));

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => dolly([0.6, D0 + 2.8, -49], [1.5, D0 + 1.4, -26], pushK(f, 0, 0.0025), { fov: 46 }) }],
  2: [{ f: 120, s: (f) => { const F = Fz(2, f); return dolly([0.6, D0 + 1.7, F - 7], [0, D0 + 1.5, F + 1], pushK(f, 120, 0.0025), { fov: 38 }); } }],
  3: [{ f: 210, s: (f) => zoom([1.3, D0 + 1.6, -36.6], [2.9, D0 + 1.3, -31.2], 42, pushK(f, 210, 0.0025)) }],
  4: [{ f: 300, s: (f) => dolly([5.0, D0 + 2.0, -47], [0.3, D0 + 1.2, -35], pushK(f, 300, 0.0015), { fov: 42 }) }],
};
export const { camAt, keyEnd } = makeCamera(CAMS, []);

const eyes = (id: number) => (f: number): V3 => [0, D0 + 1.6, Fz(id, f)];
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 120, cInf: 10, focus: eyes(2) },
  { f: 210, cInf: 12, focus: () => [3.35, D0 + 1.6, -31.55] },
  { f: 300, cInf: 0 },
];
export const dofAt = makeDof(DOF);
export const FOREGROUND: Fg[] = [];
