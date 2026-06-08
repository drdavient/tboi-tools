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
  ULTRA_SECRET: 'ultra-secret',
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
  TILE_TYPES.ULTRA_SECRET,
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
  [TILE_TYPES.ULTRA_SECRET]: 'Ultra Secret',
  [TILE_TYPES.SPECIAL]: 'Special'
});

export const NON_RED_ROOM_TYPES = Object.freeze([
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
  TILE_TYPES.ULTRA_SECRET,
  TILE_TYPES.SPECIAL
]);

const NON_RED_ROOM_TYPE_SET = new Set(NON_RED_ROOM_TYPES);

export const SECRET_ADJACENCY_BLOCKERS = Object.freeze([
  TILE_TYPES.BOSS,
  TILE_TYPES.SECRET,
  TILE_TYPES.SUPER_SECRET
]);

export const ULTRA_RED_PATH_BLOCKERS = Object.freeze([
  TILE_TYPES.BOSS,
  TILE_TYPES.SECRET,
  TILE_TYPES.SUPER_SECRET,
  TILE_TYPES.ULTRA_SECRET,
  TILE_TYPES.CURSE
]);

export function createGrid(size = GRID_SIZE) {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => TILE_TYPES.UNKNOWN)
  );
}

export function inBounds(grid, x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y)) {
    return false;
  }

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
  if (!inBounds(grid, x, y)) {
    return [];
  }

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
  return NON_RED_ROOM_TYPE_SET.has(type);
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
