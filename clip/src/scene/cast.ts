import * as THREE from "three";
import { Actor, Fx, Pool, charCanvasSize, drawContactBlob, drawSunShadowTail } from "../engine/billboard";
import { LIGHTS } from "../engine/lights";
import { ArmPose, Expr, Outfit, Prop, SKINS, WordTiming, blinkAt, bodyFront, fxBurst, fxIdeaBulb, fxPuff, isSpeakingAt } from "../engine/toon";
import wordsData from "../../public/audio/words.json";
import { drawPlane } from "./art";
import { FPS, SHOTS, ZONE, clamp01, easeOut, smooth } from "./story";

const WORDS = wordsData.words as WordTiming[];

// ------------------------------------------------------------------ the cast
const NAVY = "#1f2d4d";
export const PEARSON: Outfit = { jacket: NAVY, pants: "#171d2d", boots: "#1f1526", hat: "conductor", cap: NAVY, buttons: "#e8c45a", tie: "#c0353a", collar: true, glasses: "aviators", skin: SKINS[1], build: "stout" };
export const QUINTAL: Outfit = { jacket: NAVY, pants: "#171d2d", boots: "#1f1526", hat: "conductor", cap: NAVY, buttons: "#e8c45a", tie: "#c0353a", collar: true, moustache: "#4a3020", skin: SKINS[2] };
export const ENGINEER: Outfit = { jacket: "#f2c230", pants: "#2b3240", boots: "#241726", hat: "cap", cap: "#e8821e", skin: SKINS[3], build: "stout" };
export const CREW: Outfit = { jacket: "#e8821e", pants: "#2b3240", boots: "#241726", hat: "hair", hair: "#2a1a10", skin: SKINS[0] };
const COAT = ["#3f6fb5", "#c0353a", "#5d7a3a", "#e8821e", "#2f9aa6", "#7b5ac9", "#d9a441", "#8c3b4a"];
/** 1980s onlookers: no top hats and bonnets */
export const folk = (v: number, kid = false): Outfit => {
  const o: Outfit = {
    jacket: COAT[v % 8], pants: ["#3b3f52", "#4b5a78", "#6b5a40"][v % 3], boots: "#4a3426", skin: SKINS[v % 4],
    hat: ["hair", "cap", "hair_part", "bun_pencil"][v % 4], hair: ["#4a2e1d", "#2a1a10", "#a86a2a", "#1f1a18", "#c9a24a"][v % 5],
  };
  if (v % 4 === 1) o.cap = COAT[(v + 3) % 8];
  if (v % 5 === 2) o.dress = ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3];
  if (kid) o.build = "kid";
  return o;
};

type Act = {
  x: number; z: number; y?: number; h?: number; o: Outfit; tag: string; expr: Expr;
  mode?: "stand" | "run" | "stroll"; phase?: number; facing?: -1 | 0 | 1; armL?: ArmPose; armR?: ArmPose; prop?: Prop;
  wave?: number; look?: number; seed?: number; talk?: boolean;
};

