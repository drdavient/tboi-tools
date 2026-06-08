import test from 'node:test';
import assert from 'node:assert/strict';

import { NON_RED_ROOM_TYPES, TILE_TYPES, createGrid, setTile } from '../src/model.js';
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

test('fully unknown maps do not create Ultra Secret candidates', () => {
  const candidates = findUltraSecretCandidates(createGrid());

  assert.equal(candidates.length, 0);
});

test('not-red tiles are not Ultra Secret candidates', () => {
  const grid = withTiles([[6, 6, TILE_TYPES.NOT_RED]]);

  const candidates = findUltraSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
});

test('Ultra Secret candidates cannot touch known non-red rooms directly', async (t) => {
  for (const roomType of NON_RED_ROOM_TYPES) {
    await t.test(roomType, () => {
      const grid = withTiles([
        [5, 6, TILE_TYPES.RED],
        [4, 6, TILE_TYPES.NORMAL],
        [6, 5, roomType]
      ]);

      const candidates = findUltraSecretCandidates(grid);

      assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
    });
  }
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

test('possible red path beside boss is rejected', () => {
  const grid = withTiles([
    [4, 6, TILE_TYPES.BOSS],
    [7, 6, TILE_TYPES.BLOCKED],
    [6, 5, TILE_TYPES.BLOCKED],
    [6, 7, TILE_TYPES.BLOCKED]
  ]);

  const candidates = findUltraSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
});

test('known red paths beside boss invalidate Ultra Secret candidates', () => {
  const grid = withTiles([
    [5, 6, TILE_TYPES.RED],
    [4, 6, TILE_TYPES.BOSS],
    [7, 6, TILE_TYPES.RED],
    [8, 6, TILE_TYPES.NORMAL]
  ]);

  const candidates = findUltraSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
});

test('red paths connected only to Secret, Super Secret, or Curse rooms are rejected', async (t) => {
  const blockedRooms = [
    ['Secret Room', TILE_TYPES.SECRET],
    ['Super Secret Room', TILE_TYPES.SUPER_SECRET],
    ['Curse Room', TILE_TYPES.CURSE]
  ];

  for (const [label, type] of blockedRooms) {
    await t.test(label, () => {
      const grid = withTiles([
        [5, 6, TILE_TYPES.RED],
        [4, 6, type]
      ]);

      const candidates = findUltraSecretCandidates(grid);

      assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
    });
  }
});

test('invalid possible red paths beside Curse reject Ultra Secret candidates', () => {
  const grid = withTiles([
    [5, 6, TILE_TYPES.RED],
    [4, 6, TILE_TYPES.NORMAL],
    [6, 4, TILE_TYPES.CURSE],
    [7, 6, TILE_TYPES.BLOCKED],
    [6, 7, TILE_TYPES.BLOCKED]
  ]);

  const candidates = findUltraSecretCandidates(grid);

  assert.equal(candidates.some((candidate) => candidate.x === 6 && candidate.y === 6), false);
});

test('Ultra Secret possible paths can connect to non-blocked non-red rooms', () => {
  const grid = withTiles([
    [4, 6, TILE_TYPES.SHOP],
    [7, 6, TILE_TYPES.BLOCKED],
    [6, 5, TILE_TYPES.BLOCKED],
    [6, 7, TILE_TYPES.BLOCKED]
  ]);

  const candidate = findUltraSecretCandidates(grid).find((spot) => spot.x === 6 && spot.y === 6);

  assert.equal(candidate.possibleRedPaths, 1);
  assert.equal(candidate.possibleConnections, 1);
  assert.equal(candidate.tier, 'possible');
});

test('border Ultra Secret candidates allow out-of-bounds red-room sides', () => {
  const grid = withTiles([
    [1, 0, TILE_TYPES.RED],
    [2, 0, TILE_TYPES.NORMAL]
  ]);

  const candidate = findUltraSecretCandidates(grid).find((spot) => spot.x === 0 && spot.y === 0);

  assert.equal(candidate.knownRedPaths, 1);
  assert.equal(candidate.knownConnections, 1);
});
