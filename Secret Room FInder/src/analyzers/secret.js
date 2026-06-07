import {
  SECRET_ADJACENCY_BLOCKERS,
  forEachCell,
  isKnownNonRedRoom,
  isSecretCandidateState,
  orthogonalNeighbors
} from '../model.js';

const secretAdjacencyBlockers = new Set(SECRET_ADJACENCY_BLOCKERS);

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
    const blocker = neighbors.find((neighbor) => secretAdjacencyBlockers.has(neighbor.type));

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
