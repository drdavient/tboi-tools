# Secret Room Finder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a standalone Isaac Secret Room Finder that records unknown, not-red, blocked, red, and known room tiles, then ranks Secret, Super Secret, and Ultra Secret candidates with explainable results.

**Architecture:** Use a small static ES module app. Keep the analyzer logic independent from the DOM so Node's built-in test runner can verify the rule behavior before UI work.

**Tech Stack:** HTML, CSS, vanilla JavaScript ES modules, Node.js built-in `node:test`, no runtime dependencies.

---

## Source Spec

Implement from `docs/superpowers/specs/2026-06-07-secret-room-finder-design.md`.

## File Structure

- Create `package.json`: project metadata and scripts.
- Create `index.html`: static app shell.
- Create `src/model.js`: tile constants, grid helpers, neighbor helpers, room classification.
- Create `src/analyzers/secret.js`: regular Secret Room analyzer.
- Create `src/analyzers/super-secret.js`: Super Secret Room analyzer.
- Create `src/analyzers/ultra-secret.js`: Ultra Secret Room analyzer.
- Create `src/ui.js`: DOM rendering, palette selection, painting, analysis results.
- Create `src/main.js`: browser bootstrap.
- Create `src/styles.css`: responsive tool styling.
- Create `scripts/serve.mjs`: local static server.
- Create `tests/model.test.js`: model unit tests.
- Create `tests/secret.test.js`: regular Secret Room unit tests.
- Create `tests/super-secret.test.js`: Super Secret Room unit tests.
- Create `tests/ultra-secret.test.js`: Ultra Secret Room unit tests.
- Create `README.md`: how to run and current rule notes.

---

### Task 1: Project Shell And Test Runner

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `src/main.js`
- Create: `src/styles.css`
- Create: `scripts/serve.mjs`
- Create: `tests/smoke.test.js`

- [ ] **Step 1: Create the package file**

Create `package.json`:

```json
{
  "name": "isaac-secret-room-finder",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test tests/*.test.js",
    "serve": "node scripts/serve.mjs"
  }
}
```

- [ ] **Step 2: Create the static HTML shell**

Create `index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Standalone Secret Room, Super Secret Room, and Ultra Secret Room finder for The Binding of Isaac.">
    <title>Isaac Secret Room Finder</title>
    <link rel="stylesheet" href="./src/styles.css">
  </head>
  <body>
    <main id="app" class="app" aria-label="Isaac Secret Room Finder"></main>
    <script type="module" src="./src/main.js"></script>
  </body>
</html>
```

- [ ] **Step 3: Create temporary browser bootstrap**

Create `src/main.js`:

```js
const app = document.querySelector('#app');

app.innerHTML = `
  <section class="shell">
    <h1>Isaac Secret Room Finder</h1>
    <p>Rule engine setup in progress.</p>
  </section>
`;
```

- [ ] **Step 4: Create baseline styles**

Create `src/styles.css`:

```css
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  background: #17130f;
  color: #f5efe6;
}

button {
  font: inherit;
}

.app {
  min-height: 100vh;
}

.shell {
  width: min(1120px, calc(100vw - 32px));
  margin: 0 auto;
  padding: 24px 0;
}
```

- [ ] **Step 5: Create local static server**

Create `scripts/serve.mjs`:

```js
import { createReadStream, existsSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { createServer } from 'node:http';

const root = resolve('.');
const port = Number.parseInt(process.env.PORT || '4173', 10);

const types = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8']
]);

function getPath(url) {
  const requested = decodeURIComponent(new URL(url, `http://localhost:${port}`).pathname);
  const relative = requested === '/' ? 'index.html' : requested.slice(1);
  const fullPath = normalize(join(root, relative));

  if (!fullPath.startsWith(root)) {
    return null;
  }

  return fullPath;
}

createServer((request, response) => {
  const filePath = getPath(request.url);

  if (!filePath || !existsSync(filePath)) {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }

  response.writeHead(200, {
    'content-type': types.get(extname(filePath)) || 'application/octet-stream'
  });
  createReadStream(filePath).pipe(response);
}).listen(port, () => {
  console.log(`Secret Room Finder available at http://localhost:${port}/`);
});
```

- [ ] **Step 6: Add a smoke test**

Create `tests/smoke.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';

test('test runner is configured', () => {
  assert.equal(1 + 1, 2);
});
```

- [ ] **Step 7: Verify the test runner**

Run:

```bash
npm test
```

Expected: PASS with one passing test.

- [ ] **Step 8: Commit the shell**

```bash
git add package.json index.html src/main.js src/styles.css scripts/serve.mjs tests/smoke.test.js
git commit -m "chore: scaffold secret room finder app"
```

---

### Task 2: Grid Model

**Files:**
- Create: `src/model.js`
- Create: `tests/model.test.js`

- [ ] **Step 1: Write failing model tests**

Create `tests/model.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GRID_SIZE,
  TILE_TYPES,
  createGrid,
  getTile,
  inBounds,
  isKnownNonRedRoom,
  isSecretCandidateState,
  orthogonalNeighbors,
  setTile
} from '../src/model.js';

test('createGrid fills a 13 by 13 map with unknown tiles', () => {
  const grid = createGrid();

  assert.equal(grid.length, GRID_SIZE);
  assert.equal(grid[0].length, GRID_SIZE);
  assert.equal(grid[12][12], TILE_TYPES.UNKNOWN);
});

test('setTile returns a changed copy without mutating the original grid', () => {
  const grid = createGrid();
  const next = setTile(grid, 6, 6, TILE_TYPES.BLOCKED);

  assert.equal(grid[6][6], TILE_TYPES.UNKNOWN);
  assert.equal(next[6][6], TILE_TYPES.BLOCKED);
});

