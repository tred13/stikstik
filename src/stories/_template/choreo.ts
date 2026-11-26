// TEMPLATE choreography: who stands where, in which pose and with which face, frame by frame.
import { D0 } from "../../engine/layout";
import type { V3, BridgeState } from "../../engine/layout";
import { actor } from "../../engine/actors";
import { setSceneLight } from "../../engine/cast";
import type { Stage, CamInfo } from "../../engine/cast";
import { SHOTS, front } from "./story";

export const SIGN_AT: V3 = [2.25, D0, -30.9]; // EDIT: where the sign post stands
export const signVisible = (_id: number) => false; // EDIT: true from the shot on which the sign should stand
// effects of the collapse: nothing in a calm story
export const snapFx = (_tau: number, _at: V3, _out: Stage) => {};
export const splashFx = (_tau: number, _out: Stage) => {};
export const creakFx = (_t: number, _pts: V3[], _out: Stage, _size?: number) => {};

/** EDIT: everyone on screen at film time t (seconds) in shot id. Called once per frame; `b` = the bridge state. */
export const stage = (id: number, t: number, _b: BridgeState, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], tau = s.tau(t);
  setSceneLight(s.light, cam);
  // example: an officer waits at the near bank, four soldiers stroll toward him out of step
  actor(out, cam, t, { i: 99, kind: "officer", x: 3.35, z: -31.55, mode: "stand", expr: "stern" });
  for (let k = 0; k < 4; k++) {
    const sp = 1.2, z = front(tau) + (k >> 1) * 1.6;
    actor(out, cam, t, { i: k, kind: "soldier", x: (k % 2 ? 0.9 : -0.9), z, mode: "stroll", phase: ((tau * sp / 1.4 + k * 0.27) % 1 + 1) % 1, expr: "grin" });
  }
  return out;
};
