// "The Jet That Ran Out of Fuel" - timeline, shots and camera. Shot boundaries come from public/audio/words.json,
// so the cuts always land on the first word of each narration line (estimated timings locally, real TTS timings on Colab).
import wordsData from "../../public/audio/words.json";

export const FPS = 30;
type LineT = { s: number; e: number; f0: number; f1: number };
const LINES = wordsData.lines as unknown as Record<string, LineT>;
export const TOTAL: number = wordsData.totalFrames;
export const LINE_F0 = (id: string) => LINES[id].f0;

export const ENABLE_AUDIO = false; // audio is muxed with ffmpeg after the frames are rendered
export const SHOW_CAPTIONS = true;
export const FLASH_AT = Math.round(LINES.land.f0 + 0.5 * (LINES.safe.f0 - LINES.land.f0)); // touchdown = the cut in the middle of the "land" shot

export type Light = "day" | "golden" | "interior" | "night";
export type SetName = "sky" | "apron" | "cockpit" | "gimli";
export type V3 = [number, number, number];
export type CamSpec = { pos: V3; look: V3; fov: number; roll: number };

/** world offset of each set so the sets never overlap */
export const ZONE: Record<SetName, V3> = { sky: [0, 0, 0], apron: [500, 0, 0], cockpit: [1000, 0, 0], gimli: [1500, 0, 0] };

export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; line: string; cInf: number };
const PLAN: { line: string; light: Light; set: SetName; cInf: number }[] = [
  { line: "hook", light: "day", set: "sky", cInf: 2 },
  { line: "metric", light: "day", set: "apron", cInf: 5 },
  { line: "math", light: "day", set: "apron", cInf: 5 },
  { line: "half", light: "day", set: "apron", cInf: 4 },
  { line: "alarm", light: "interior", set: "cockpit", cInf: 5 },
  { line: "pilots", light: "interior", set: "cockpit", cInf: 5 },
  { line: "gimli", light: "golden", set: "gimli", cInf: 3 },
  { line: "land", light: "golden", set: "gimli", cInf: 2 },
  { line: "safe", light: "golden", set: "gimli", cInf: 4 },
  { line: "coda", light: "golden", set: "gimli", cInf: 2 },
];
export const SHOTS: ShotDef[] = PLAN.map((p, i) => ({
  id: i + 1,
  a: LINES[p.line].f0,
  b: i === PLAN.length - 1 ? TOTAL : LINES[PLAN[i + 1].line].f0,
  light: p.light,
  set: p.set,
  line: p.line,
  cInf: p.cInf,
}));
export const XFADE: { from: number; to: number; a: number; b: number }[] = [];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (t: number) => { const u = clamp01(t); return u * u * (3 - 2 * u); };
export const smoother = (t: number) => { const u = clamp01(t); return u * u * u * (u * (u * 6 - 15) + 10); };
export const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixV = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** One camera move: a glide from (p0,l0,fov0) to (p1,l1,fov1) over its stretch of the shot. `at` = start as a fraction of the shot. */
type Seg = { at: number; p0: V3; p1: V3; l0: V3; l1: V3; fov0: number; fov1: number; roll?: number };
const seg = (at: number, p0: V3, p1: V3, l0: V3, l1: V3, fov0: number, fov1 = fov0, roll = 0): Seg => ({ at, p0, p1, l0, l1, fov0, fov1, roll });