test('bounds and tile reading handle edges', () => {
  const grid = createGrid();

  assert.equal(inBounds(grid, 0, 0), true);
  assert.equal(inBounds(grid, 12, 12), true);
  assert.equal(inBounds(grid, 13, 12), false);
  assert.equal(getTile(grid, -1, 0), null);
});

test('orthogonalNeighbors returns only in-bounds neighbors', () => {
  const grid = createGrid();

  assert.deepEqual(
    orthogonalNeighbors(grid, 0, 0).map(({ x, y }) => [x, y]),
    [[1, 0], [0, 1]]
  );
});

test('tile classification matches the design model', () => {
  assert.equal(isSecretCandidateState(TILE_TYPES.UNKNOWN), true);
  assert.equal(isSecretCandidateState(TILE_TYPES.NOT_RED), true);
  assert.equal(isSecretCandidateState(TILE_TYPES.BLOCKED), false);
  assert.equal(isSecretCandidateState(TILE_TYPES.RED), false);
  assert.equal(isKnownNonRedRoom(TILE_TYPES.SPECIAL), true);
  assert.equal(isKnownNonRedRoom(TILE_TYPES.RED), false);
});
```

- [ ] **Step 2: Run model tests and confirm failure**

Run:

```bash
npm test -- tests/model.test.js
```

Expected: FAIL because `src/model.js` does not exist.

- [ ] **Step 3: Implement the grid model**

Create `src/model.js`:

```js
export const GRID_SIZE = 13;

export const TILE_TYPES = Object.freeze({
  UNKNOWN: 'unknown',
  NOT_RED: 'not-red',
  BLOCKED: 'blocked',
  RED: 'red',
  NORMAL: 'normal',
  START: 'start',
  BOSS: 'boss',
  SHOP: 'shop',
  TREASURE: 'treasure',
  CURSE: 'curse',
  SACRIFICE: 'sacrifice',
  CHALLENGE: 'challenge',
  SECRET: 'secret',
  SUPER_SECRET: 'super-secret',
  SPECIAL: 'special'
});

export const TILE_ORDER = Object.freeze([
  TILE_TYPES.UNKNOWN,
  TILE_TYPES.NOT_RED,
  TILE_TYPES.BLOCKED,
  TILE_TYPES.RED,
  TILE_TYPES.NORMAL,
  TILE_TYPES.START,
  TILE_TYPES.BOSS,
  TILE_TYPES.SHOP,
  TILE_TYPES.TREASURE,
  TILE_TYPES.CURSE,
  TILE_TYPES.SACRIFICE,
  TILE_TYPES.CHALLENGE,
  TILE_TYPES.SECRET,
  TILE_TYPES.SUPER_SECRET,
  TILE_TYPES.SPECIAL
]);

export const TILE_LABELS = Object.freeze({
  [TILE_TYPES.UNKNOWN]: 'Unknown',
  [TILE_TYPES.NOT_RED]: 'Not Red',
  [TILE_TYPES.BLOCKED]: 'Blocked',
  [TILE_TYPES.RED]: 'Red Room',
  [TILE_TYPES.NORMAL]: 'Normal',
  [TILE_TYPES.START]: 'Start',
  [TILE_TYPES.BOSS]: 'Boss',
  [TILE_TYPES.SHOP]: 'Shop',
  [TILE_TYPES.TREASURE]: 'Treasure',
  [TILE_TYPES.CURSE]: 'Curse',
  [TILE_TYPES.SACRIFICE]: 'Sacrifice',
  [TILE_TYPES.CHALLENGE]: 'Challenge',
  [TILE_TYPES.SECRET]: 'Secret',
  [TILE_TYPES.SUPER_SECRET]: 'Super Secret',
  [TILE_TYPES.SPECIAL]: 'Special'
});

export const NON_RED_ROOM_TYPES = new Set([
  TILE_TYPES.NORMAL,
  TILE_TYPES.START,
  TILE_TYPES.BOSS,
  TILE_TYPES.SHOP,
  TILE_TYPES.TREASURE,
  TILE_TYPES.CURSE,
  TILE_TYPES.SACRIFICE,
  TILE_TYPES.CHALLENGE,
  TILE_TYPES.SECRET,
  TILE_TYPES.SUPER_SECRET,
  TILE_TYPES.SPECIAL
]);

export const SECRET_ADJACENCY_BLOCKERS = new Set([
  TILE_TYPES.BOSS,
  TILE_TYPES.SECRET,
  TILE_TYPES.SUPER_SECRET
]);

export const ULTRA_RED_PATH_BLOCKERS = new Set([
  TILE_TYPES.BOSS,
  TILE_TYPES.SECRET,
  TILE_TYPES.SUPER_SECRET,
  TILE_TYPES.CURSE
]);

export function createGrid(size = GRID_SIZE) {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => TILE_TYPES.UNKNOWN)
  );
}

export function inBounds(grid, x, y) {
  return y >= 0 && y < grid.length && x >= 0 && x < grid[y].length;
}

export function getTile(grid, x, y) {
  return inBounds(grid, x, y) ? grid[y][x] : null;
}

export function assertTileType(type) {
  if (!TILE_ORDER.includes(type)) {
    throw new Error(`Unknown tile type: ${type}`);
  }
}

export function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

export function setTile(grid, x, y, type) {
  assertTileType(type);

  if (!inBounds(grid, x, y)) {
    throw new Error(`Out of bounds tile: ${x},${y}`);
  }

  const next = cloneGrid(grid);
  next[y][x] = type;
  return next;
}

export function orthogonalNeighbors(grid, x, y) {
  return [
    [x - 1, y],
    [x + 1, y],
    [x, y - 1],
    [x, y + 1]
  ]
    .filter(([nx, ny]) => inBounds(grid, nx, ny))
    .map(([nx, ny]) => ({ x: nx, y: ny, type: grid[ny][nx] }));
}

