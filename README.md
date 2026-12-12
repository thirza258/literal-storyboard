# Literal Storyboard

**An AI-powered living-world RPG where every decision changes the story.**

Literal Storyboard began as a dice-and-dialogue prototype for the AWS Game Builder Hackathon. It is now a persistent, browser-based fantasy RPG with seeded world generation, faction simulation, companion relationships, branching quests, turn-based combat, and a deterministic rules engine underneath an AI narrative layer.

The central product principle:

> **The AI creates possibilities; the game engine determines what actually happens.**

AI agents write scene prose, dialogue, lore, and quest proposals. They never roll checks, change inventory, move quest progress, or decide an ending. Every consequential effect is validated against the campaign registry and applied by the engine.

---

## Highlights

- **Campaign management** — create, continue, rename, duplicate, export, import, archive, and delete campaigns. Versioned local snapshots, manual save slots, rolling backups, checkpoints, interrupted-session recovery, and multi-tab conflict detection.
- **Procedural worlds** — seeded geography with regions, biomes, terrain, settlements, landmarks, a validated connected travel graph, factions, leaders, NPCs, shops, rumours, history, secrets, and initial quests. The same seed and settings reproduce the same base world.
- **Exploration** — a zoomable, pannable parchment-style map with fog of war, region filters, search, quest markers, danger indicators, faction overlays, personal notes, fast travel, multi-leg journeys, travel time, supplies, and random road encounters.
- **Character creation & progression** — ancestries, backgrounds, classes, personality traits, point-buy attributes, skills, abilities, equipment, XP, levels, attribute points, skill points, conditions, and camp/shop actions.
- **Deterministic checks** — `d20 + attribute modifier + skill rank + situational modifier` against a difficulty. Critical successes and failures. The campaign keeps an RNG counter, so reloading cannot reroll the same check.
- **NPC intelligence** — profiles, motivations, fears, beliefs, knowledge, secrets, schedules, activity states, persistent memories, and six independent relationship dimensions: trust, affection, respect, loyalty, fear, rivalry.
- **Companions & party** — recruitment through dialogue and events, active party plus reserve roster (max four active including the player), combat roles, loyalty, personal quests, memories, relationship commentary, and departure conditions.
- **Branching narrative** — hierarchical campaign → chapter → arc → quest → encounter → choice → effect → next state. Engine-generated options keep AI prose from inventing mechanics.
- **Quests** — main, side, companion, faction, investigation, collection, survival, and dynamic faction contracts; prerequisites, objectives, rewards, failure conditions, branches, hints, tracking, and a journal.
- **Faction simulation** — power, resources, territory, alliances, rivalries, war, leadership changes, and issued contracts resolve deterministically as days pass. Changes appear in the chronicle and on the map.
- **Economy, inventory & crafting** — weapons, armour, accessories, consumables, materials, books, artifacts, collectibles, gold, stock, buy/sell with charisma and reputation pricing, carrying capacity, equipment bonuses, and five crafting disciplines with workstation/skill/material requirements.
- **Combat** — turn-based encounters with initiative, attack/defend/dodge/abilities/items/environment/support/retreat, statuses, companion AI, enemy behaviour profiles, loot, XP, defeat recovery, and an encounter log.
- **Living codex & chronicle** — progressive lore discovery, characters, factions, regions, locations, creatures, artifacts, history, quests, and a filtered, searchable World Chronicle of decisions and consequences.
- **Multiple endings** — endings are evaluated from accumulated campaign state: final choices, faction standing, companion loyalty, and Classic Journey allegiances.
- **AI orchestration** — role-specific models for narrative, dialogue, outcome narration, free-text interpretation, world lore, quest proposals, summaries, and images; tiered context; schema validation; entity-reference checks; cached results; timeouts; retries; daily quotas; usage/cost estimates; diagnostics; and complete offline fallbacks.
- **Accessibility** — keyboard navigation, skip link, visible focus styles, screen-reader labels, text scaling, high-contrast mode, reduced motion, instant/slow typewriter speeds, optional text-to-speech, and non-colour-only status badges.
- **Responsive UI** — desktop sidebar layout, tablet adaptation, mobile scrollable tabs, touch-friendly controls, and a map that works without hover.

---

## Quick start

```bash
git clone https://github.com/thirza258/literal-storyboard.git
cd literal-storyboard
npm install
cp .env.example .env      # optional: add an OpenRouter key
npm run dev
```

Open <http://localhost:6061>.

The game works without an API key. Add a key from <https://openrouter.ai/keys> to enable live AI narration, dialogue interpretation, quest proposals, lore, summaries, portraits, and scene artwork.

---

## How to play