// Zone-relative coordinates; x right, y up, z toward the viewer. 9:16 is narrow: horizontal half-width = dist * tan(fov/2) * 0.5625.
const CAMS: Record<number, Seg[]> = {
  1: [
    seg(0.0, [0, 90, 0], [2.5, 90.3, -5], [0, 100, -70], [2.5, 100.2, -70], 40, 38, 0.03),
    seg(0.5, [18, 96.8, -46], [15, 97.0, -50], [2.5, 98.4, -70], [3.5, 98.4, -70], 46, 44, -0.03),
  ],
  2: [
    seg(0.0, [1.0, 1.75, 7.0], [0.6, 1.7, 6.0], [0, 1.5, 0], [0, 1.5, 0], 40, 38, 0.03),
    seg(0.55, [0.1, 1.8, 6.2], [-0.2, 1.8, 5.4], [-1.1, 1.5, -1.2], [-1.1, 1.5, -1.2], 38, 36, -0.03),
  ],
  3: [
    seg(0.0, [0, 1.9, 9.5], [0, 1.85, 8.3], [0, 1.45, -1], [0, 1.45, -1], 42, 40, -0.02),
    seg(0.5, [0.5, 1.75, 4.4], [0.2, 1.72, 3.6], [0, 1.65, 0.6], [0, 1.65, 0.6], 36, 34, 0.04),
  ],
  4: [
    seg(0.0, [30.45, 1.9, 8.4], [30.3, 1.85, 7.4], [30.45, 1.7, -1], [30.45, 1.7, -1], 40, 38, 0.02),
    seg(0.6, [30.9, 1.6, 5.2], [30.7, 1.6, 4.4], [30.3, 1.6, 0.4], [30.3, 1.6, 0.4], 38, 36, -0.04),
  ],
  5: [
    seg(0.0, [0, 1.7, 5.2], [0, 1.65, 4.6], [0, 1.5, 0.3], [0, 1.5, 0.3], 40, 38, 0.0),
    seg(0.55, [0.1, 1.55, 3.7], [0.05, 1.55, 3.2], [0, 1.45, 0.3], [0, 1.45, 0.3], 52, 50, 0.05),
  ],
  6: [
    seg(0.0, [-0.52, 1.55, 3.1], [-0.52, 1.52, 2.7], [-0.52, 1.5, 0.3], [-0.52, 1.5, 0.3], 36, 34, -0.03),
    seg(0.5, [0.52, 1.55, 3.1], [0.52, 1.52, 2.7], [0.52, 1.5, 0.3], [0.52, 1.5, 0.3], 36, 34, 0.03),
  ],
  7: [
    seg(0.0, [8, 1.55, -35], [9, 1.55, -36.5], [18, 2.3, -42], [18, 2.3, -42.5], 42, 40, 0.02),
    seg(0.55, [12.5, 1.25, -37.5], [13.5, 1.25, -39], [18.5, 1.4, -42.5], [18.5, 1.4, -43], 38, 36, -0.02),
  ],
  8: [
    seg(0.0, [28, 2.2, 14], [28, 2.2, 6], [0, 5, -6], [0, 3, -16], 40, 38, 0.02),
    seg(0.5, [34, 1.8, -28], [33, 1.8, -30], [0, 2.2, -38], [0, 2.2, -40], 50, 48, -0.04),
  ],
  9: [
    seg(0.0, [12, 1.7, -33], [13, 1.7, -35], [19.5, 1.6, -44], [19.5, 1.6, -44.5], 40, 38, 0.02),
    seg(0.55, [12.5, 1.6, -40], [13.5, 1.6, -41.5], [19.5, 1.7, -45.5], [19.5, 1.7, -45.5], 34, 32, -0.03),
  ],
  10: [
    seg(0.0, [-4, 1.7, 2], [-4.5, 2.0, 0], [-10.3, 2.3, -7], [-10.3, 2.6, -7], 44, 42, 0.0),
  ],
};

export const shotAt = (f: number): ShotDef => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

const rawCam = (s: ShotDef, f: number): CamSpec => {
  const segs = CAMS[s.id];
  const u = (f - s.a) / Math.max(1, s.b - s.a);
  let k = 0;
  for (let i = 0; i < segs.length; i++) if (u >= segs[i].at) k = i;
  const cur = segs[k];
  const end = k + 1 < segs.length ? segs[k + 1].at : 1;
  const t = smoother((u - cur.at) / Math.max(1e-3, end - cur.at));
  const z = ZONE[s.set];
  const add = (v: V3): V3 => [v[0] + z[0], v[1] + z[1], v[2] + z[2]];
  return { pos: add(mixV(cur.p0, cur.p1, t)), look: add(mixV(cur.l0, cur.l1, t)), fov: mix(cur.fov0, cur.fov1, t), roll: cur.roll ?? 0 };
};

const kickAt = (f: number, f0: number, amp = 1) => {
  const k = f - f0;
  if (k < 0 || k > 7) return 0;
  return Math.cos(k * Math.PI * 0.9) * (1 - k / 7) * amp;
};

export const camAt = (id: number, f: number): CamSpec => {
  const s = SHOTS[id - 1];
  const cur = rawCam(s, f);
  const ka = kickAt(f, FLASH_AT, 1.6) + kickAt(f, LINES.alarm.f0 + 40, 0.9);
  if (!ka) return cur;
  const dx = cur.look[0] - cur.pos[0], dz = cur.look[2] - cur.pos[2];
  const dist = Math.hypot(dx, cur.look[1] - cur.pos[1], dz) || 1;
  const horiz = Math.hypot(dx, dz) || 1;
  const m = 0.0042 * Math.tan((cur.fov * Math.PI) / 360) * dist * ka;
  return { ...cur, look: [cur.look[0] - (dz / horiz) * m, cur.look[1] + 0.65 * m, cur.look[2] + (dx / horiz) * m], roll: cur.roll + ka * 0.008 };
};

export const dofAt = (f: number): { cInf: number } => ({ cInf: shotAt(f).cInf });
export const focusAt = (id: number, f: number): V3 => camAt(id, f).look;
export const flashLevelAt = (f: number): number => (f >= FLASH_AT && f < FLASH_AT + 4 ? Math.sin(((f - FLASH_AT + 0.5) / 4) * Math.PI) : 0);
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
export const lightAt = (f: number): Light => shotAt(f).light;