export function forEachCell(grid, callback) {
  for (let y = 0; y < grid.length; y += 1) {
    for (let x = 0; x < grid[y].length; x += 1) {
      callback(grid[y][x], x, y);
    }
  }
}

export function isKnownNonRedRoom(type) {
  return NON_RED_ROOM_TYPES.has(type);
}

export function isSecretCandidateState(type) {
  return type === TILE_TYPES.UNKNOWN || type === TILE_TYPES.NOT_RED;
}

export function isOccupied(type) {
  return type === TILE_TYPES.RED || isKnownNonRedRoom(type);
}

export function coordinateKey(x, y) {
  return `${x},${y}`;
}
```

- [ ] **Step 4: Run model tests**

Run:

```bash
npm test -- tests/model.test.js
```

Expected: PASS for all model tests.

- [ ] **Step 5: Commit the model**

```bash
git add src/model.js tests/model.test.js
git commit -m "feat: add grid model"
```

---

### Task 3: Regular Secret Room Analyzer

**Files:**
- Create: `src/analyzers/secret.js`
- Create: `tests/secret.test.js`

- [ ] **Step 1: Write failing Secret Room tests**

Create `tests/secret.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';

import { TILE_TYPES, createGrid, setTile } from '../src/model.js';
import { findSecretCandidates } from '../src/analyzers/secret.js';

function withTiles(entries) {
  return entries.reduce(
    (grid, [x, y, type]) => setTile(grid, x, y, type),
    createGrid()
  );
}

test('unknown and not-red tiles can be regular Secret Room candidates', () => {
  const grid = withTiles([
    [5, 6, TILE_TYPES.NORMAL],
    [7, 6, TILE_TYPES.NORMAL],
    [6, 7, TILE_TYPES.NORMAL],
    [6, 6, TILE_TYPES.NOT_RED]
  ]);

  const [candidate] = findSecretCandidates(grid);

  assert.equal(candidate.x, 6);
  assert.equal(candidate.y, 6);
  assert.equal(candidate.score, 3);
  assert.equal(candidate.tier, 'best');
});

test('blocked, red, and known rooms are not regular Secret Room candidates', () => {
  const grid = withTiles([
    [5, 6, TILE_TYPES.NORMAL],
    [6, 6, TILE_TYPES.RED],
    [7, 6, TILE_TYPES.BLOCKED],
    [6, 7, TILE_TYPES.NORMAL]
  ]);

  const candidates = findSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
  assert.equal(candidates.some((candidate) => candidate.x === 7 && candidate.y === 6), false);
});

test('adjacent boss, secret, or super secret rooms invalidate a regular Secret candidate', () => {
  const grid = withTiles([
    [5, 6, TILE_TYPES.NORMAL],
    [7, 6, TILE_TYPES.BOSS],
    [6, 7, TILE_TYPES.NORMAL]
  ]);

  const candidates = findSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
});

test('red rooms do not count for regular Secret Room scoring', () => {
  const grid = withTiles([
    [5, 6, TILE_TYPES.NORMAL],
    [7, 6, TILE_TYPES.RED],
    [6, 7, TILE_TYPES.NORMAL]
  ]);

  const [candidate] = findSecretCandidates(grid);

  assert.equal(candidate.x, 6);
  assert.equal(candidate.y, 6);
  assert.equal(candidate.score, 2);
  assert.equal(candidate.tier, 'rare');
});

test('one-adjacent candidates are labeled as fallback', () => {
  const grid = withTiles([[5, 6, TILE_TYPES.NORMAL]]);

  const candidate = findSecretCandidates(grid).find((spot) => spot.x === 6 && spot.y === 6);

  assert.equal(candidate.score, 1);
  assert.equal(candidate.tier, 'fallback');
});
```

- [ ] **Step 2: Run Secret Room tests and confirm failure**

Run:

```bash
npm test -- tests/secret.test.js
```

Expected: FAIL because `src/analyzers/secret.js` does not exist.

- [ ] **Step 3: Implement the Secret Room analyzer**

Create `src/analyzers/secret.js`:

```js
import {
  SECRET_ADJACENCY_BLOCKERS,
  forEachCell,
  isKnownNonRedRoom,
  isSecretCandidateState,
  orthogonalNeighbors
} from '../model.js';

function plural(count, singular, pluralWord = `${singular}s`) {
  return count === 1 ? singular : pluralWord;
}

function classifyScore(score) {
  if (score >= 3) {
    return 'best';
  }

  if (score === 2) {
    return 'rare';
  }

  return 'fallback';
}

export function findSecretCandidates(grid) {
  const candidates = [];

  forEachCell(grid, (type, x, y) => {
    if (!isSecretCandidateState(type)) {
      return;
    }

    const neighbors = orthogonalNeighbors(grid, x, y);
    const blocker = neighbors.find((neighbor) => SECRET_ADJACENCY_BLOCKERS.has(neighbor.type));

    if (blocker) {
      return;
    }

    const adjacentRooms = neighbors.filter((neighbor) => isKnownNonRedRoom(neighbor.type));

    if (adjacentRooms.length === 0) {
      return;
    }

    const score = adjacentRooms.length;
    const tier = classifyScore(score);

    candidates.push({
      type: 'secret',
      x,
      y,
      score,
      tier,
      adjacentRooms,
      reasons: [
        `${score} adjacent known ${plural(score, 'room')}`,
        'not adjacent to boss, known Secret Room, or known Super Secret Room',
        tier === 'fallback' ? 'fallback candidate' : `${tier} candidate`
      ]
    });
  });

  return candidates.sort((a, b) => b.score - a.score || a.y - b.y || a.x - b.x);
}
```

- [ ] **Step 4: Run Secret Room tests**

Run:

```bash
npm test -- tests/secret.test.js
```

Expected: PASS for all Secret Room tests.

- [ ] **Step 5: Run all tests**

Run:

```bash
npm test
```

Expected: PASS for smoke, model, and Secret Room tests.

- [ ] **Step 6: Commit the Secret Room analyzer**

```bash
git add src/analyzers/secret.js tests/secret.test.js
git commit -m "feat: add secret room analyzer"
```

---

### Task 4: Super Secret Room Analyzer

**Files:**
- Create: `src/analyzers/super-secret.js`
- Create: `tests/super-secret.test.js`

- [ ] **Step 1: Write failing Super Secret tests**

Create `tests/super-secret.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';