1. Open **New Campaign** (or **Adventure Creator** for a custom premise).
2. Choose a template or set the mode, theme, tone, world size, difficulty, AI preferences, and content boundaries.
3. Build a character: ancestry, background, class, history, personality, and a 12-point attribute allocation.
4. Choose a starting companion and create the world.
5. Use the **World** map to select a discovered location and travel. Journeys can span multiple roads; waypoints become discovered as you pass through them.
6. At your current location, choose an activity: talk, gather rumours, attend court, explore, forage, hunt, pray, research, train, trade, rest, or pursue the quest board.
7. Resolve choices through engine checks. Read the outcome, relationship changes, and applied effects.
8. Use the **Character**, **Party**, **Quests**, **Inventory**, **Journal**, and **Codex** tabs to manage the campaign.
9. Autosave runs after consequential actions. Use the floppy button for a quick manual slot, or **My Campaigns** for full save management.

### Game modes

| Mode | Description |
| --- | --- |
| **Story Campaign** | Three main chapters, branching decisions, factions, companions, and multiple endings. |
| **Open World Adventure** | A generated world without a forced main line. Explore, build relationships, and pursue personal objectives. |
| **Classic Journey** | The original dice route across the realm, rebuilt on the full engine: roll, move along the route, answer the encounter, and gather more allies than enemies before the final reckoning. |
| **Custom Adventure** | Define a premise, lore, restrictions, and starting point; the engine builds and validates a playable world around it. |

---

## Project structure

```text
src/
├── ai/
│   ├── config.ts          Model roles, budgets, timeouts, quotas, cost estimates
│   ├── gateway.ts         Structured generation, retries, caching, usage, diagnostics
│   ├── context.ts         Immediate/local/campaign/history/canonical context tiers
│   ├── prompts.ts         Role-specific system prompts
│   ├── schemas.ts         OpenRouter JSON schemas
│   ├── narrative.ts       Validated narration, outcomes, interpretation, quests, lore
│   ├── assets.ts          Scene/portrait generation and IndexedDB asset registry
│   ├── director.ts        Narrative Director — the single AI entry point
│   └── agents.ts          Logical Story/World/Quest/Character/Encounter/Asset roles
├── app/
│   ├── AppRouter.tsx
│   └── GameProvider.tsx   Boot, preferences, playtime, toasts
├── components/
│   ├── layout/            Hub shell
│   ├── map/               Fantasy map renderer + interactive map
│   └── ui/                Buttons, panels, modals, progress, toast
├── features/
│   ├── hub/               Game Hub
│   ├── campaigns/         Wizard, campaign manager, creator
│   ├── game/              Game shell, not-found
│   ├── world/             Map, location panel, shop, crafting, Classic dice
│   ├── narrative/         Story/dialogue screen, combat panel
│   ├── character/ party/ quests/ inventory/ journal/ codex/
│   └── settings/ achievements/ profile/
├── game/
│   ├── domain/types.ts    Every persisted contract
│   ├── data/              Skills, items, abilities, enemies, recipes, options, themes
│   ├── engine/            Checks, effects, quests, combat, economy, crafting, travel,
│   │                      factions, discovery, encounters, resolution, validation
│   ├── state/             Zustand store + versioned persistence
│   ├── campaignFactory.ts
│   ├── worldgen.ts
│   └── __tests__/         Deterministic engine tests
└── services/              IndexedDB asset store
```

The existing Amplify scaffold is left untouched. The new campaign loop is local-first and does not require a backend, account, or AWS service.

---

## Deterministic engine

Skill checks use:

```text
R = d20 + A + S + M
```

- `A` — relevant attribute modifier, `floor((value - 10) / 2)`
- `S` — skill rank (0–5), plus equipment bonuses
- `M` — situational modifiers such as wounds or inspiration
- `R` is compared against the encounter difficulty; a natural 20 always succeeds, a natural 1 always fails.

Combat uses deterministic initiative, attack rolls, damage variance, status modifiers, enemy behaviour rules, and loot checks. Effects are validated against the registry before application:

- items must exist;
- quests and objectives must exist;
- NPCs, factions, locations, secrets, and abilities must exist;
- numeric deltas and text lengths must be within bounds;
- unknown effect types are rejected.

Quest progress only moves through **engine events** (`talk_npc`, `reach_location`, `defeat_enemy`, `investigate_clue`, `collect_item`, etc.). AI prose cannot increment an objective directly.

---

## AI configuration

All model calls use OpenRouter. Defaults live in [`src/ai/config.ts`](src/ai/config.ts); each text role has its own temperature, token budget, timeout, and fallback. Override with environment variables:

| Variable | Role |
| --- | --- |
| `VITE_MODEL_NARRATIVE` | Scene prose, titles, choice flavour |
| `VITE_MODEL_DIALOGUE` | Reserved dialogue role |
| `VITE_MODEL_OUTCOME` | Narrating engine-resolved outcomes |
| `VITE_MODEL_INTERPRET` | Mapping free-text intent onto registered options |
| `VITE_MODEL_WORLD` | Local legends and lore entries |
| `VITE_MODEL_QUEST` | Side-quest proposals |
| `VITE_MODEL_SUMMARY` | Compact campaign summaries |
| `VITE_IMAGE_MODEL` | Scene backgrounds and portraits |
| `VITE_AI_DAILY_LIMIT` | Daily text request cap (default 400) |
| `VITE_AI_DAILY_IMAGES` | Daily image cap (default 40) |

