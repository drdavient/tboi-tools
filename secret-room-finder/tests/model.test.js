import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GRID_SIZE,
  NON_RED_ROOM_TYPES,
  SECRET_ADJACENCY_BLOCKERS,
  TILE_TYPES,
  ULTRA_RED_PATH_BLOCKERS,
  createGrid,
  getTile,
  inBounds,
  isKnownNonRedRoom,
  isOccupied,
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

test('bounds reject fractional x coordinates', () => {
  const grid = createGrid();

  assert.equal(inBounds(grid, 1.5, 0), false);
  assert.equal(getTile(grid, 1.5, 0), null);
});

test('bounds reject fractional y coordinates without unsafe reads', () => {
  const grid = createGrid();

  assert.equal(inBounds(grid, 0, 1.5), false);
  assert.doesNotThrow(() => getTile(grid, 0, 1.5));
  assert.equal(getTile(grid, 0, 1.5), null);
});

test('orthogonalNeighbors returns only in-bounds neighbors', () => {
  const grid = createGrid();

  assert.deepEqual(
    orthogonalNeighbors(grid, 0, 0).map(({ x, y }) => [x, y]),
    [[1, 0], [0, 1]]
  );
});

test('orthogonalNeighbors returns no neighbors for an out-of-bounds origin', () => {
  const grid = createGrid();

  assert.deepEqual(orthogonalNeighbors(grid, -1, 0), []);
});

test('tile classification matches the design model', () => {
  assert.equal(isSecretCandidateState(TILE_TYPES.UNKNOWN), true);
  assert.equal(isSecretCandidateState(TILE_TYPES.NOT_RED), true);
  assert.equal(isSecretCandidateState(TILE_TYPES.BLOCKED), false);
  assert.equal(isSecretCandidateState(TILE_TYPES.RED), false);
  assert.equal(isKnownNonRedRoom(TILE_TYPES.SPECIAL), true);
  assert.equal(isKnownNonRedRoom(TILE_TYPES.ULTRA_SECRET), true);
  assert.equal(isKnownNonRedRoom(TILE_TYPES.RED), false);
  assert.equal(isSecretCandidateState(TILE_TYPES.ULTRA_SECRET), false);
});

test('isOccupied identifies red and known non-red rooms only', () => {
  assert.equal(isOccupied(TILE_TYPES.RED), true);
  assert.equal(isOccupied(TILE_TYPES.NORMAL), true);
  assert.equal(isOccupied(TILE_TYPES.SPECIAL), true);
  assert.equal(isOccupied(TILE_TYPES.ULTRA_SECRET), true);
  assert.equal(isOccupied(TILE_TYPES.UNKNOWN), false);
  assert.equal(isOccupied(TILE_TYPES.NOT_RED), false);
  assert.equal(isOccupied(TILE_TYPES.BLOCKED), false);
});

test('exported tile collections are immutable snapshots', () => {
  assert.equal(Array.isArray(NON_RED_ROOM_TYPES), true);
  assert.equal(Array.isArray(SECRET_ADJACENCY_BLOCKERS), true);
  assert.equal(Array.isArray(ULTRA_RED_PATH_BLOCKERS), true);
  assert.equal(Object.isFrozen(NON_RED_ROOM_TYPES), true);
  assert.equal(Object.isFrozen(SECRET_ADJACENCY_BLOCKERS), true);
  assert.equal(Object.isFrozen(ULTRA_RED_PATH_BLOCKERS), true);

  const consumerCopy = [...NON_RED_ROOM_TYPES];
  consumerCopy.length = 0;

  assert.equal(isKnownNonRedRoom(TILE_TYPES.NORMAL), true);
  assert.equal(isKnownNonRedRoom(TILE_TYPES.SPECIAL), true);
});
