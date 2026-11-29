import * as THREE from "three";
import { DustField } from "../engine/atmosphere";
import { Batch, V, addCartoonVeg, addTownBuilding, boxGeo, lam, quad } from "../engine/buildHelper";
import { Actor, Fx, Pool } from "../engine/billboard";
import { NOINK } from "../engine/ink";
import { grassHD, rep } from "../engine/paint";
import { asphaltHD, concreteFloorHD, makeSignTex, panelWallHD, roadStripeWhiteHD } from "../engine/paintWorld";
import { WorldBase } from "../engine/worldBase";
import { bannerTex, fuelBoardTex } from "./art";
import { stageCast } from "./cast";
import { FPS, SHOTS, ZONE, camAt } from "./story";

/** unlit board on a pole (always MeshBasicMaterial + NOINK layer so the print stays crisp) */
const addSign = (R: THREE.Object3D, x: number, y: number, z: number, map: THREE.Texture, w: number, h: number, yaw = 0, rise = 1.0) => {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, rise + h, 10).translate(0, (rise + h) / 2, 0), lam("signPole", () => ({ color: "#4c5460" })));
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), new THREE.MeshBasicMaterial({ map }));
  board.position.set(0, rise + h / 2, 0.05);
  board.layers.set(NOINK);
  g.add(pole, board);
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  R.add(g);
};
const flat = (key: string, color: string, double = false) => lam(key, () => ({ color, ...(double ? { side: THREE.DoubleSide } : {}) }));

export class WorldScene extends WorldBase {
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private dust: DustField;
  private alarm: THREE.Mesh[] = [];

