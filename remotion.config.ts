import path from "path";
import { Config } from "@remotion/cli/config";

// the episode folder is chosen by the EPISODE env var (e.g. EPISODE=ep002_market)
const episode = process.env.EPISODE ?? "ep001_bridge";
Config.overrideWebpackConfig((c) => ({
  ...c,
  resolve: {
    ...c.resolve,
    alias: { ...(c.resolve?.alias ?? {}), "@story": path.resolve("src/stories", episode, "index.ts") },
  },
}));
Config.setVideoImageFormat("jpeg");
