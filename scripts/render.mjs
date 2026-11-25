// node scripts/render.mjs <episode> [--draft] [--frames=0-299] [--gl=swangle] [--concurrency=2]
import { spawnSync } from "child_process";
import fs from "fs";

const [episode, ...rest] = process.argv.slice(2);
if (!episode || !fs.existsSync(`src/stories/${episode}/index.ts`)) {
  console.error(`episode not found. available: ${fs.readdirSync("src/stories").filter((d) => !d.startsWith("_")).join(", ")}`);
  process.exit(1);
}
fs.mkdirSync("output", { recursive: true });
const draft = rest.includes("--draft");
const args = rest.filter((a) => a !== "--draft");
if (draft) {
  fs.writeFileSync("output/.draft.json", JSON.stringify({ post: { dpr: 0.5 } })); // WebGL buffer at half size
  args.push("--scale=0.5", "--props=output/.draft.json");
}
const run = spawnSync(
  "npx",
  ["remotion", "render", "src/index.ts", "Short", `output/${episode}.mp4`, "--codec=h264", "--crf=18", "--timeout=240000", ...args],
  { stdio: "inherit", env: { ...process.env, EPISODE: episode } },
);
process.exit(run.status ?? 1);
