# The Chronicle: Game Portfolio Design

> Status: **Approved concept** (2026-12-12). Phases 1–4 and 6 are built; sound (phase 5) waits on the user's picks (see §11).
> This is the single reference point for the game version of the portfolio.
> `/classic` stays as it is and is the "read as a page" fallback.

---

## 1. Concept

The portfolio is a small **top-down RPG**. You play the hero, walk between towns,
talk to people, play mini-games and fight bosses. Each town is one chapter of
the career.

There is **one world shown in two realms**, and the site theme switches between them:

- **☀ The Gilded Realm (light theme)**: holy, magical, medieval fantasy, like an illuminated manuscript.
- **🩸 The Ashen Realm (dark theme)**: the same world after the fall. Dark fantasy, iron, ash, eclipse and **full gore**.

Everything shown in the game comes from the existing **CMS data** (bio, experiences,
projects, education, settings). The game is a new way of presenting that data,
not a second source of truth.

### Rules that hold throughout
- Information is **never locked behind gameplay**. Mini-games only add relics and achievements.
- Every number shown is a **real CMS metric**. No invented stats.
- All visuals, symbols, names and wording are **original**. Dark-fantasy games and
  manga are mood references only: no logos, symbols, characters, silhouettes or catchphrases taken from them.

---

## 2. Art direction

### Style
- **16-bit pixel art** in a **top-down ¾ view**.
- Characters are **24×32**, tiles **16×16** (decided after the style test).
- Sprites are authored in code as pixel grids, so every asset stays consistent.
- **Palette swapping**: each sprite is drawn once and rendered in both the Gilded and the Ashen palette.
  Ashen adds overlays on top (blood, wounds, corpses, fire).

### Gilded palette (light): no green, with a purple touch
| Role | Colour |
|---|---|
| Parchment / base | `#f4ecd8` |
| Gold leaf | `#b8892b` |
| Deep lapis | `#2b3a8b` |
| Violet (magic, spell circles) | `#6d28d9` |
| Amethyst glow | `#a78bfa` |
| Rose accent (ties to the current pink) | `#be185d` |

**No green anywhere.** Trees and foliage are white, gold and violet.

**No six-pointed stars anywhere, in either realm.** Every star, rune or seal is five-pointed (★, or a pentagram). Four-pointed sparkles are fine.

### Ashen palette (dark)
| Role | Colour |
|---|---|
| Ash / base | `#0d0b0a` |
| Iron | `#2a2522` |
| Bone (text, highlights) | `#e8dcc4` |
| Blood | `#8b1a1a` |
| Ember | `#c2410c` |

### Gore level (Ashen): **maximum gore**
The user asked for much more after the first test. Ashen scenes include:
- Heads on pikes, still dripping.
- Beheaded corpses with an arterial spurt that pulses with a heartbeat.
- Severed limbs, disembowelled NPCs with spilled entrails, slit throats, and arrows through bodies.
- Drag trails, splatter on the walls with drips that keep running, red rain, and bloody handprints on props.
- Dismemberment on enemy and boss deaths, blood running down the HUD frame, and executions in mini-games.

### UI typography
- Dialogue, journal and HUD are **React text**, not pixel text, so they stay crisp, readable and accessible.
- Headings use Cinzel (Gilded) or a blackletter such as Pirata One (Ashen, sparingly).
- **Dialogue, HUD and body text use the pixel font**: Pixelify Sans for body, Silkscreen for labels (decided: option A).

---

## 3. The hero

- **You**, with the class **Spellblade Engineer**: long, wavy, messy dark hair, a full beard and medium skin.
- The **hood can be up or down** (a player option).
- **Gilded look**: violet cloak and gold trim. **Ashen look**: blood-stained, with a gash on the cheek and a blood-soaked beard.
- The **HUD** is always visible:
  - **XP bar**: journey progress.
  - **Level**: years of experience. You level up on reaching each new role's town.
  - **Stats**: from the bio stats in the CMS (5+ years, 3,438 users, 20+ mentored, 200+ students).
  - **Relic inventory**: projects you have found.