Text models must advertise `structured_outputs` in OpenRouter's model list. Image aspect ratios and resolutions are per-model enums.

The **Narrative Director** assembles context in tiers:

1. Immediate — current scene, location, and NPC.
2. Local — nearby discovered locations and people.
3. Campaign — summary, chapter, party, active quests, material inventory.
4. Historical — recent chronicle plus memories retrieved by relevance, recency, and importance.
5. Canonical — world name, theme, player-authored lore, restrictions, and entity registry.

It does not send the entire campaign transcript. Failures return `null` and the store keeps the engine's curated content, preserves the player's action, and lets the player continue. Recently failed requests appear in **Settings → AI usage & model routing**.

### Cost and privacy notes

- `VITE_*` values are inlined into the browser bundle. Use a spend-limited key for self-hosting.
- AI is optional and can be disabled globally or per campaign.
- Image generation is metered separately and cached in IndexedDB.
- Usage estimates are based on public list prices and token estimates, not provider billing.
- See the in-app Privacy Policy for exactly what context is sent to OpenRouter and how to disable it.

---

## Persistence

- Primary campaign snapshots are stored under `ls.campaign.<id>.v1` in `localStorage`.
- The library index is `ls.campaign.index.v1`.
- Settings are `ls.settings.v1`.
- Save slots/backups live in `ls.slots.<id>.v1.content`.
- Generated artwork lives in IndexedDB (`literal-storyboard-assets`).
- Schema versioning migrates older snapshots and rejects newer unsupported ones.
- Damaged primary saves fall back to the newest automatic backup, then manual slots.
- A different tab writing the same campaign pauses autosave and offers **Load newer** or **Keep mine**.
- Export a campaign from **My Campaigns** to move it between browsers or devices.

There is no cloud sync and no account. Deleting a campaign removes its local data. Clearing browser data removes everything.

---

## Accessibility

- Global skip link and semantic landmarks.
- All interactive controls are keyboard reachable with visible focus rings.
- ARIA labels on map markers, progress bars, combat controls, icons, tabs, and dialogs.
- Escape closes modals; focus returns to the previously focused element.
- Text size (compact/default/large), high contrast, reduced motion, and typewriter speed controls.
- Optional text-to-speech for story scenes where the browser supports speech synthesis.
- Statuses use text/icons, not colour alone.
- No gameplay depends on hover.

---

## Testing

```bash
npm run test        # deterministic engine/world/persistence/AI-validation tests (Vitest)
npm run test:watch
npm run test:e2e    # browser smoke test (Playwright)
npm run lint
npm run build
```

The Vitest suite covers world validity and reproducibility, seeded checks, XP thresholds, multi-leg travel, quest acceptance/completion, effects validation, inventory, shop atomicity, battle resolution, Classic Journey endings, AI narration/quest-proposal validation, save/load/slots/conflicts, backup recovery, and world simulation.

Playwright requires a browser:

```bash
npx playwright install chromium
# on minimal Linux, also install the browser's system dependencies
npx playwright install-deps chromium
```

The E2E test disables AI through local settings, so it makes no OpenRouter requests.

---

## Deployment

```bash
./deploy.sh build           # typecheck, lint, production build into dist/
./deploy.sh docker          # build the nginx container
./deploy.sh docker --push   # push to $IMAGE_REGISTRY
./deploy.sh amplify         # legacy Amplify backend path, unchanged
./deploy.sh help
```

The production app is a static Vite build. Serve `dist/` from any static host. SPA routes require a fallback to `index.html`.

---

## Technology

- React 19 + TypeScript
- Vite 8
- Tailwind CSS 4
- Zustand store
- React Router 7
- OpenRouter (`/chat/completions` and `/images`)
- Custom seeded SVG cartography
- Vitest + Playwright
- localStorage + IndexedDB

---

## Known limitations / next steps

- Campaigns are local to one browser; cloud sync and multi-device accounts are not implemented.
- The Adventure Creator is a controlled template editor, not a full location-by-location campaign editor.
- The Classic Journey shares the new engine but keeps its original dice-route identity; it does not yet have a dedicated art treatment.
- AI image reuse relies on prompt hashes and stored metadata, not image-to-image reference conditioning.
- Faction contracts and simulation are deterministic but intentionally lightweight compared with a full grand-strategy simulation.
- Combat is turn-based and optional; it does not attempt real-time or tactical grid movement.

---

## License

MIT. See [LICENSE](./LICENSE).

Special thanks to OpenRouter, Google's Gemini model family, the original AWS Game Builder Hackathon community, and the open-source React, Vite, Tailwind, Zustand, Vitest, and Playwright ecosystems.