import { TILE_TYPES, createGrid, setTile } from '../src/model.js';
import { findSuperSecretCandidates } from '../src/analyzers/super-secret.js';

function withTiles(entries) {
  return entries.reduce(
    (grid, [x, y, type]) => setTile(grid, x, y, type),
    createGrid()
  );
}

test('Super Secret candidates require exactly one adjacent known non-red room', () => {
  const grid = withTiles([[5, 6, TILE_TYPES.NORMAL]]);

  const candidate = findSuperSecretCandidates(grid).find((spot) => spot.x === 6 && spot.y === 6);

  assert.equal(candidate.x, 6);
  assert.equal(candidate.y, 6);
  assert.equal(candidate.score, 1);
  assert.equal(candidate.tier, 'dead-end');
});

test('not-red tiles remain eligible for Super Secret candidates', () => {
  const grid = withTiles([
    [5, 6, TILE_TYPES.NORMAL],
    [6, 6, TILE_TYPES.NOT_RED]
  ]);

  const candidate = findSuperSecretCandidates(grid).find((spot) => spot.x === 6 && spot.y === 6);

  assert.equal(candidate.tier, 'dead-end');
});

test('two adjacent known non-red rooms invalidate a Super Secret candidate', () => {
  const grid = withTiles([
    [5, 6, TILE_TYPES.NORMAL],
    [7, 6, TILE_TYPES.NORMAL]
  ]);

  const candidates = findSuperSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
});

test('blocked, red, and known rooms cannot be Super Secret candidates', () => {
  const grid = withTiles([
    [5, 6, TILE_TYPES.NORMAL],
    [6, 6, TILE_TYPES.BLOCKED],
    [7, 6, TILE_TYPES.RED],
    [6, 7, TILE_TYPES.SPECIAL]
  ]);

  const candidates = findSuperSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
  assert.equal(candidates.some((candidate) => candidate.x === 7 && candidate.y === 6), false);
  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 7), false);
});

test('generic special room is counted as a known non-red room, not as a hard blocker', () => {
  const grid = withTiles([[5, 6, TILE_TYPES.SPECIAL]]);

  const candidate = findSuperSecretCandidates(grid).find((spot) => spot.x === 6 && spot.y === 6);

  assert.equal(candidate.adjacentRoom.type, TILE_TYPES.SPECIAL);
  assert.equal(candidate.tier, 'dead-end');
});
```

- [ ] **Step 2: Run Super Secret tests and confirm failure**

Run:

```bash
npm test -- tests/super-secret.test.js
```

Expected: FAIL because `src/analyzers/super-secret.js` does not exist.

- [ ] **Step 3: Implement the Super Secret analyzer**

Create `src/analyzers/super-secret.js`:

```js
import {
  forEachCell,
  isKnownNonRedRoom,
  isSecretCandidateState,
  orthogonalNeighbors
} from '../model.js';

export function findSuperSecretCandidates(grid) {
  const candidates = [];

  forEachCell(grid, (type, x, y) => {
    if (!isSecretCandidateState(type)) {
      return;
    }

    const adjacentRooms = orthogonalNeighbors(grid, x, y)
      .filter((neighbor) => isKnownNonRedRoom(neighbor.type));

    if (adjacentRooms.length !== 1) {
      return;
    }

    candidates.push({
      type: 'super-secret',
      x,
      y,
      score: 1,
      tier: 'dead-end',
      adjacentRoom: adjacentRooms[0],
      reasons: [
        'exactly one adjacent known non-red room',
        `${adjacentRooms[0].type} is treated as recorded map context, not an unsupported hard blocker`
      ]
    });
  });

  return candidates.sort((a, b) => a.y - b.y || a.x - b.x);
}
```

- [ ] **Step 4: Run Super Secret tests**

Run:

```bash
npm test -- tests/super-secret.test.js
```

Expected: PASS for all Super Secret tests.

- [ ] **Step 5: Run all tests**

Run:

```bash
npm test
```

Expected: PASS for smoke, model, Secret Room, and Super Secret tests.

- [ ] **Step 6: Commit the Super Secret analyzer**

```bash
git add src/analyzers/super-secret.js tests/super-secret.test.js
git commit -m "feat: add super secret analyzer"
```

---

### Task 5: Ultra Secret Room Analyzer

**Files:**
- Create: `src/analyzers/ultra-secret.js`
- Create: `tests/ultra-secret.test.js`

- [ ] **Step 1: Write failing Ultra Secret tests**

Create `tests/ultra-secret.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';

import { TILE_TYPES, createGrid, setTile } from '../src/model.js';
import { findUltraSecretCandidates } from '../src/analyzers/ultra-secret.js';

function withTiles(entries) {
  return entries.reduce(
    (grid, [x, y, type]) => setTile(grid, x, y, type),
    createGrid()
  );
}