---

## 4. The world

There is an **overworld map** with roads, hidden spots and fast-travel shrines. Each town
is a small map with NPCs, enterable buildings, an optional mini-game and a relic.

| Chapter | Town | CMS source | Gilded | Ashen | Mini-game |
|---|---|---|---|---|---|
| I | Starlit Tower | Education | Starlit library tower | Burned library, scattered pages | none (start zone) |
| II | Artisan's Hollow | 3S internship | Artisan's workshop | Forge with chained anvils | none |
| III | Guild Town | WeReact | Merchant guild town; BeeFood is the tavern | Plague market, rotting stalls | Tavern Rush |
| IV | The Academy | GoMyCode | Training grounds, recruits | War camp, sparring in mud and blood | Sage's Riddles |
| V | The Arena | Defendr | Tournament colosseum, banners | Blood colosseum, corpses in the sand | Bracket Brawl |
| VI | The Citadel | CIMF (current) | Royal treasury, scrying crystal that reads scrolls | Iron vault, all-seeing eye, chains | The Scrying Eye |
| End | The Camp | Contact | Campfire under the stars | Bonfire among the dead | none |

Entering a town shows a **title card**, e.g. *"Chapter V · The Arena"*.

---

## 5. NPCs (people to talk to)

You talk to someone by walking up and pressing **E / Space**. Dialogue boxes type out their text.

| NPC | Where | Gives |
|---|---|---|
| **The Herald** | Spawn | The recruiter path: a 3-line summary, plus the **Scroll of Deeds** (CV PDF download) |
| **Chapter NPCs** (Librarian, Craftmaster, Guildmaster, Drill Sergeant, Arena Herald, Treasurer-Seer) | Each town | The role's story, written from experience data (position, dates, deeds = achievements) |
| **Townsfolk** (bard, clerk, students, fighters) | Towns | Small facts and metrics, e.g. the bard sings the Defendr numbers |
| **The Blacksmith** | Guild Town (or each town) | Skills shown as a forge: core stack = weapons, working knowledge = tools (`bio.cvSkills`) |
| **The Relic Merchant** | Travels between towns | Projects as items with descriptions, tech and links. Free to browse. |
| **The Cartographer** | Shrines | Fast travel to any town (accessible navigation) |
| **The Raven** | Camp | Contact (mailto, same as `/classic`) |

**In the Ashen Realm** the same NPCs are fallen: wounded or hollowed, with darker lines,
and some are dead and speak through notes beside their corpses.

**Journal (J)**: everything heard or found is logged as plain text, so all the content is
always readable without replaying anything.

---

## 6. Mini-games and bosses

Each lasts 30–60s and is optional. They are themed on the real work.

| Game | Town | Mechanic | Based on |
|---|---|---|---|
| **Bracket Brawl** | Arena | Short arena fighter over 3 rounds; the bracket on the wall updates live | Defendr tournaments and live brackets |
| **The Scrying Eye** | Citadel | Checks fly in; spot the forged ones (seal or amount mismatch) before the timer runs out | CIMF computer-vision check pipeline (~1,000 scanners, ~13s per check) |
| **Tavern Rush** | Guild Town | Serve what the "oracle" recommends; memory and speed | BeeFood AI recommendations |
| **Sage's Riddles** | Academy | Code-themed riddles; answer them to graduate recruits | GoMyCode teaching (200+ students) |

**Bosses** are real problems that were solved, and the boss's HP is the metric:
- **The Deploy Beast** (Defendr): a timing game hitting the pipeline stages; the deploy timer drops from **~30 min to ~4 min**.
- **The Sluggard Wraith** (WeReact / Upkrus): dodge-and-shoot; the HP is page-load time, draining from **~6s to ~1s**.
- **The Paper Hydra** (CIMF, optional): ~1,000 heads (scanners).

**Losing in the Ashen Realm** shows an original death screen, e.g. *"Thy chronicle is ended."*

---

## 7. Controls and accessibility