export function stageCast(shotId: number, frame: number, cam: THREE.PerspectiveCamera, pool: Pool, actors: Actor[], fxs: Fx[]) {
  actors.forEach((a) => { a.mesh.visible = false; a.r = null; });
  fxs.forEach((x) => { x.mesh.visible = false; x.r = null; });

  const s = SHOTS.find((x) => x.id === shotId) ?? SHOTS[0];
  const Z = ZONE[s.set];
  const t = frame / FPS;
  const u = clamp01((frame - s.a) / Math.max(1, s.b - s.a)); // progress through the shot
  const L = LIGHTS[s.light];
  const blobHex = `#${L.blob.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
  const camPos = cam.position;
  let aIdx = 0, fIdx = 0;

  const actor = (a: Act) => {
    const act = actors[aIdx++];
    const wx = Z[0] + a.x, wy = Z[1] + (a.y ?? 0), wz = Z[2] + a.z, hs = a.h ?? 1;
    const [cw, ch, k] = charCanvasSize(camPos.distanceTo(new THREE.Vector3(wx, wy + 1.0, wz)));
    const speaking = a.talk && isSpeakingAt(WORDS, t);
    const blink = speaking ? 0 : blinkAt(frame, 68, a.seed ?? 13);
    const key = `${a.tag}|${a.expr}|${a.mode ?? "stand"}|${Math.round((a.phase ?? 0) * 12)}|${a.facing ?? 0}|${a.armL ?? ""}|${a.armR ?? ""}|${JSON.stringify(a.prop ?? "")}|${(a.wave ?? 0).toFixed(1)}|${a.look ?? 0}|b${blink.toFixed(2)}|${a.talk ? "t" : ""}@${cw}`;
    act.r = pool.req(key, cw, ch, k, (p) =>
      bodyFront(p, a.o, { mode: a.mode ?? "stand", expr: a.expr, phase: a.phase, facing: a.facing ?? 0, armL: a.armL, armR: a.armR, prop: a.prop, wave: a.wave,
        look: a.look, blink, mouthOpen: a.talk ? "auto" : undefined, seed: a.seed ?? 3 }));
    act.mesh.position.set(wx, wy, wz);
    act.mesh.scale.setScalar(hs);
    act.mesh.lookAt(camPos.x, wy, camPos.z);
    act.mesh.visible = true;
    const blob = fxs[fIdx++];
    blob.r = drawContactBlob(pool, blobHex);
    blob.mesh.position.set(wx, wy + 0.015 - (a.y ?? 0) * 0, wz);
    blob.mesh.rotation.set(-Math.PI / 2, 0, 0);
    blob.mesh.scale.set(0.95 * hs, 0.58 * hs, 1);
    blob.mesh.visible = true;
    if (s.light === "day" && (a.y ?? 0) > -0.01) {
      const tail = fxs[fIdx++];
      tail.r = drawSunShadowTail(pool, blobHex);
      tail.mesh.position.set(wx - 0.52 * hs, wy + 0.012, wz - 0.44 * hs);
      tail.mesh.rotation.set(-Math.PI / 2, 0, -0.78);
      tail.mesh.scale.set(1.05 * hs, 2.15 * hs, 1);
      tail.mesh.visible = true;
    }
  };

  /** a drawn card (plane, puff, sparks...) at a world position, facing the camera, optionally rolled */
  const card = (key: string, w: number, h: number, k: number, draw: (p: import("../engine/toon").Pen) => void, x: number, y: number, z: number, sx: number, sy: number, roll = 0, soft = false) => {
    const fx = fxs[fIdx++];
    fx.use(soft);
    fx.r = pool.req(key, w, h, k, draw);
    fx.mesh.position.set(Z[0] + x, Z[1] + y, Z[2] + z);
    fx.mesh.scale.set(sx, sy, 1);
    fx.mesh.lookAt(camPos);
    if (roll) fx.mesh.rotateZ(roll);
    fx.mesh.visible = true;
  };
  const plane = (x: number, y: number, z: number, size: number, gear: boolean, roll = 0) =>
    card(`plane_${gear ? 1 : 0}`, 960, 320, 1, (p) => drawPlane(p, gear), x, y, z, size, size / 3, roll);
  const puff = (x: number, y: number, z: number, ph: number, size: number) =>
    card(`puff_${Math.round(ph * 12)}`, 384, 384, 384 / 500, (p) => fxPuff(p, ph), x, y, z, size, size, 0, true);
  const spark = (x: number, y: number, z: number, age: number, size: number) =>
    card(`spark_${Math.round(age * 10)}`, 384, 384, 384 / 500, (p) => fxBurst(p, age, "#ffd45a", 14, 30, 210), x, y, z, size, size);

  switch (s.line) {
    case "hook": { // both engines gone: the airliner glides across a high sky, smoke trailing from the engine
      const px = -1 + 6 * u;
      plane(px, 100.4, -70, 20, false);
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.9 + i / 3) % 1;
        puff(px + 0.4 - 5 * ph, 98.2 - 0.9 * ph, -69.4, ph, 1.8 + 2.8 * ph);
      }
      break;
    }
    case "metric": {
      actor({ x: 0, z: 0.4, o: ENGINEER, tag: "eng", expr: u < 0.55 ? "smile" : "smug", prop: "clipboard", talk: true, seed: 5, look: u < 0.55 ? 0 : -0.8 });
      break;
    }
    case "math": {
      actor({ x: 0, z: 0.6, o: ENGINEER, tag: "eng", expr: u < 0.5 ? "nervous" : "pained", prop: "clipboard", talk: true, seed: 5, look: u < 0.3 ? -0.8 : u < 0.6 ? 0.8 : 0 });
      break;
    }
    case "half": {
      actor({ x: 29.85, z: 0.8, o: ENGINEER, tag: "eng", expr: u < 0.4 ? "nervous" : "meme_shock", armR: u < 0.4 ? undefined : "raise", talk: true, seed: 5 });
      actor({ x: 31.05, z: 0.3, o: CREW, tag: "crew", expr: "laugh", armL: "hip", seed: 9 });
      break;
    }
    case "alarm": {
      actor({ x: -0.52, y: -0.1, z: 0.3, o: PEARSON, tag: "pearson", expr: u < 0.5 ? "stern" : "shock", talk: true, seed: 7 });
      actor({ x: 0.52, y: -0.1, z: 0.3, o: QUINTAL, tag: "quintal", expr: u < 0.3 ? "stern" : "meme_shock", seed: 11 });
      break;
    }
    case "pilots": {
      actor({ x: -0.52, y: -0.1, z: 0.3, o: PEARSON, tag: "pearson", expr: u < 0.5 ? "smug" : "smile_closed", talk: u < 0.5, seed: 7 });
      actor({ x: 0.52, y: -0.1, z: 0.3, o: QUINTAL, tag: "quintal", expr: u < 0.5 ? "neutral" : "grin", armR: u < 0.5 ? undefined : "point", talk: u >= 0.5, seed: 11 });
      if (u < 0.5) card(`bulb_${Math.round(((t * 1.6) % 1) * 10)}`, 384, 384, 384 / 500, (p) => fxIdeaBulb(p, (t * 1.6) % 1), -0.5, 1.95, 0.4, 0.75, 0.75);
      break;
    }
    case "gimli": {
      const crowd: Act[] = [
        { x: 15.5, z: -43, o: folk(0), tag: "f0", expr: "smile", armR: "wave", wave: 0.3, seed: 21 },
        { x: 17.6, z: -41.4, o: folk(1), tag: "f1", expr: "laugh", seed: 22 },
        { x: 14.6, z: -40.2, o: folk(2, true), tag: "k2", expr: "grin", mode: "run", phase: (t * 1.4) % 1, seed: 23 },
        { x: 19.3, z: -42.6, o: folk(3), tag: "f3", expr: "smile", armL: "hip", seed: 24 },
        { x: 16.2, z: -44.8, o: folk(4, true), tag: "k4", expr: "laugh", mode: "run", phase: (t * 1.4 + 0.4) % 1, seed: 25 },
        { x: 18.3, z: -45.4, o: folk(5), tag: "f5", expr: "grin", seed: 26 },
        { x: 20.3, z: -40.6, o: folk(6), tag: "f6", expr: "smile_closed", seed: 27 },
        { x: 13.8, z: -44, o: folk(7), tag: "f7", expr: "laugh", armR: "raise", seed: 28 },
      ];
      crowd.forEach(actor);
      break;
    }
    case "land": {
      if (u < 0.5) { // approach and touchdown, wheels down
        const e = easeOut(u / 0.5);
        const z = 95 - 109 * e, y = 2.3 + 38 * (1 - e) ** 2.2;
        plane(0, y, z, 16, true, 0.04 * (1 - e));
      } else { // nose gear gone: slide, sparks and dust
        const v = (u - 0.5) / 0.5, z = -24 - 22 * easeOut(v);
        plane(0, 2.0, z, 16, false, -0.07);
        const age = ((frame - s.a) % 9) / 9;
        spark(-0.3, 0.5, z - 6.4, age, 3.4);
        spark(0.6, 0.4, z - 1.2, (age + 0.5) % 1, 2.4);
        for (let i = 0; i < 3; i++) { const ph = (t * 1.1 + i / 3) % 1; puff(0.4, 0.8 + 1.4 * ph, z + 2 + 5 * ph, ph, 2.6 + 3.2 * ph); }
      }
      const run = [{ x: 16, z: -38 }, { x: 18.5, z: -40 }, { x: 15, z: -42 }, { x: 20, z: -36 }, { x: 17, z: -44 }];
      run.forEach((r, i) => {
        const k = clamp01((u - 0.25) * 1.6);
        actor({ x: r.x + 5 * k, z: r.z - 1 * k, o: folk(i + 1, i % 2 === 1), tag: `r${i}`, expr: u < 0.5 ? "nervous" : "meme_shock", mode: "run", phase: (t * 1.8 + i * 0.3) % 1, seed: 40 + i });
      });
      break;
    }
    case "safe": {
      plane(0, 2.0, -47, 16, false, -0.07);
      const pass: Act[] = [
        { x: 18, z: -42, o: folk(1), tag: "p1", expr: "laugh_tears", armL: "raise", armR: "raise", seed: 51 },
        { x: 20.4, z: -44, o: folk(2), tag: "p2", expr: "relief_open", armR: "raise", seed: 52 },
        { x: 16.4, z: -45.5, o: folk(5, true), tag: "p3", expr: "laugh", armL: "raise", armR: "raise", seed: 53 },
        { x: 22.2, z: -41, o: folk(6), tag: "p4", expr: "relief", seed: 54 },
        { x: 19.2, z: -47.2, o: folk(0), tag: "p5", expr: "grin", armL: "raise", seed: 55 },
        { x: 23, z: -46, o: folk(7), tag: "p6", expr: "laugh", armR: "raise", seed: 56 },
      ];
      pass.forEach(actor);
      break;
    }
    case "coda": {
      actor({ x: -9.2, z: -3.4, o: PEARSON, tag: "pearson", expr: "smile", wave: 0.5, armR: "wave", talk: true, seed: 7 });
      actor({ x: -7.3, z: -4.7, o: QUINTAL, tag: "quintal", expr: "grin", armL: "hip", seed: 11 });
      const q = smooth(u);
      plane(-62 - 18 * q, 20 + 24 * q, -78 - 30 * q, 16, false, 0.12);
      break;
    }
  }

  pool.flush();
  actors.forEach((a) => { if (a.mesh.visible) a.bind(); });
  fxs.forEach((x) => { if (x.mesh.visible) x.bind(); });
}
