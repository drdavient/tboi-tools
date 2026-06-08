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

test('known Secret Room adjacency invalidates a Super Secret candidate', () => {
  const grid = withTiles([[5, 6, TILE_TYPES.SECRET]]);

  const candidates = findSuperSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
});

test('boss adjacency invalidates a Super Secret candidate', () => {
  const grid = withTiles([[5, 6, TILE_TYPES.BOSS]]);

  const candidates = findSuperSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
});

test('blocked, red, and known rooms cannot be Super Secret candidates', async (t) => {
  const excludedStates = [
    ['blocked', TILE_TYPES.BLOCKED],
    ['red', TILE_TYPES.RED],
    ['normal', TILE_TYPES.NORMAL],
    ['special', TILE_TYPES.SPECIAL]
  ];

  for (const [label, type] of excludedStates) {
    await t.test(`${label} tile is excluded even with exactly one adjacent room`, () => {
      const grid = withTiles([
        [5, 6, TILE_TYPES.NORMAL],
        [6, 6, type]
      ]);

      const candidates = findSuperSecretCandidates(grid);

      assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
    });
  }
});

test('generic special room is counted as a known non-red room, not as a hard blocker', () => {
  const grid = withTiles([[5, 6, TILE_TYPES.SPECIAL]]);

  const candidate = findSuperSecretCandidates(grid).find((spot) => spot.x === 6 && spot.y === 6);

  assert.equal(candidate.adjacentRoom.type, TILE_TYPES.SPECIAL);
  assert.equal(candidate.tier, 'dead-end');
});

test('Super Secret candidates farther from Start rank first', () => {
  const grid = withTiles([
    [1, 1, TILE_TYPES.START],
    [2, 1, TILE_TYPES.NORMAL],
    [3, 1, TILE_TYPES.NORMAL],
    [4, 1, TILE_TYPES.NORMAL],
    [5, 1, TILE_TYPES.NORMAL],
    [6, 1, TILE_TYPES.SHOP],
    [7, 1, TILE_TYPES.NORMAL],
    [8, 1, TILE_TYPES.NORMAL],
    [8, 0, TILE_TYPES.BLOCKED],
    [8, 2, TILE_TYPES.BLOCKED]
  ]);

  const candidates = findSuperSecretCandidates(grid);

  assert.equal(candidates[0].x, 9);
  assert.equal(candidates[0].y, 1);
  assert.equal(candidates[0].distanceFromStart, 8);
  assert.equal(candidates[0].score, 8);
  assert.equal(candidates[0].tier, 'far-dead-end');
  assert.match(candidates[0].reasons.join(' '), /distance 8 from Start/);
  assert.match(candidates[0].reasons.join(' '), /at least as far as Shop/);
});

test('large rooms marked as multiple normal cells count as multiple distance steps', () => {
  const grid = withTiles([
    [1, 1, TILE_TYPES.START],
    [2, 1, TILE_TYPES.NORMAL],
    [3, 1, TILE_TYPES.NORMAL],
    [3, 2, TILE_TYPES.NORMAL],
    [4, 2, TILE_TYPES.NORMAL]
  ]);

  const candidate = findSuperSecretCandidates(grid).find((spot) => spot.x === 5 && spot.y === 2);

  assert.equal(candidate.distanceFromStart, 5);
  assert.match(candidate.reasons.join(' '), /distance 5 from Start/);
});
