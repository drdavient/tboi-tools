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