test('known red rooms create strong Ultra Secret path evidence', () => {
  const grid = withTiles([
    [5, 6, TILE_TYPES.RED],
    [4, 6, TILE_TYPES.NORMAL]
  ]);

  const candidate = findUltraSecretCandidates(grid).find((spot) => spot.x === 6 && spot.y === 6);

  assert.equal(candidate.knownRedPaths, 1);
  assert.equal(candidate.knownConnections, 1);
  assert.equal(candidate.tier, 'known-red');
});

test('not-red tiles are not Ultra Secret candidates', () => {
  const grid = withTiles([[6, 6, TILE_TYPES.NOT_RED]]);

  const candidates = findUltraSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
});

test('blocked and not-red path tiles prune Ultra Secret path options', () => {
  const grid = withTiles([
    [5, 6, TILE_TYPES.BLOCKED],
    [7, 6, TILE_TYPES.NOT_RED],
    [6, 5, TILE_TYPES.BLOCKED],
    [6, 7, TILE_TYPES.NOT_RED]
  ]);

  const candidates = findUltraSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
});

test('possible red path beside boss is rejected unless the red path is already known', () => {
  const grid = withTiles([
    [4, 6, TILE_TYPES.BOSS],
    [7, 6, TILE_TYPES.BLOCKED],
    [6, 5, TILE_TYPES.BLOCKED],
    [6, 7, TILE_TYPES.BLOCKED]
  ]);

  const candidates = findUltraSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
});

test('border candidates handle out-of-bounds paths without throwing', () => {
  const grid = withTiles([[1, 0, TILE_TYPES.RED]]);

  const candidate = findUltraSecretCandidates(grid).find((spot) => spot.x === 0 && spot.y === 0);

  assert.equal(candidate.knownRedPaths, 1);
});
```

- [ ] **Step 2: Run Ultra Secret tests and confirm failure**

Run:

```bash
npm test -- tests/ultra-secret.test.js
```

Expected: FAIL because `src/analyzers/ultra-secret.js` does not exist.

- [ ] **Step 3: Implement the Ultra Secret analyzer**

Create `src/analyzers/ultra-secret.js`:

```js
import {
  TILE_TYPES,
  ULTRA_RED_PATH_BLOCKERS,
  coordinateKey,
  forEachCell,
  isKnownNonRedRoom,
  orthogonalNeighbors
} from '../model.js';

function hasPossiblePathBlocker(grid, path, candidate) {
  return orthogonalNeighbors(grid, path.x, path.y).some((neighbor) => {
    if (neighbor.x === candidate.x && neighbor.y === candidate.y) {
      return false;
    }

    return ULTRA_RED_PATH_BLOCKERS.has(neighbor.type);
  });
}

function countKnownConnections(grid, path, candidate) {
  const connected = new Set();

  for (const neighbor of orthogonalNeighbors(grid, path.x, path.y)) {
    if (neighbor.x === candidate.x && neighbor.y === candidate.y) {
      continue;
    }

    if (isKnownNonRedRoom(neighbor.type)) {
      connected.add(coordinateKey(neighbor.x, neighbor.y));
    }
  }

  return connected.size;
}

function classifyPath(grid, path, candidate) {
  if (path.type === TILE_TYPES.RED) {
    return {
      kind: 'known-red',
      x: path.x,
      y: path.y,
      connections: countKnownConnections(grid, path, candidate)
    };
  }

  if (path.type === TILE_TYPES.UNKNOWN) {
    if (hasPossiblePathBlocker(grid, path, candidate)) {
      return {
        kind: 'blocked-by-rule',
        x: path.x,
        y: path.y,
        connections: 0
      };
    }

    return {
      kind: 'possible-red',
      x: path.x,
      y: path.y,
      connections: countKnownConnections(grid, path, candidate)
    };
  }

  if (path.type === TILE_TYPES.NOT_RED) {
    return {
      kind: 'not-red',
      x: path.x,
      y: path.y,
      connections: 0
    };
  }

  return {
    kind: 'occupied-or-blocked',
    x: path.x,
    y: path.y,
    connections: 0
  };
}

function tierFor(candidate) {
  if (candidate.knownRedPaths > 0) {
    return 'known-red';
  }

  if (candidate.possibleRedPaths >= 3) {
    return 'strong-possible';
  }

  if (candidate.possibleRedPaths > 0) {
    return 'possible';
  }

  return 'none';
}

export function findUltraSecretCandidates(grid) {
  const candidates = [];

  forEachCell(grid, (type, x, y) => {
    if (type !== TILE_TYPES.UNKNOWN) {
      return;
    }

    const candidate = { x, y };
    const paths = orthogonalNeighbors(grid, x, y)
      .map((path) => classifyPath(grid, path, candidate));

    const knownRed = paths.filter((path) => path.kind === 'known-red');
    const possibleRed = paths.filter((path) => path.kind === 'possible-red');

    if (knownRed.length === 0 && possibleRed.length === 0) {
      return;
    }

    const knownConnections = knownRed.reduce((sum, path) => sum + path.connections, 0);
    const possibleConnections = possibleRed.reduce((sum, path) => sum + path.connections, 0);
    const score = knownRed.length * 10 + knownConnections * 3 + possibleRed.length + possibleConnections;

    const result = {
      type: 'ultra-secret',
      x,
      y,
      score,
      tier: 'none',
      knownRedPaths: knownRed.length,
      possibleRedPaths: possibleRed.length,
      knownConnections,
      possibleConnections,
      paths,
      reasons: []
    };

    result.tier = tierFor(result);
    result.reasons = [
      `${result.knownRedPaths} known red path${result.knownRedPaths === 1 ? '' : 's'}`,
      `${result.possibleRedPaths} possible red path${result.possibleRedPaths === 1 ? '' : 's'}`,
      'not-red and blocked tiles are treated as negative evidence without assigning a cause'
    ];

    candidates.push(result);
  });

  return candidates.sort((a, b) => b.score - a.score || a.y - b.y || a.x - b.x);
}
```

- [ ] **Step 4: Run Ultra Secret tests**

Run:

```bash
npm test -- tests/ultra-secret.test.js
```

Expected: PASS for all Ultra Secret tests.

- [ ] **Step 5: Run all tests**

Run:

```bash
npm test
```

Expected: PASS for all test files.

- [ ] **Step 6: Commit the Ultra Secret analyzer**

```bash
git add src/analyzers/ultra-secret.js tests/ultra-secret.test.js
git commit -m "feat: add ultra secret analyzer"
```

---

### Task 6: Browser UI

**Files:**
- Modify: `index.html`
- Modify: `src/main.js`
- Modify: `src/styles.css`
- Create: `src/ui.js`

- [ ] **Step 1: Replace bootstrap with app creation**

Replace `src/main.js` with:

```js
import { createApp } from './ui.js';

