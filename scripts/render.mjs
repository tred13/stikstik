// node scripts/render.mjs <episode> [--draft] [--frames=0-299] [--gl=swangle] [--concurrency=2] [--sequence=<dir>]
//   without --sequence: writes output/<episode>.mp4
//   with    --sequence: writes numbered jpeg frames into <dir> (used for resumable rendering)
import { spawnSync } from "child_process";
import fs from "fs";

const [episode, ...rest] = process.argv.slice(2);
if (!episode || !fs.existsSync(`src/stories/${episode}/index.ts`)) {
  console.error(`episode not found. available: ${fs.readdirSync("src/stories").filter((d) => !d.startsWith("_")).join(", ")}`);
  process.exit(1);
}
fs.mkdirSync("output", { recursive: true });
const draft = rest.includes("--draft");
const seq = rest.find((a) => a.startsWith("--sequence="));
const args = rest.filter((a) => a !== "--draft" && !a.startsWith("--sequence="));
if (draft) {
  fs.writeFileSync("output/.draft.json", JSON.stringify({ post: { dpr: 0.5 } })); // WebGL buffer at half size
  args.push("--scale=0.5", "--props=output/.draft.json");
}
const target = seq ? seq.split("=")[1] : `output/${episode}.mp4`;
const base = seq ? ["--sequence", "--image-format=jpeg", "--jpeg-quality=95"] : ["--codec=h264", "--crf=18"];
const run = spawnSync("npx", ["remotion", "render", "src/index.ts", "Short", target, ...base, "--timeout=240000", ...args],
  { stdio: "inherit", env: { ...process.env, EPISODE: episode } });
process.exit(run.status ?? 1);