  constructor() {
    super();
    const R = this.root;
    const T = new Batch();

    // ---------------------------------------------------------------- APRON (day): hangar, fuel truck, two signs, fuel board
    {
      const ax = ZONE.apron[0];
      T.add(quad(V(ax - 70, 0, -70), V(ax - 70, 0, 70), V(ax + 70, 0, 70), V(ax + 70, 0, -70), 14, 14), lam("apronConcrete", () => ({ map: rep(concreteFloorHD("#8b919b"), 1, 1) })));
      T.add(boxGeo(V(ax - 40, 0, -92), V(ax + 80, 13, -70), 4), lam("hangarWall", () => ({ map: rep(panelWallHD("#9fb0c4", "#6f7f94"), 1, 1) })));
      T.add(quad(V(ax - 14, 0, -69.94), V(ax + 14, 0, -69.94), V(ax + 14, 9.5, -69.94), V(ax - 14, 9.5, -69.94)), flat("hangarDoor", "#5c7799"));
      T.add(boxGeo(V(ax - 14.4, 9.5, -69.95), V(ax + 14.4, 10.1, -69.7)), flat("hangarBeam", "#7f8fa6"));
      // fuel truck
      T.add(boxGeo(V(ax + 8.5, 0.7, -12), V(ax + 11.7, 3.0, -4.6)), flat("truckTank", "#c9ced6"));
      T.add(boxGeo(V(ax + 8.5, 0.7, -4.6), V(ax + 11.7, 2.5, -2.0)), flat("truckCab", "#c0353a"));
      T.add(boxGeo(V(ax + 8.5, 0.0, -12), V(ax + 11.7, 0.7, -2.0)), flat("truckBase", "#2a2f3a"));
      T.add(boxGeo(V(ax - 14, 0, -6), V(ax - 11.5, 1.6, -4)), flat("crateA", "#b98a4e"));
      T.add(boxGeo(V(ax - 12.4, 0, -4), V(ax - 10.6, 1.0, -2.6)), flat("crateB", "#a67a42"));
    }
    // ---------------------------------------------------------------- COCKPIT (interior): seen from outside the windshield
    {
      const cx = ZONE.cockpit[0], W = 2.2, h = 2.7;
      const wall = lam("cockWall", () => ({ map: rep(panelWallHD("#8693ab", "#5d6a82"), 1, 1) }));
      T.add(boxGeo(V(cx - W, -0.1, -1.9), V(cx + W, 0.0, 3.2)), flat("cockFloor", "#4a5060"));
      T.add(boxGeo(V(cx - W, h, -1.9), V(cx + W, h + 0.1, 3.2), 0, true), flat("cockCeil", "#59647a"));
      T.add(boxGeo(V(cx - W, 0, -2.0), V(cx + W, h, -1.9), 1.5), wall);
      T.add(boxGeo(V(cx - W - 0.1, 0, -1.9), V(cx - W, h, 3.2), 1.5), wall);
      T.add(boxGeo(V(cx + W, 0, -1.9), V(cx + W + 0.1, h, 3.2), 1.5), wall);
      // dashboard (hides the pilots' lower bodies), glare-shield top, A-pillars and beam framing the "windshield"
      T.add(boxGeo(V(cx - W, 0, 1.0), V(cx + W, 1.05, 1.95)), flat("dash", "#232833"));
      T.add(boxGeo(V(cx - W, 1.05, 1.0), V(cx + W, 1.12, 1.95)), flat("dashTop", "#3b4658"));
      T.add(boxGeo(V(cx - W, 0, 1.95), V(cx - 1.7, h, 2.2)), flat("pillar", "#161a22"));
      T.add(boxGeo(V(cx + 1.7, 0, 1.95), V(cx + W, h, 2.2)), flat("pillar", "#161a22"));
      T.add(boxGeo(V(cx - W, 2.25, 1.95), V(cx + W, h, 2.2)), flat("pillar", "#161a22"));
      // seats
      T.add(boxGeo(V(cx - 0.98, 0, -0.9), V(cx - 0.1, 1.35, -0.35)), flat("seat", "#7b2f3a"));
      T.add(boxGeo(V(cx + 0.1, 0, -0.9), V(cx + 0.98, 1.35, -0.35)), flat("seat", "#7b2f3a"));
      // overhead warning panel + two lamps
      T.add(boxGeo(V(cx - 1.1, 2.0, -1.9), V(cx + 1.1, 2.5, -1.8)), flat("overhead", "#161a22"));
      for (const dx of [-0.5, 0.5]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.05), new THREE.MeshBasicMaterial({ color: "#ff2a2a" }));
        lamp.position.set(cx + dx, 2.25, -1.76);
        lamp.layers.set(NOINK);
        lamp.visible = false;
        R.add(lamp);
        this.alarm.push(lamp);
      }
      for (let i = 0; i < 7; i++) {
        const dot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.1), new THREE.MeshBasicMaterial({ color: i % 3 ? "#42e08a" : "#ffb347" }));
        dot.position.set(cx - 1.5 + i * 0.5, 1.13, 1.5);
        dot.layers.set(NOINK);
        R.add(dot);
      }
      addSign(R, cx + 1.1, 0.4, -1.78, makeSignTex("GIMLI", "AIR BASE", "#f7f3ea", "#241726", "#1f6b3a"), 0.95, 0.95, 0, 0.6);
    }
    // ---------------------------------------------------------------- GIMLI (golden): old runway turned racetrack on Family Day
    {
      const gx = ZONE.gimli[0];
      T.add(quad(V(gx - 230, -0.03, -270), V(gx - 230, -0.03, 200), V(gx + 230, -0.03, 200), V(gx + 230, -0.03, -270), 70, 70), lam("gGrass", () => ({ map: rep(grassHD(), 8, 8) })));
      T.add(quad(V(gx - 11, 0.0, -260), V(gx - 11, 0.0, 160), V(gx + 11, 0.0, 160), V(gx + 11, 0.0, -260), 10, 40), lam("gRunway", () => ({ map: rep(asphaltHD(), 2, 12) })));
      const stripe = lam("gStripe", () => ({ map: rep(roadStripeWhiteHD(), 1, 1) }));
      for (const sx of [-10.2, 10.2]) T.add(quad(V(gx + sx - 0.15, 0.012, -260), V(gx + sx - 0.15, 0.012, 160), V(gx + sx + 0.15, 0.012, 160), V(gx + sx + 0.15, 0.012, -260), 1, 140), stripe);
      for (let z = -250; z < 150; z += 16) T.add(quad(V(gx - 0.18, 0.013, z), V(gx - 0.18, 0.013, z + 7), V(gx + 0.18, 0.013, z + 7), V(gx + 0.18, 0.013, z)), stripe);
      // campers, tents, karts, tyre stacks on the grass at the right of the runway
      const campers: [number, number, string][] = [[27, -58, "#f1ead8"], [32, -48, "#e9dcc0"], [30, -72, "#f4f0e6"], [24, -78, "#dfe6ea"]];
      for (const [x, z, c] of campers) {
        T.add(boxGeo(V(gx + x - 1.3, 0.5, z - 3.2), V(gx + x + 1.3, 3.0, z + 3.2)), flat("camper_" + c, c));
        T.add(boxGeo(V(gx + x - 1.32, 1.4, z - 3.0), V(gx + x + 1.32, 1.75, z + 3.0)), flat("camperStripe", "#c0353a"));
        T.add(boxGeo(V(gx + x - 1.3, 0.0, z - 3.2), V(gx + x + 1.3, 0.5, z + 3.2)), flat("camperBase", "#3a3f4a"));
      }
      const tents: [number, number, string][] = [[27, -38, "#e8821e"], [30, -53, "#2f9aa6"], [14, -62, "#c0353a"]];
      for (const [x, z, c] of tents) {
        const m = flat("tent_" + c, c, true);
        const w = 2.1, d = 2.6, th = 2.0, X = gx + x;
        T.add(quad(V(X - w, 0, z + d), V(X - w, 0, z - d), V(X, th, z - d), V(X, th, z + d)), m);
        T.add(quad(V(X, th, z + d), V(X, th, z - d), V(X + w, 0, z - d), V(X + w, 0, z + d)), m);
      }
      const karts: [number, number, string][] = [[13.5, -50, "#c0353a"], [13.4, -52.6, "#3f6fb5"], [13.6, -55.2, "#e8c45a"]];
      for (const [x, z, c] of karts) {
        T.add(boxGeo(V(gx + x - 0.55, 0.12, z - 1.0), V(gx + x + 0.55, 0.55, z + 1.0)), flat("kart_" + c, c));
        T.add(boxGeo(V(gx + x - 0.62, 0.0, z - 0.8), V(gx + x - 0.42, 0.4, z - 0.3)), flat("tyre", "#1f1526"));
        T.add(boxGeo(V(gx + x + 0.42, 0.0, z - 0.8), V(gx + x + 0.62, 0.4, z - 0.3)), flat("tyre", "#1f1526"));
        T.add(boxGeo(V(gx + x - 0.62, 0.0, z + 0.4), V(gx + x - 0.42, 0.4, z + 0.9)), flat("tyre", "#1f1526"));
        T.add(boxGeo(V(gx + x + 0.42, 0.0, z + 0.4), V(gx + x + 0.62, 0.4, z + 0.9)), flat("tyre", "#1f1526"));
      }
      // trees and the old base behind
      const trees: [string, number, number, number][] = [["round", 36, -30, 7], ["tall", 40, -10, 9], ["round", 34, 8, 6.5], ["tall", -30, -20, 9], ["round", -36, -50, 7.5], ["bush", 17, -48, 2.4], ["tall", 44, -60, 10]];
      trees.forEach(([k, x, z, h], i) => addCartoonVeg(T, k as never, gx + x, -0.03, z, h, 31 + i * 7));
      addTownBuilding(T, gx - 46, 0, -110, Math.PI * 0.5, 16, 12, 9, 1);
      addTownBuilding(T, gx + 52, 0, -120, -Math.PI * 0.5, 14, 11, 8, 2);
      // banner on two poles at the front of the camp
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: bannerTex(), side: THREE.DoubleSide }));
      bm.position.set(gx + 21, 4.2, -44);
      bm.rotation.y = -Math.PI / 2;
      bm.layers.set(NOINK);
      R.add(bm);
      for (const dz of [-3.9, 3.9]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.4, 10).translate(0, 2.7, 0), lam("signPole", () => ({ color: "#4c5460" })));
        pole.position.set(gx + 21.1, 0, -44 + dz);
        R.add(pole);
      }
      addSign(R, gx - 10.3, 0, -7.0, makeSignTex("CHECK", "YOUR UNITS", "#f7f3ea", "#241726", "#d93434"), 3.0, 3.0, 0.6, 1.2);
    }
    // fuel board (apron, S4) as a free-standing board
    addSign(R, ZONE.apron[0] + 30.45, 0, -3.2, fuelBoardTex(), 1.45, 2.0, 0, 0.35);
    // KG / LB boards (apron, S2-S3)
    addSign(R, ZONE.apron[0] - 1.1, 0, -1.2, makeSignTex("KG", "METRIC", "#f7f3ea", "#1f6b3a", "#1f6b3a"), 1.05, 1.05, 0.12, 0.5);
    addSign(R, ZONE.apron[0] + 1.1, 0, -1.2, makeSignTex("LB", "POUNDS", "#f7f3ea", "#c0353a", "#c0353a"), 1.05, 1.05, -0.12, 0.5);

    T.build(R, true);
    this.dust = new DustField(R, { count: 70, center: [ZONE.gimli[0] + 6, 2.6, -16], span: [34, 5, 50], seed: 5 });
    for (let i = 0; i < 14; i++) this.actors.push(new Actor(R));
    for (let i = 0; i < 34; i++) this.fxs.push(new Fx(R));
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const s = SHOTS.find((x) => x.id === id) ?? SHOTS[0];
    const c = camAt(id, f);
    cam.position.set(...c.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(...c.look);
    cam.rotateZ(c.roll);
    cam.fov = c.fov;
    cam.near = 0.2;
    cam.far = 1400;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    const midF = Math.round((s.a + s.b) * 0.5);
    const midCam = camAt(id, midF);
    const focus = V(...c.look);
    this.applyLightingAndAtmosphere(id, s.light, cam, scene, focus, midCam.pos, midCam.look);

    this.dust.update(f / FPS, true);
    const blink = s.line === "alarm" && Math.floor((f - s.a) / 5) % 2 === 0;
    this.alarm.forEach((m) => (m.visible = blink));
    stageCast(id, f, cam, this.pool, this.actors, this.fxs);
    return focus;
  }
}
