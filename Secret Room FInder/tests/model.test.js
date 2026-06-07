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
