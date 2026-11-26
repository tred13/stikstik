import type { StoryModule } from "../../engine/contract";
import * as story from "./story";
import * as choreo from "./choreo";
export * from "./story";
export * from "./choreo";
export const _contract: StoryModule = { ...story, ...choreo }; // compile-time check: a missing export is an error here
