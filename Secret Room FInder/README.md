# Isaac Secret Room Finder

Standalone browser tool for mapping a Binding of Isaac floor and ranking Secret Room, Super Secret Room, and Ultra Secret Room candidates.

The app is a clean-room standalone implementation. The hosted Secret Room Finder is a useful product reference, but this project does not depend on its code.

## Run

```bash
npm test
npm run serve
```

Open http://localhost:4173/.

The project uses Node's built-in test runner and has no runtime package dependencies.

## Map Workflow

- Paint visited rooms with the room palette.
- Mark impossible target cells as `Blocked`.
- Mark known Red Key rooms as `Red Room`.
- Mark target cells where a Red Key door did not appear as `Not Red`.
- Use `Secret`, `Super Secret`, and `Ultra Secret` tabs to rank candidates.
- Use `Export Map` and `Import Map` to copy a floor as validated JSON.

Right-clicking a grid tile clears it back to `Unknown`.

## Tile States

- `Unknown`: unrecorded tile.
- `Not Red`: Red Key did not show a red room for this target tile. The tool records the observation without guessing the cause.
- `Blocked`: known no-spawn or no-room tile.
- `Red Room`: known red room.
- Room types: normal, start, boss, shop, treasure, curse, sacrifice, challenge, secret, super secret, and special.

## Analysis Notes

- Regular Secret Room candidates can be unknown or not-red, but cannot be blocked, red, or known rooms.
- Regular Secret Room candidates are invalid next to the boss room, a known Secret Room, or a known Super Secret Room.
- Red rooms do not add regular Secret Room score.
- Super Secret Room candidates can be unknown or not-red and require exactly one adjacent known non-red room in this version.
- Ultra Secret Room analysis treats known red rooms as positive path evidence and not-red or blocked cells as negative evidence.
- The Ultra Secret analyzer keeps uncertainty visible. It does not claim why a Red Key marker failed to appear.

## Current Limits

- No per-wall or per-side blockage.
- No multi-tile room shapes.
- No game screenshot import.
- Red Key edge cases are represented conservatively as `Not Red`, `Blocked`, `Red Room`, or `Unknown`.

## Source Notes

Rules are based on wiki.gg's Secret Room page:

https://bindingofisaacrebirth.wiki.gg/wiki/Secret_Room