| Input | Action |
|---|---|
| WASD / Arrows | Move |
| E / Space | Talk / interact |
| J | Journal |
| M | Map |
| Esc | Menu |
| Mobile | On-screen joystick and action button |

The **Esc menu** offers:
- **Auto-travel**: the hero walks the whole route as a cutscene, for people who don't want to play.
- **Read the chronicle as a page**: links to `/classic`.
- **Realm switch**: same as the shrine.

Accessibility:
- `prefers-reduced-motion` disables screen shake, flashing and particle storms.
- All story text is in the DOM (dialogue, journal), not baked into canvas.

---

## 8. Realm switching

- **Light (Gilded) is the default.**
- You switch by **praying at a shrine** or through the Esc menu.
- Before the Ashen Realm loads, an in-world warning appears:
  *"The eclipse comes. What follows is not for the faint."*
- The transition: an eclipse rises, the palette swaps, and the gore overlays fade in.
- **Content warning (2026-12-13)**: the Ashen Realm never opens by default.
  - The game always starts in Gilded and never follows the site's dark theme.
  - Every way in shows the same warning, `EclipseWarning` in `components/chronicle/ui.tsx`: the shrine, the menu, and a
    returning visitor whose save was left in Ashen (they wake in the light and are asked first).
  - The warning lists exactly what's shown (gore, mutilated bodies, executions, flashes and shake), says the content is for
    adults, and points out that nothing is missed by staying in the light.
  - Entering needs an explicit "I am 18 or older…" tick. Focus starts on "Stay in the light", so Enter and Esc both keep you safe.
  - Consent lasts **for the browser session only** (`lib/chronicle/consent.ts`, in sessionStorage), so every new visit asks again.
  - The concept pages (`/fantasy/style-test`, `/fairy`, `/games`) hide every Ashen preview behind the same warning
    (`components/chronicle/ashen-gate.tsx`).

---

## 9. Sound (planned, later phase)

Ambient sound per region, footsteps, dialogue blips, boss music, and kill and death sounds.
It will be **muted by default** with a toggle in the HUD. Leave hooks in the engine now so it slots in later.

---

## 10. Tech plan

- **Route**: replaces the current `/fantasy` stub (`app/fantasy/*`, `components/fantasy/*`).
  `app/page.tsx` already has a note to switch the redirect once the game is ready.
- **Engine**: a canvas 2D engine (Kaplay, or a small custom loop), loaded client-side only.
- **UI layer**: React draws the HUD, dialogue, journal, menus and warnings on top of the canvas.
- **Data**: the existing `lib/cms-loader.ts` loaders on the server, passed to the client as props.
- **CMS additions** (editable in admin):
  - A new **"World" tab** for per-experience town name, NPC name and NPC lines,
    with Gilded and Ashen variants of each line.
  - Story labels go in `settings.copy`.
  - When no custom lines exist, NPC lines fall back to templates filled from the experience data.
- **Assets**: pixel sprites generated from code-authored grids, plus palette tables per realm.

---

## 11. Build phases

1. **Style test**: hero sprite, one NPC and one Arena tile set in both palettes. Confirms grid size and fonts.
   *Done, second pass*: `/fantasy/style-test`. The code is in `lib/chronicle/` (palette, sprites, draw)
   and `components/chronicle/style-test.tsx`.
2. **Vertical slice**: The Arena only, with movement, collision, 3 NPCs, dialogue, the journal, Bracket Brawl, both realms with gore, and the Herald with the CV scroll.
   *Done (playable at `/fantasy`)*:
   - Map, collision, camera and rendering: `lib/chronicle/game/` (world, physics, render).
   - NPC lines from the CMS: `lib/chronicle/game/dialogue.ts`.
   - UI and the brawl: `components/chronicle/` (game, ui, brawl).
   - Progress is saved in localStorage (`chronicle-save-v1`).
   - Sound hooks: `lib/chronicle/game/sfx.ts`, silent for now.
   - The Scroll of Deeds links to `/classic` until a public CV PDF exists.
