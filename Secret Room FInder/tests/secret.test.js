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
