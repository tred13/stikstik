// Declarative placement of ONE character: the story says who / where / which pose / which face;
// this builds the front and side drawings, the blink and the contact shadow (same calls the first episode makes by hand).
import { D0 } from "./layout";
import type { Expr, Prop } from "./toon";
import { OFFICER, KID, PARENT } from "./toon";
import type { FrontOpts, SideOpts } from "./toon";
import { person, blob, viewOf, lidAt, vOf, SOLDIER, BARE, FOLK } from "./cast";
import type { Stage, CamInfo, Who } from "./cast";

export type Kind = "soldier" | "bare" | "folk" | "officer" | "kid" | "parent";
export type ActorSpec = {
  /** unique per character in a shot: seeds the look variant and the blink timing */
  i: number;
  kind: Kind;
  /** metres; y defaults to the bank / deck height */
  x: number; z: number; y?: number;
  /** direction the character faces / walks, (dx, dz). Default (0, -1): toward the near bank, i.e. toward a camera standing on the near bank */
  dir?: [number, number];
  mode?: "march" | "stroll" | "stand" | "sit" | "fall";
  /** step cycle 0..1 (march / stroll) */
  phase?: number;
  expr?: Expr;
  /** eyes: -1 left, 0 straight, 1 right */
  look?: number;
  prop?: Prop;
  facing?: -1 | 0 | 1;
  /** march: how hard the boots hit (1 = normal) */
  stomp?: number;
  scale?: number;
  /** false = no ground shadow */
  shadow?: boolean;
};

const whoOf = (i: number, kind: Kind): Who => {
  const v = vOf(i);
  switch (kind) {
    case "soldier": return { i, o: SOLDIER[v], okey: `s${v}` };
    case "bare": return { i, o: BARE[v], okey: `b${v}` };
    case "folk": return { i, o: FOLK[i % 6], okey: `f${i % 6}` };
    case "officer": return { i, o: OFFICER, okey: "off" };
    case "kid": return { i, o: KID, okey: "kid" };
    case "parent": return { i, o: PARENT, okey: "parent" };
  }
};

export const actor = (out: Stage, cam: CamInfo, t: number, a: ActorSpec) => {
  const { i, kind, x, z, y = D0, dir = [0, -1], mode = "stand", phase = 0, expr = "neutral", look = 0, prop = null, facing, stomp = 1, scale } = a;
  const walking = mode === "march" || mode === "stroll";
  const view = mode === "sit" || mode === "fall" ? { side: false, mirror: false, fs: 1 } : viewOf(cam, x, z, dir[0], dir[1]);
  const blink = expr !== "whistle" ? lidAt(t, i) : 0;
  const fo: FrontOpts = { mode, phase: walking ? phase : 0, expr, look, blink, prop, facing, lift: 60 * stomp };
  const so: SideOpts = walking
    ? { mode: "march", phase, expr, blink, stomp: mode === "stroll" ? 0.55 : stomp, stride: (mode === "stroll" ? 0.875 : 1) * view.fs }
    : { mode: "stand", phase: 0, expr, blink };
  out.places.push(person(cam, whoOf(i, kind), x, y, z, view, fo, so, scale));
  if (a.shadow !== false) mode === "sit" ? blob(out, x, y, z, 1.05, 0.8) : blob(out, x, y, z, scale ?? 1);
};