const app = document.querySelector('#app');
createApp(app);
```

- [ ] **Step 2: Implement UI rendering and interaction**

Create `src/ui.js`:

```js
import { findSecretCandidates } from './analyzers/secret.js';
import { findSuperSecretCandidates } from './analyzers/super-secret.js';
import { findUltraSecretCandidates } from './analyzers/ultra-secret.js';
import {
  TILE_LABELS,
  TILE_ORDER,
  TILE_TYPES,
  createGrid,
  setTile
} from './model.js';

const ANALYZERS = {
  secret: findSecretCandidates,
  'super-secret': findSuperSecretCandidates,
  'ultra-secret': findUltraSecretCandidates
};

const ANALYSIS_LABELS = {
  secret: 'Secret',
  'super-secret': 'Super Secret',
  'ultra-secret': 'Ultra Secret'
};

function tileClass(type) {
  return `tile tile-${type}`;
}

function candidateKey(candidate) {
  return `${candidate.x},${candidate.y}`;
}

function formatReasonList(reasons) {
  return reasons.map((reason) => `<li>${reason}</li>`).join('');
}

function formatCandidate(candidate, index) {
  return `
    <article class="result">
      <h3>${index + 1}. (${candidate.x}, ${candidate.y}) · ${candidate.tier}</h3>
      <p>Score ${candidate.score}</p>
      <ul>${formatReasonList(candidate.reasons)}</ul>
    </article>
  `;
}

export function createApp(root) {
  let grid = createGrid();
  let selectedType = TILE_TYPES.NORMAL;
  let activeAnalysis = 'secret';
  let analysis = [];
  let isDragging = false;

  root.innerHTML = `
    <section class="layout">
      <header class="header">
        <div>
          <h1>Isaac Secret Room Finder</h1>
          <p>Record the floor, mark blocked and not-red target cells, then rank secret room candidates.</p>
        </div>
        <div class="actions">
          <button type="button" data-action="clear-analysis">Clear Analysis</button>
          <button type="button" data-action="clear-map">Clear Map</button>
        </div>
      </header>

      <section class="workspace">
        <aside class="panel palette-panel">
          <h2>Tiles</h2>
          <div class="palette" data-palette></div>
        </aside>

        <section class="board-panel">
          <div class="analysis-tabs" data-analysis-tabs></div>
          <div class="grid" data-grid aria-label="13 by 13 floor grid"></div>
        </section>

        <aside class="panel results-panel">
          <h2 data-results-title>Results</h2>
          <div data-results></div>
          <details class="rules" open>
            <summary>Rule Notes</summary>
            <p>Unknown and not-red cells can still be regular Secret and Super Secret candidates. Red and blocked cells cannot.</p>
            <p>Not-red means a Red Key target did not show as red. The app records the observation without guessing the cause.</p>
          </details>
        </aside>
      </section>
    </section>
  `;

  const palette = root.querySelector('[data-palette]');
  const gridElement = root.querySelector('[data-grid]');
  const results = root.querySelector('[data-results]');
  const resultsTitle = root.querySelector('[data-results-title]');
  const tabs = root.querySelector('[data-analysis-tabs]');

  function renderPalette() {
    palette.innerHTML = TILE_ORDER.map((type) => `
      <button
        type="button"
        class="palette-button ${selectedType === type ? 'active' : ''}"
        data-tile-type="${type}"
      >
        <span class="swatch tile-${type}"></span>
        ${TILE_LABELS[type]}
      </button>
    `).join('');
  }

  function renderTabs() {
    tabs.innerHTML = Object.entries(ANALYSIS_LABELS).map(([mode, label]) => `
      <button
        type="button"
        class="tab ${activeAnalysis === mode ? 'active' : ''}"
        data-analysis="${mode}"
      >
        ${label}
      </button>
    `).join('');
  }

  function renderGrid() {
    const overlays = new Map(analysis.map((candidate) => [candidateKey(candidate), candidate]));

    gridElement.innerHTML = grid.map((row, y) => row.map((type, x) => {
      const candidate = overlays.get(`${x},${y}`);
      const score = candidate ? `<span class="score">${candidate.score}</span>` : '';
      const label = `${TILE_LABELS[type]} ${x}, ${y}`;

      return `
        <button
          type="button"
          class="${tileClass(type)} ${candidate ? `candidate candidate-${candidate.type} candidate-${candidate.tier}` : ''}"
          data-x="${x}"
          data-y="${y}"
          aria-label="${label}"
          title="${label}"
        >${score}</button>
      `;
    }).join('')).join('');
  }

  function renderResults() {
    resultsTitle.textContent = `${ANALYSIS_LABELS[activeAnalysis]} Results`;

    if (analysis.length === 0) {
      results.innerHTML = '<p class="empty-results">No candidates found for the current map.</p>';
      return;
    }

    results.innerHTML = analysis.slice(0, 12).map(formatCandidate).join('');
  }

  function render() {
    renderPalette();
    renderTabs();
    renderGrid();
    renderResults();
  }

  function paint(x, y, type = selectedType) {
    grid = setTile(grid, x, y, type);
    analysis = [];
    render();
  }

  function analyze(mode = activeAnalysis) {
    activeAnalysis = mode;
    analysis = ANALYZERS[mode](grid);
    render();
  }

  palette.addEventListener('click', (event) => {
    const button = event.target.closest('[data-tile-type]');

    if (!button) {
      return;
    }

    selectedType = button.dataset.tileType;
    render();
  });

  tabs.addEventListener('click', (event) => {
    const button = event.target.closest('[data-analysis]');

    if (!button) {
      return;
    }

    analyze(button.dataset.analysis);
  });

  gridElement.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });

  gridElement.addEventListener('pointerdown', (event) => {
    const tile = event.target.closest('[data-x]');

    if (!tile) {
      return;
    }

    isDragging = true;
    const type = event.button === 2 ? TILE_TYPES.UNKNOWN : selectedType;
    paint(Number(tile.dataset.x), Number(tile.dataset.y), type);
  });

  gridElement.addEventListener('pointerover', (event) => {
    if (!isDragging) {
      return;
    }

    const tile = event.target.closest('[data-x]');

    if (!tile) {
      return;
    }

    paint(Number(tile.dataset.x), Number(tile.dataset.y), selectedType);
  });

  document.addEventListener('pointerup', () => {
    isDragging = false;
  });

  root.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]')?.dataset.action;

    if (action === 'clear-analysis') {
      analysis = [];
      render();
    }

    if (action === 'clear-map') {
      grid = createGrid();
      analysis = [];
      render();
    }
  });

  render();
}
```

- [ ] **Step 3: Replace styles with full tool styling**

Replace `src/styles.css` with:

```css
* {
  box-sizing: border-box;
}

