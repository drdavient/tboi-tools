import {
  TILE_TYPES,
  coordinateKey,
  forEachCell,
  isKnownNonRedRoom,
  isSecretCandidateState,
  orthogonalNeighbors
} from '../model.js';

const superSecretAdjacencyBlockers = new Set([
  TILE_TYPES.BOSS,
  TILE_TYPES.SECRET
]);

const pathRoomBlockers = new Set([
  TILE_TYPES.SECRET,
  TILE_TYPES.SUPER_SECRET
]);

function isPathRoom(type) {
  return isKnownNonRedRoom(type) && !pathRoomBlockers.has(type);
}

function findRooms(grid, type) {
  const rooms = [];

  forEachCell(grid, (tileType, x, y) => {
    if (tileType === type) {
      rooms.push({ x, y, type: tileType });
    }
  });

  return rooms;
}

function buildDistancesFromStart(grid) {
  const [start] = findRooms(grid, TILE_TYPES.START);

  if (!start) {
    return new Map();
  }

  const distances = new Map([[coordinateKey(start.x, start.y), 0]]);
  const queue = [start];

  for (let index = 0; index < queue.length; index += 1) {
    const room = queue[index];
    const distance = distances.get(coordinateKey(room.x, room.y));

    for (const neighbor of orthogonalNeighbors(grid, room.x, room.y)) {
      const key = coordinateKey(neighbor.x, neighbor.y);

      if (!isPathRoom(neighbor.type) || distances.has(key)) {
        continue;
      }

      distances.set(key, distance + 1);
      queue.push(neighbor);
    }
  }

  return distances;
}

function firstReachableDistance(grid, distances, type) {
  return findRooms(grid, type)
    .map((room) => distances.get(coordinateKey(room.x, room.y)))
    .filter((distance) => distance !== undefined)
    .sort((a, b) => b - a)[0] ?? null;
}

function distanceReason(distanceFromStart) {
  return distanceFromStart === null
    ? 'distance unknown: Start not recorded or path incomplete'
    : `distance ${distanceFromStart} from Start`;
}

function classifyCandidate(distanceFromStart) {
  return distanceFromStart === null ? 'dead-end' : 'far-dead-end';
}

export function findSuperSecretCandidates(grid) {
  const candidates = [];
  const distances = buildDistancesFromStart(grid);
  const shopDistance = firstReachableDistance(grid, distances, TILE_TYPES.SHOP);

  forEachCell(grid, (type, x, y) => {
    if (!isSecretCandidateState(type)) {
      return;
    }

    const adjacentRooms = orthogonalNeighbors(grid, x, y)
      .filter((neighbor) => isKnownNonRedRoom(neighbor.type));

    if (adjacentRooms.some((neighbor) => superSecretAdjacencyBlockers.has(neighbor.type))) {
      return;
    }

    if (adjacentRooms.length !== 1) {
      return;
    }

    const adjacentRoom = adjacentRooms[0];
    const adjacentDistance = distances.get(coordinateKey(adjacentRoom.x, adjacentRoom.y));
    const distanceFromStart = adjacentDistance === undefined ? null : adjacentDistance + 1;
    const shopComparison = shopDistance === null || distanceFromStart === null
      ? null
      : distanceFromStart >= shopDistance;
    const reasons = [
      'exactly one adjacent known non-red room',
      distanceReason(distanceFromStart),
      `${adjacentRoom.type} is treated as recorded map context, not an unsupported hard blocker`
    ];

    if (shopComparison !== null) {
      reasons.push(shopComparison ? 'at least as far as Shop' : 'closer than Shop');
    }

    candidates.push({
      type: 'super-secret',
      x,
      y,
      score: distanceFromStart ?? 1,
      tier: classifyCandidate(distanceFromStart),
      adjacentRoom,
      distanceFromStart,
      shopDistance,
      reasons
    });
  });

  return candidates.sort((a, b) =>
    b.score - a.score
    || a.y - b.y
    || a.x - b.x
  );
}
