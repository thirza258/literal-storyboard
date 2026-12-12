/** JSON schemas sent to OpenRouter's structured-output endpoint. */

export const NARRATION_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    paragraphs: { type: "array", items: { type: "string" } },
    npcDialogue: { type: "string" },
    scenePrompt: { type: "string" },
    choiceFlavor: {
      type: "array",
      items: {
        type: "object",
        properties: {
          optionId: { type: "string" },
          label: { type: "string" },
        },
        required: ["optionId", "label"],
        additionalProperties: false,
      },
    },
    continuityNotes: { type: "array", items: { type: "string" } },
  },
  required: ["title", "paragraphs", "npcDialogue", "scenePrompt", "choiceFlavor", "continuityNotes"],
  additionalProperties: false,
} as const;

export const OUTCOME_SCHEMA = {
  type: "object",
  properties: {
    text: { type: "string" },
  },
  required: ["text"],
  additionalProperties: false,
} as const;

export const INTERPRET_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    suggestedOptionId: { type: "string" },
  },
  required: ["reply", "suggestedOptionId"],
  additionalProperties: false,
} as const;

export const QUEST_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    description: { type: "string" },
    category: { type: "string" },
    giverNpcId: { type: "string" },
    locationId: { type: "string" },
    objectiveTypes: { type: "array", items: { type: "string" } },
    moralTone: { type: "string" },
  },
  required: ["title", "description", "category", "giverNpcId", "locationId", "objectiveTypes", "moralTone"],
  additionalProperties: false,
} as const;

export const LORE_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    body: { type: "string" },
  },
  required: ["title", "summary", "body"],
  additionalProperties: false,
} as const;

export const SUMMARY_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string" },
  },
  required: ["summary"],
  additionalProperties: false,
} as const;