:root {
  color-scheme: dark;
  --bg: #17130f;
  --panel: #241f1a;
  --panel-strong: #30271f;
  --line: #514234;
  --text: #f5efe6;
  --muted: #b9a996;
  --accent: #e6b451;
  --danger: #d65a4a;
  --violet: #a681d9;
  --pink: #dc75b3;
  --red: #bd3f35;
}

body {
  margin: 0;
  min-height: 100vh;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  background: var(--bg);
  color: var(--text);
}

button {
  font: inherit;
}

.app {
  min-height: 100vh;
}

.layout {
  width: min(1220px, calc(100vw - 24px));
  margin: 0 auto;
  padding: 20px 0;
}

.header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: end;
  margin-bottom: 16px;
}

.header h1 {
  margin: 0 0 4px;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
}

.header p,
.rules p,
.empty-results {
  color: var(--muted);
}

.actions,
.analysis-tabs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.actions button,
.tab,
.palette-button {
  border: 1px solid var(--line);
  color: var(--text);
  background: var(--panel);
  border-radius: 6px;
  cursor: pointer;
}

.actions button,
.tab {
  padding: 9px 12px;
}

.actions button:hover,
.tab:hover,
.palette-button:hover {
  border-color: var(--accent);
}

.workspace {
  display: grid;
  grid-template-columns: 220px minmax(420px, 1fr) 320px;
  gap: 16px;
  align-items: start;
}

.panel,
.board-panel {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 14px;
}

.panel h2 {
  margin: 0 0 12px;
  font-size: 1rem;
}

.palette {
  display: grid;
  grid-template-columns: 1fr;
  gap: 7px;
}

.palette-button {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px;
  text-align: left;
}

.palette-button.active,
.tab.active {
  border-color: var(--accent);
  background: var(--panel-strong);
}

.swatch {
  width: 18px;
  height: 18px;
  border-radius: 4px;
  border: 1px solid currentColor;
  flex: none;
}

.board-panel {
  overflow-x: auto;
}

.analysis-tabs {
  margin-bottom: 12px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(13, minmax(28px, 42px));
  grid-auto-rows: minmax(28px, 42px);
  gap: 3px;
  width: fit-content;
  margin: 0 auto;
}

.tile {
  position: relative;
  min-width: 28px;
  min-height: 28px;
  border: 1px solid #4a4037;
  border-radius: 4px;
  background: #1d1915;
  color: var(--text);
  cursor: pointer;
}

.tile:hover {
  outline: 2px solid var(--accent);
  z-index: 2;
}

.tile-unknown {
  background: #1d1915;
}

