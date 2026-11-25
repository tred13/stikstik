// node scripts/check.mjs [episode ...]  - type-checks each episode against the engine
import { spawnSync } from "child_process";
import fs from "fs";

const all = fs.readdirSync("src/stories").filter((d) => !d.startsWith("_"));
const eps = process.argv.length > 2 ? process.argv.slice(2) : all;
let bad = 0;
for (const ep of eps) {
  const cfg = `tsconfig.check.${ep}.json`;
  fs.writeFileSync(cfg, JSON.stringify({ extends: "./tsconfig.json", compilerOptions: { paths: { "@story": [`src/stories/${ep}/index.ts`] } } }));
  const r = spawnSync("npx", ["tsc", "--noEmit", "-p", cfg], { stdio: "inherit" });
  fs.unlinkSync(cfg);
  console.log(`${r.status === 0 ? "OK  " : "FAIL"} ${ep}`);
  if (r.status !== 0) bad++;
}
process.exit(bad ? 1 : 0);
