/**
 * Logical agent roles. These share one orchestration service and one validated
 * gateway; they are not separate deployed services.
 */
import { narrativeDirector } from "./director";
import { npcPortrait, playerPortrait, sceneImage } from "./assets";

export const storyAgent = {
  role: "Story Agent",
  narrate: narrativeDirector.narrateScene,
  narrateOutcome: narrativeDirector.narrateOutcome,
};

export const worldAgent = {
  role: "World Agent",
  generateLore: narrativeDirector.generateLore,
};

export const questAgent = {
  role: "Quest Agent",
  propose: narrativeDirector.proposeQuest,
};

export const characterAgent = {
  role: "Character Agent",
  interpret: narrativeDirector.interpret,
  portrait: npcPortrait,
};

export const encounterAgent = {
  role: "Encounter Agent",
  narrate: narrativeDirector.narrateScene,
};

export const assetAgent = {
  role: "Asset Agent",
  sceneImage,
  npcPortrait,
  playerPortrait,
};

export const narrativeRoles = [
  narrativeDirector,
  storyAgent,
  worldAgent,
  questAgent,
  characterAgent,
  encounterAgent,
  assetAgent,
];