.tile-not-red {
  background: repeating-linear-gradient(135deg, #29241f, #29241f 5px, #3b3127 5px, #3b3127 10px);
  border-color: #89755e;
}

.tile-blocked {
  background: #090807;
  border-color: #79706a;
}

.tile-red {
  background: #52201d;
  border-color: #e85d4e;
}

.tile-normal,
.tile-start {
  background: #3c3831;
  border-color: #8c8174;
}

.tile-boss {
  background: #4a1f1f;
  border-color: #e24b3f;
}

.tile-shop {
  background: #203f2a;
  border-color: #5fbf72;
}

.tile-treasure {
  background: #4c4120;
  border-color: #e2bd45;
}

.tile-curse {
  background: #321821;
  border-color: #99485c;
}

.tile-sacrifice {
  background: #3d1d2b;
  border-color: #c66b8f;
}

.tile-challenge {
  background: #422b17;
  border-color: #d9893a;
}

.tile-secret {
  background: #35254a;
  border-color: var(--violet);
}

.tile-super-secret {
  background: #4a2440;
  border-color: var(--pink);
}

.tile-special {
  background: #253d43;
  border-color: #5fb7c5;
}

.candidate {
  box-shadow: inset 0 0 0 2px var(--accent), 0 0 0 1px #000;
}

.candidate-secret {
  box-shadow: inset 0 0 0 2px var(--violet), 0 0 0 1px #000;
}

.candidate-super-secret {
  box-shadow: inset 0 0 0 2px var(--pink), 0 0 0 1px #000;
}

.candidate-ultra-secret {
  box-shadow: inset 0 0 0 2px var(--red), 0 0 0 1px #000;
}

.score {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 0.78rem;
  font-weight: 800;
  text-shadow: 0 1px 2px #000;
}

.result {
  border-top: 1px solid var(--line);
  padding: 10px 0;
}

.result h3 {
  margin: 0 0 4px;
  font-size: 0.95rem;
}

.result p {
  margin: 0 0 4px;
  color: var(--accent);
}

.result ul {
  margin: 0;
  padding-left: 18px;
  color: var(--muted);
}

.rules {
  margin-top: 16px;
  border-top: 1px solid var(--line);
  padding-top: 12px;
}

@media (max-width: 980px) {
  .workspace {
    grid-template-columns: 1fr;
  }

  .palette {
    grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  }
}

@media (max-width: 620px) {
  .header {
    align-items: stretch;
    flex-direction: column;
  }

  .grid {
    grid-template-columns: repeat(13, 28px);
    grid-auto-rows: 28px;
  }
}
```

- [ ] **Step 4: Run all automated tests**

Run:

```bash
npm test
```

Expected: PASS for all test files.

- [ ] **Step 5: Run the app locally**

Run:

```bash
npm run serve
```

Expected terminal line:

```text
Secret Room Finder available at http://localhost:4173/
```

- [ ] **Step 6: Manually verify basic UI behavior**

Open `http://localhost:4173/` and verify:

- The palette, grid, analysis tabs, and results panel render.
- Painting `normal`, `blocked`, `not-red`, and `red` cells works.
- Right-click clears a cell to `unknown`.
- Drag painting works.
- Clear Analysis removes overlays and keeps the map.
- Clear Map resets every cell to `unknown`.
- Secret, Super Secret, and Ultra Secret tabs produce candidate overlays.

- [ ] **Step 7: Commit the browser UI**

```bash
git add index.html src/main.js src/styles.css src/ui.js
git commit -m "feat: add browser secret room finder UI"
```

---

### Task 7: Documentation And Final Verification

**Files:**
- Create: `README.md`

- [ ] **Step 1: Add usage documentation**

Create `README.md`:

```markdown
# Isaac Secret Room Finder

Standalone browser tool for mapping a Binding of Isaac floor and ranking Secret Room, Super Secret Room, and Ultra Secret Room candidates.

## Run

```bash
npm install
npm test
npm run serve
```

Open http://localhost:4173/.

This project uses only Node's built-in tooling, so `npm install` should not download runtime packages.

## Tile States

- `Unknown`: unrecorded tile.
- `Not Red`: Red Key did not show a red room for this target tile. The tool records the observation without guessing the cause.
- `Blocked`: known no-spawn or no-room tile.
- `Red Room`: known red room.
- Room types: normal, start, boss, shop, treasure, curse, sacrifice, challenge, secret, super secret, and special.

## Analysis Notes

- Regular Secret candidates can be unknown or not-red, but cannot be blocked, red, or known rooms.
- Regular Secret candidates are invalid next to boss, known Secret Room, or known Super Secret Room.
- Red rooms do not affect regular Secret Room scoring.
- Super Secret candidates require exactly one adjacent known non-red room in this version.
- Ultra Secret analysis treats known red rooms as positive path evidence and not-red cells as negative evidence.

## Source

Rules are based on wiki.gg's Secret Room page:

https://bindingofisaacrebirth.wiki.gg/wiki/Secret_Room
```

- [ ] **Step 2: Run automated tests**

Run:

```bash
npm test
```

Expected: PASS for all test files.

- [ ] **Step 3: Run local server**

Run:

```bash
npm run serve
```

Expected terminal line:

```text
Secret Room Finder available at http://localhost:4173/
```

- [ ] **Step 4: Verify desktop layout**

Open `http://localhost:4173/` at a desktop viewport and verify:

- No text overlaps.
- Grid cells remain square.
- Candidate scores are readable.
- Results panel remains usable with at least 12 candidates.

- [ ] **Step 5: Verify mobile layout**

Open `http://localhost:4173/` at a narrow viewport around 390px wide and verify:

- Palette wraps without text overflow.
- Grid fits with horizontal scrolling only if needed.
- Results remain readable.
- Header actions do not overlap.

- [ ] **Step 6: Commit documentation**

```bash
git add README.md
git commit -m "docs: document secret room finder"
```

- [ ] **Step 7: Final status check**

Run:

```bash
git status --short
```

Expected: no tracked implementation changes. Untracked files unrelated to `Secret Room FInder` may remain outside this app folder.

---

## Plan Self-Review

- Spec coverage: The plan covers the single-grid tile model, not-red target cells, blocked cells, red rooms, regular Secret analysis, Super Secret analysis, Ultra Secret Red Key evidence, direct tool UI, unit tests, and manual browser verification.
- Placeholder scan: The plan contains no placeholder implementation steps.
- Type consistency: Tile names are consistent across tests, model, analyzers, UI, and README: `unknown`, `not-red`, `blocked`, `red`, `normal`, `start`, `boss`, `shop`, `treasure`, `curse`, `sacrifice`, `challenge`, `secret`, `super-secret`, `special`.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-06-07-secret-room-finder.md`. Two execution options:

1. **Subagent-Driven (recommended)** - dispatch a fresh subagent per task, review between tasks, fast iteration.

2. **Inline Execution** - execute tasks in this session using executing-plans, batch execution with checkpoints.

Which approach?
