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
- Super Secret Room candidates can be unknown or not-red, require exactly one adjacent known non-red room, cannot connect to a known Secret Room, and are invalid next to a boss room.
- When Start is recorded, Super Secret candidates are ranked by rooms walked from Start; large rooms are represented as multiple marked grid cells.
- Ultra Secret Room analysis requires at least one adjacent red or possible-red path that connects to an allowed known non-red room.
- Ultra Secret Room candidates cannot be directly adjacent to any known non-red room; only red rooms, unknown/no-path observations, blocked cells, or border sides may touch the target.
- Boss, Secret Room, Super Secret Room, and Curse Room connections invalidate Ultra Secret red paths; 13x13 border sides remain allowed.
- The Ultra Secret analyzer keeps uncertainty visible. It does not claim why a Red Key marker failed to appear.

See `docs/rules.md` for the exact rule list implemented by the app.

## Current Limits

- No per-wall or per-side blockage.
- No multi-tile room shapes.
- No game screenshot import.
- Red Key edge cases are represented conservatively as `Not Red`, `Blocked`, `Red Room`, or `Unknown`.

## Source Notes

Rules are based on wiki.gg's Secret Room page:

https://bindingofisaacrebirth.wiki.gg/wiki/Secret_Room

Visual assets:

- Logo from Windoki's Steam guide, "Steam grid for The Binding of Isaac: Repentance":
  https://steamcommunity.com/sharedfiles/filedetails/?id=2528698664
- Wallpaper from Wallpaperflare:
  https://r4.wallpaperflare.com/wallpaper/413/685/271/the-binding-of-isaac-video-game-art-minimalism-simple-background-video-games-hd-wallpaper-c9e0f89d41cabd1bf6a7082fe0c1e67d.jpg
