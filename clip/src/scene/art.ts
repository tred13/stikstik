// Hand-drawn 2D art for this story: the airliner card, the fuel board and the Family Day banner.
import { Pen } from "../engine/toon";
import { ctex } from "../engine/paint";

const INK = "#1f1526";

/** Side-view airliner, nose pointing RIGHT, on a 960x320 canvas. gear=false: wheels up (nose gear collapsed after landing). */
export function drawPlane(p: Pen, gear: boolean) {
  const g = p.g;
  g.lineJoin = "round";
  g.lineCap = "round";
  const body = (c: string) => {
    g.fillStyle = c;
    g.strokeStyle = INK;
    g.lineWidth = 9;
  };
  // far-side wing and tailplane peek (back layer)
  body("#d9dde5");
  g.beginPath(); g.moveTo(520, 188); g.lineTo(420, 250); g.lineTo(372, 250); g.lineTo(430, 188); g.closePath(); g.fill(); g.stroke();
  // tail fin
  body("#c0353a");
  g.beginPath(); g.moveTo(205, 150); g.lineTo(88, 28); g.lineTo(168, 28); g.lineTo(285, 150); g.closePath(); g.fill(); g.stroke();
  // tailplane
  body("#e6e9ef");
  g.beginPath(); g.moveTo(130, 165); g.lineTo(52, 196); g.lineTo(98, 196); g.lineTo(200, 172); g.closePath(); g.fill(); g.stroke();
  // fuselage
  body("#f6f7fa");
  g.beginPath();
  g.moveTo(60, 150);
  g.quadraticCurveTo(40, 168, 78, 200);
  g.lineTo(780, 218);
  g.quadraticCurveTo(930, 214, 925, 168);
  g.quadraticCurveTo(900, 118, 780, 120);
  g.lineTo(150, 124);
  g.quadraticCurveTo(80, 128, 60, 150);
  g.closePath(); g.fill(); g.stroke();
  // belly shade + cheatline
  g.save(); g.clip();
  g.fillStyle = "rgba(120,130,160,0.28)"; g.fillRect(0, 190, 960, 40);
  g.fillStyle = "#c0353a"; g.fillRect(0, 168, 960, 11);
  g.restore();
  // windows + door
  g.fillStyle = "#35506e"; g.strokeStyle = INK; g.lineWidth = 4;
  for (let x = 232; x <= 740; x += 36) { g.beginPath(); g.ellipse(x, 150, 9, 11, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
  // cockpit windows
  g.fillStyle = "#223347"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(812, 134); g.lineTo(862, 134); g.lineTo(884, 156); g.lineTo(812, 156); g.closePath(); g.fill(); g.stroke();
  // near wing (front layer) + engine
  body("#e6e9ef");
  g.beginPath(); g.moveTo(560, 196); g.lineTo(440, 276); g.lineTo(380, 276); g.lineTo(470, 196); g.closePath(); g.fill(); g.stroke();
  body("#9aa3b2");
  g.beginPath(); g.ellipse(500, 262, 58, 27, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = "#4b5566"; g.beginPath(); g.ellipse(548, 262, 11, 20, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  if (gear) {
    g.strokeStyle = INK; g.fillStyle = "#2a2f3a";
    for (const [x, y] of [[600, 214], [330, 205]] as [number, number][]) {
      g.lineWidth = 12; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 44); g.stroke();
      g.lineWidth = 7; g.beginPath(); g.ellipse(x, y + 58, 24, 24, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    g.lineWidth = 10; g.beginPath(); g.moveTo(838, 206); g.lineTo(838, 246); g.stroke();
    g.lineWidth = 7; g.beginPath(); g.ellipse(838, 258, 19, 19, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  }
}

/** Fuel board: tank gauge a bit under half full, with the line that was needed. 512x704 canvas texture. */
export const fuelBoardTex = () =>
  ctex("fuelBoard_v1", 512, 704, (g) => {
    g.fillStyle = "#f7f3ea"; g.beginPath(); g.roundRect(14, 14, 484, 676, 36); g.fill();
    g.lineWidth = 16; g.strokeStyle = INK; g.stroke();
    g.fillStyle = INK; g.font = "900 96px 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("FUEL", 256, 92);
    const x0 = 150, x1 = 362, yTop = 170, yBot = 640, H = yBot - yTop;
    g.fillStyle = "#e7e3d8"; g.fillRect(x0, yTop, x1 - x0, H);
    const fill = 0.44;
    g.fillStyle = "#e8821e"; g.fillRect(x0, yBot - H * fill, x1 - x0, H * fill);
    g.fillStyle = "#c0353a"; g.fillRect(x0, yBot - H * 0.12, x1 - x0, H * 0.12);
    g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(x0, yTop, x1 - x0, H);
    g.lineWidth = 6;
    for (let i = 1; i < 10; i++) { const y = yTop + (H * i) / 10; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + (i % 5 ? 34 : 60), y); g.stroke(); }
    g.setLineDash([16, 10]); g.strokeStyle = "#1f6b3a"; g.lineWidth = 9;
    g.beginPath(); g.moveTo(x0 - 56, yTop + 4); g.lineTo(x1 + 56, yTop + 4); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#1f6b3a"; g.font = "900 40px 'Arial Black', sans-serif"; g.fillText("NEEDED", 256, yTop - 22);
  });

/** Family Day banner (1024x256). */
export const bannerTex = () =>
  ctex("familyBanner_v1", 1024, 256, (g) => {
    g.fillStyle = "#e8821e"; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = "#f7f3ea";
    for (let i = 0; i < 16; i++) { g.fillRect(i * 64, 0, 32, 22); g.fillRect(i * 64 + 32, 234, 32, 22); }
    g.lineWidth = 12; g.strokeStyle = INK; g.strokeRect(6, 6, 1012, 244);
    g.fillStyle = "#fff8e8"; g.strokeStyle = INK; g.lineWidth = 14; g.lineJoin = "round";
    g.font = "900 150px 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.strokeText("FAMILY DAY", 512, 132); g.fillText("FAMILY DAY", 512, 132);
  });