3. **Overworld and the remaining towns**, plus the CMS "World" tab.
   *Done (2026-12-13)*:
   - Maps are data: `lib/chronicle/game/world.ts` (model, tile legend, builders) and `lib/chronicle/game/maps/`
     (overworld, arena, towns). The overworld is a ring road with a river; every town has a gatehouse, a signpost and a door.
   - Walking through a door or gate travels with a fade; **M** (or the Cartographer) fast-travels anywhere.
   - Art: tiles in `tiles.ts`, props in `props.ts` (buildings, trees, forge, stalls, crystal/eye, campfire, raven…),
     the NPC cast in `lib/chronicle/npcs.ts` (built from shared heads, bodies and gear, recoloured per realm).
   - Some NPCs lie dead in the Ashen Realm and speak through a note (Librarian, Craftmaster, tavern keeper, clerk).
   - **Level** = years into the career when that town's role started (+1); the HUD shows the highest town reached.
   - Relics are matched to towns by company keyword; projects with no town (e.g. Guide Alize) are only at the Relic Merchant.
   - The Herald moved to the overworld plaza (spawn); the Arena gate is open.
   - **World tab** (admin): per town, the experience it tells, town names and chapter-NPC names per realm, and
     optional custom lines per realm. Stored at KV `cms:world`, served by `/api/cms/world`. Keyed by town, since the maps are fixed.
   - Saves keep working: the same `chronicle-save-v1` key, with `map`, `spawn` and `visited` added.
   - Not done yet: buildings can't be entered (they are facades with doors into the town maps), and the old
     `/fantasy/bridge|codex|forge` pages and `components/fantasy/*` are still in the repo.
