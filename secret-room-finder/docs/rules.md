# Secret Room Finder Rules

This file lists the exact rules this app currently follows. It is intentionally conservative: when the game has unclear Red Key behavior, the app records the observation instead of guessing the cause.

Source reference: https://bindingofisaacrebirth.wiki.gg/wiki/Secret_Room

## Tile Meanings

- `unknown`: unrecorded target tile.
- `not-red`: Red Key did not show a red room for this target tile.
- `blocked`: known impossible room/no-spawn tile.
- `red`: known red room.
- Known non-red rooms: `normal`, `start`, `boss`, `shop`, `treasure`, `curse`, `sacrifice`, `challenge`, `secret`, `super-secret`, `special`.

## Secret Room

Candidate tile states:

- `unknown`
- `not-red`

Hard exclusions:

- The tile is `blocked`.
- The tile is `red`.
- The tile is any known non-red room.
- The tile is adjacent to `boss`.
- The tile is adjacent to known `secret`.
- The tile is adjacent to known `super-secret`.

Scoring:

- Count adjacent known non-red rooms after hard exclusions.
- Adjacent `red` rooms do not add score.
- Score 3 or 4: `best`.
- Score 2: `rare`.
- Score 1: `fallback`.
- Score 0: not shown.

## Super Secret Room

Candidate tile states:

- `unknown`
- `not-red`

Hard exclusions:

- The tile is `blocked`.
- The tile is `red`.
- The tile is any known non-red room.
- The tile is adjacent to `boss`.
- The tile is adjacent to known `secret`.
- The tile does not have exactly one adjacent known non-red room.

Scoring:

- If `start` is not recorded, valid candidates have score 1 and tier `dead-end`.
- If `start` is recorded and connected through known map rooms, score by rooms walked from Start.
- Candidate distance is the distance to its single adjacent known room plus 1.
- Farther candidates rank higher.
- If `shop` is recorded and reachable, candidates at least as far from Start as Shop are noted as stronger.
- `special` counts as known map context, not as a hard blocker.
- Large rooms are modeled as multiple marked grid cells. Each marked cell is one step in the distance graph.

Caveats:

- Loops, incomplete maps, and large-room door layouts can tamper with exact generation logic.
- Boss blocked-side exceptions are not modeled directly because this app does not track per-side blockage.

## Ultra Secret Room

Candidate tile states:

- `unknown` only.

Hard exclusions for the Ultra Secret target tile:

- The tile is `not-red`.
- The tile is `blocked`.
- The tile is `red`.
- The tile is any known non-red room.
- The tile is directly adjacent to any known non-red room.

Recorded neighbor states that do not automatically reject the Ultra Secret target:

- `red`
- `unknown`
- `not-red`
- `blocked`
- out-of-bounds border sides

Only red rooms may be actual rooms directly beside an Ultra Secret target. `unknown` can still become a possible red path. `not-red` and `blocked` neighbors are negative/no-path evidence, not allowed adjacent rooms.

Red-path rules:

- A known `red` neighbor is a valid path only if it connects to at least one allowed known non-red room.
- An `unknown` neighbor is a possible red path only if it connects to at least one allowed known non-red room.
- Allowed known non-red connection rooms are known non-red rooms except `boss`, `secret`, `super-secret`, and `curse`.
- A red path connected to `boss`, `secret`, `super-secret`, or `curse` is invalid.
- If the Ultra Secret target has any adjacent known or possible red path that is invalid, the target is rejected.
- Out-of-bounds sides on the 13 by 13 border are allowed.

Scoring:

- Known valid red paths are stronger than possible red paths.
- Score is `known red paths * 10 + known connections * 3 + possible red paths + possible connections`.
- Any known valid red path gives tier `known-red`.
- With no known valid red path, 3 or more possible connections gives tier `strong-possible`.
- With no known valid red path, 1 or more possible red paths gives tier `possible`.
