import {
  TILE_TYPES,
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

    if (adjacentRooms.some((neighbor) => neighbor.type === TILE_TYPES.BOSS)) {
      return;
    }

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
