import { D0 } from "../../engine/layout";
import type { V3, BridgeState } from "../../engine/layout";
import { actor } from "../../engine/actors";
import type { ActorSpec } from "../../engine/actors";
import { setSceneLight, hh } from "../../engine/cast";
import type { Stage, CamInfo } from "../../engine/cast";
import type { Expr } from "../../engine/toon";
import { SHOTS, front, BREAK } from "./story";

export const SIGN_AT: V3 = [2.25, D0, -30.9];
export const signVisible = (_id: number) => true; // the officer has already put the sign up
export const snapFx = (_tau: number, _at: V3, _out: Stage) => {};
export const splashFx = (_tau: number, _out: Stage) => {};
export const creakFx = (_t: number, _pts: V3[], _out: Stage, _size?: number) => {};

const FILES = [-1.65, -0.55, 0.55, 1.65], ROW = 1.3, N = 12;
const AFTER: Expr[] = ["grin", "smile", "laugh", "smile_closed"];
const frac = (v: number) => ((v % 1) + 1) % 1;

const column = (t: number, cam: CamInfo, out: Stage) => {
  const march = t < BREAK;
  for (let i = 0; i < N; i++) {
    const row = i >> 2, file = FILES[i & 3];
    const spec: ActorSpec = march
      ? {
          // in lockstep: one shared phase, 2 steps a second; they stiffen and look at the sign as they near it
          i, kind: "soldier", x: file, z: front(t) + row * ROW, mode: "march", phase: frac(t),
          expr: t < 5.0 + 0.12 * row ? "stern" : "nervous", look: t < 5.0 + 0.12 * row ? 0 : 1,
        }
      : (() => {
          // after the break: each strolls on its own cadence, drifting apart
          const u = t - BREAK, sp = 0.8 + 0.4 * hh(i, 1);
          const lick = (i === 3 || i === 9) && frac(t * 0.7 + hh(i, 4)) < 0.45;
          return {
            i, kind: "soldier" as const, mode: "stroll" as const, phase: frac(u * sp / 1.4 + hh(i, 5)),
            x: file * (1 + 0.5 * Math.min(u, 6) / 6) + 0.5 * Math.sin(u * 0.9 + i) * Math.min(1, u / 2),
            z: front(BREAK) + row * ROW - sp * u,
            expr: lick ? ("lick" as Expr) : AFTER[i % 4], prop: i === 3 || i === 9 ? ("icecream" as const) : null,
            look: i % 3 === 0 ? (frac(t * 0.3 + hh(i, 6)) < 0.5 ? -1 : 1) : 0,
          };
        })();
    actor(out, cam, t, spec);
  }
};

export const stage = (id: number, t: number, _b: BridgeState, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  setSceneLight(SHOTS[id - 1].light, cam);
  // the officer: stern while they march, relaxed once they break step
  actor(out, cam, t, { i: 99, kind: "officer", x: 3.35, z: -31.55, mode: "stand", facing: 1, expr: t < BREAK ? "stern" : t < BREAK + 1.0 ? "relief" : "smile_closed", scale: 1.1 });
  column(t, cam, out);
  return out;
};