4. **Other mini-games and bosses**: Scrying Eye, Tavern Rush, Sage's Riddles, Deploy Beast, Sluggard Wraith.
   *Done (2026-12-13)*:
   - Each one is an overlay in `components/chronicle/minigames/`, sharing a kit (`kit.tsx`: frame, loop, keys, hearts,
     result screens, particles with blood that lands and stays). The registry is `index.tsx`, and the names, trophies and intros are in
     `lib/chronicle/game/minigames.ts`.
   - **Real numbers only**: `lib/chronicle/game/feats.ts` reads them out of the CMS text (deploy ~30 → ~4 min,
     page load ~6s → ~1s, ~1,000 scanners / ~2,000 checks a minute / ~13 s, 200+ students, 85%+ recommendation accuracy).
     If a metric is missing, the game shows no number at all; nothing is invented.
   - Where to find them:

     | Challenge | Place | What you do |
     |---|---|---|
     | Scrying Eye | Citadel, at the crystal | Reject forged checks (wrong seal, or digits that don't match the words) for 45s |
     | Tavern Rush | Guild Town, the tavern | 8 guests: remember the oracle's order and serve it |
     | Sage's Riddles | Academy, the Sage | 5 code riddles, 20s each |
     | Deploy Beast (boss) | Arena, a new beast gate | Its life is the deploy time; strike each lit pipeline stage in order |
     | Sluggard Wraith (boss) | Guild Town, the well | Dodge and shoot; its life is the page-load time |

   - Winning gives a **trophy** item, a `deed-<id>` journal entry with the real achievement, and a `won-<id>` flag. All of that
     information is also available outside the games, so nothing is locked behind gameplay.
   - Each game has 3 hearts, retries, and Esc to leave. There is full gore in Ashen (executions, dismemberment, gore rain) and none in Gilded.
     Reduced motion turns off screen shake and thins out the particles.
   - The Deploy Beast is tuned so a perfect player never takes an unavoidable hit (its swing timer is always longer than one cursor sweep).
   - Preview page: `/fantasy/style-test/games` launches any of them directly, in either realm.
   - Not done: the optional **Paper Hydra**.
5. **Sound.**
   *In progress (2026-12-13)*: the sound lab at `/fantasy/style-test/sounds` lets the user pick a version of every sound.
   - All audio is synthesized with Web Audio (`lib/chronicle/audio/synth.ts`), so there are no audio files.
   - 17 sounds with 3–4 versions each, plus 3 music loops per realm (`lib/chronicle/audio/catalog.ts`).
   - In Ashen, sounds are lower, minor and gritty (with a level trim so they aren't louder). Safa's sounds stay bright in both realms.
   - Next: once the user has picked, wire the picks into `lib/chronicle/game/sfx.ts`, add a mute toggle (sound off by default), and add the calls the mini-games still lack.
6. **Polish**: auto-travel, achievements, mobile controls, performance, then make it the home page. **Done (2026-12-14):**
   - *Auto-travel* (Menu · first item after Resume): the hero walks to each chapter keeper in road order and they tell their story; Esc or Stop ends it. Mid-tour, conversations drop fight/trial/travel/eclipse choices, so the tour never ends in a brawl.
   - *Achievements* (`lib/chronicle/game/achievements.ts`, Menu · Achievements): 14 badges from the save (towns, journal, relics, brawl, every trial and boss, both realms, the tour). Toasts announce new ones only. They are badges; nothing is locked behind them.
   - *Mobile*: thumb joystick (8 directions) plus M, J and a big E; the HUD's M/J buttons hide on touch screens.
   - *Performance*: the five trials and the Brawl are lazy-loaded with `next/dynamic`, and the world stops drawing while a full-screen trial covers it.
   - *Home*: `/` redirects to `/fantasy` (now indexable). The HUD has a "Classic site" link, and the classic nav has "▶ Play it" (noting that the dark realm is opt-in).

---

### Frozen asset: Safa, the Guardian Light (fairy companion)
Built 2026-12-13 and **frozen for later use: do not delete**. She is based on the user's partner, Safa.
- The concept page is `/fantasy/style-test/fairy`. There are five versions: Papillon, Rose Ember, Luna, Starlit and Little Light.
- Code: `lib/chronicle/fairy-art.ts` (her likeness: the bust portrait and the 16×20 sprite), `lib/chronicle/fairy.ts`
  (versions, wings, glow, `FairyFollower`, lines) and `components/chronicle/fairy-concepts.tsx`.
- She must always be bright and untouched in both realms. Freckles appear only on Starlit and Little Light.
  Her hair colours are honey, bright red, burgundy and dark. The user still has to choose a version before she goes into the game.
- **New trial (2026-12-14), at `/fantasy/style-test/fairy-2`.** Safa felt none of the first versions looked like her.
  - An attempt with smooth SVG illustrations was rejected: it wasn't pixel art and it lost the fairy's magic. Its unused code is still in `components/chronicle/safa-trial/`.
  - The current trial keeps the first trial's whole presentation (wings, glow, light trail, road scene, dialogue) and swaps only her 40×44 portrait. That portrait is placed by hand, pixel by pixel (`lib/chronicle/fairy-pixel.ts`, `FAIRY_VERSIONS_HAND`): curtain bangs, a layered shaggy bob, wide-set heavy-lidded eyes, full lips, crescent eyes when she grins, and the gem on her tooth.
  - Feedback: the only thing the first trial got right was **Rose Ember's hair**. Only Rose Ember wears it here (`buildRoseHairBust`); the other four keep the hand-drawn hair.
  - The nose chain is removed from this trial: its blue sparkle read as an ugly spot.
  - Little Light has no freckles and no glasses: just her face, the scarf and a lipped smile.
  - The first trial page is unchanged.

## 12. Ideas parked for later

- **The Oracle**: an NPC you can type questions to, answered by AI and grounded in the CMS.
  It needs a hosted AI API, which has a running cost.
- **Companions as skills**: tech-stack party members (TypeScript knight, Python serpent-sage,
  Docker golem…) gathered around the campfire at the end. Undecided.
- **New Game+**: unlock achievements for completing both realms.

---

## 13. Open items

- [x] Grid size: 24×32 characters, 16×16 tiles
- [x] Font: pixel (option A)
- [x] The hero's look: resembles the user (long wavy dark hair, full beard, medium skin), with a hood toggle
- [ ] Keep or cut companions-as-skills
