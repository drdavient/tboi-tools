# Secret Room Finder Design

## Goal

Build a standalone, browser-based Secret Room Finder for The Binding of Isaac in the `Secret Room FInder` folder. The app should help a player record the known floor map, mark impossible locations, record Red Key evidence, and rank likely Secret Room, Super Secret Room, and Ultra Secret Room locations.

The hosted app at https://tboisecretroomfinder.com/ is a useful product reference, but this project does not depend on its code.

## Rule Source

The rule model is based on wiki.gg's Secret Room page:

https://bindingofisaacrebirth.wiki.gg/wiki/Secret_Room

The app should avoid presenting uncertain Red Key observations as definite causes. If a red room does not appear, the app records that as observed negative evidence only.

## Core Map Model

The map is a 13 by 13 grid. Every tile starts as `unknown`.

Each tile has exactly one state:

- `unknown`: unrecorded tile.
- `not-red`: Red Key did not show a red room for this target tile.
- `blocked`: the user knows this tile cannot contain a room or secret candidate.
- `red`: a known red room.
- `normal`: a known normal room.
- `start`: the starting room.
- `boss`: a boss room.
- `shop`: a shop.
- `treasure`: a treasure room.
- `curse`: a curse room.
- `sacrifice`: a sacrifice room.
- `challenge`: a challenge room.
- `secret`: a known Secret Room.
- `super-secret`: a known Super Secret Room.
- `special`: a non-normal room such as a Library, Planetarium, Dice Room, or other room type that does not need a dedicated type yet.

`red` is a room type, not a separate overlay. `not-red` is an observation about the target tile. All observations are target-cell based, not wall-edge based.

## Regular Secret Room Analysis

Candidate tiles:

- `unknown`
- `not-red`

Non-candidates:

- `blocked`
- `red`
- any known non-red room type

Rules:

- A candidate cannot be adjacent to `boss`, `secret`, or `super-secret`.
- Adjacent `red` rooms have no special effect on regular Secret Room scoring.
- Score by adjacent known non-red rooms, excluding `boss`, `secret`, and `super-secret` because those invalidate the candidate.
- 3 or 4 adjacent rooms are the strongest candidates.
- 2 adjacent rooms are rare candidates.
- 1 adjacent room is a fallback candidate and should be labeled as such, especially when no stronger candidates exist.

The app should explain why each result is ranked or invalidated.

## Super Secret Room Analysis

Candidate tiles:

- `unknown`
- `not-red`

Non-candidates:

- `blocked`
- `red`
- any known non-red room type

Rules:

- A candidate must have exactly one adjacent known room.
- A candidate cannot be adjacent to `boss`.
- A candidate cannot be adjacent to known `secret`.
- If `start` is recorded, rank candidates by rooms walked from Start through known map rooms.
- If `shop` is recorded and reachable, label whether candidates are at least as far from Start as Shop.
- Model large rooms as multiple marked grid cells; each marked cell is one distance step.
- Do not make unsupported assumptions about the generic `special` room type. If a future verified rule says a specific room type affects Super Secret placement, add it explicitly.
- Rank valid dead ends first.
- If `start`, `boss`, or other room types can help with practical search priority, present that only as a heuristic, not as a hard rule unless verified.
- Loops, incomplete maps, and untracked per-side blockage can tamper with exact distance logic, so explain distance as evidence rather than certainty.

The app should distinguish hard invalidation from search-priority hints.

## Ultra Secret Room Analysis

Candidate tiles:

- `unknown`

Non-candidates:

- `not-red`, because observed Red Key evidence says no red room appeared for that target tile.
- `blocked`
- `red`
- any known non-red room type

Rules and heuristics:

- The Ultra Secret target cannot be directly adjacent to any known non-red room.
- Known `red` rooms are positive path evidence only when the red path connects to at least one allowed known non-red room.
- Unknown path tiles become possible red-path evidence only when they connect to at least one allowed known non-red room.
- `not-red` tiles are negative evidence, but the app should not claim why no red room appeared.
- `blocked` tiles prune possible Ultra Secret candidates and red paths.
- Red paths connected to `boss`, `secret`, `super-secret`, or `curse` are invalid for Ultra Secret placement.
- If a candidate has a known adjacent red room that is invalid, reject that candidate.
- Border and 13 by 13 grid limits must be handled explicitly; out-of-bounds sides that would open to I AM ERROR remain allowed.
- Results should separate stronger evidence from weaker, unknown-path possibilities.

The Ultra Secret analyzer may evolve as we learn more about Red Key edge cases. The first version should make uncertainty visible instead of hiding it.

## UI Design

The app opens directly to the tool. It should not have a marketing landing page.

Primary layout:

- Room/state palette.
- 13 by 13 grid.
- Analysis controls for Secret, Super Secret, and Ultra Secret.
- Results panel with ranked candidate list and explanations.
- Compact rules/help panel.

Interactions:

- Click a palette item, then click or drag cells to paint.
- Right-click or eraser mode clears a tile back to `unknown`.
- Clear analysis leaves the map intact.
- Clear map resets all tiles to `unknown`.

Visual requirements:

- `blocked` must be visually distinct from rooms and candidates.
- `not-red` must be visible but subdued, because it is evidence rather than a room.
- `red` must look like a real room type.
- Analysis overlays must not obscure the underlying known state.
- Candidate scores should be visible on desktop and mobile.

## Architecture

Use a small static app with no framework dependency unless implementation discovers a strong reason otherwise.

Planned modules:

- `src/model.js`: tile constants, grid creation, bounds, neighbor helpers, serialization helpers.
- `src/analyzers/secret.js`: regular Secret Room candidate logic.
- `src/analyzers/super-secret.js`: Super Secret Room candidate logic.
- `src/analyzers/ultra-secret.js`: Ultra Secret candidate and Red Key evidence logic.
- `src/ui.js`: DOM rendering, palette selection, painting, result display.
- `src/main.js`: app bootstrap.
- `tests/*.test.js`: unit tests for model helpers and analyzers.

Keep rule logic independent from the DOM so it can be tested directly.

## Testing Strategy

Use focused unit tests for:

- Grid creation and tile state changes.
- `blocked` excluding all candidate types.
- `not-red` remaining eligible for Secret and Super Secret candidates.
- `not-red` excluding Ultra Secret candidates.
- `red` excluding Secret and Super Secret candidates.
- Regular Secret Room invalidation next to boss, known secret, and known super secret rooms.
- Regular Secret Room ranking for 4, 3, 2, and 1 adjacent rooms.
- Super Secret exact-one-adjacent-room behavior, known Secret Room adjacency invalidation, boss adjacency invalidation, and Start-distance ranking.
- Ultra Secret handling of target adjacency, known red rooms, possible red paths, invalid Boss/Secret/Super Secret/Curse red-path connections, not-red cells, blocked cells, and borders.

Manual browser verification should cover painting, dragging, clearing, mobile layout, and each analysis mode.

## Out Of Scope For V1

- Per-wall or per-side blockage.
- Multi-tile rooms.
- Automatic screenshot/image import from the game.
- Save/load layouts beyond the included copy-paste JSON export/import.
- Claiming exact causes for missing Red Key markers.
