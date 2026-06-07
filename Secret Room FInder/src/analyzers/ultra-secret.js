import {
  TILE_TYPES,
  ULTRA_RED_PATH_BLOCKERS,
  coordinateKey,
  forEachCell,
  isKnownNonRedRoom,
  orthogonalNeighbors
} from '../model.js';

const ultraRedPathBlockers = new Set(ULTRA_RED_PATH_BLOCKERS);

function hasPossiblePathBlocker(grid, path, candidate) {
  return orthogonalNeighbors(grid, path.x, path.y).some((neighbor) => {
    if (neighbor.x === candidate.x && neighbor.y === candidate.y) {
      return false;
    }

    return ultraRedPathBlockers.has(neighbor.type);
  });
}

function countKnownConnections(grid, path, candidate) {
  const connected = new Set();

  for (const neighbor of orthogonalNeighbors(grid, path.x, path.y)) {
    if (neighbor.x === candidate.x && neighbor.y === candidate.y) {
      continue;
    }

    if (isKnownNonRedRoom(neighbor.type)) {
      connected.add(coordinateKey(neighbor.x, neighbor.y));
    }
  }

  return connected.size;
}

function classifyPath(grid, path, candidate) {
  if (path.type === TILE_TYPES.RED) {
    return {
      kind: 'known-red',
      x: path.x,
      y: path.y,
      connections: countKnownConnections(grid, path, candidate)
    };
  }

  if (path.type === TILE_TYPES.UNKNOWN) {
    if (hasPossiblePathBlocker(grid, path, candidate)) {
      return {
        kind: 'blocked-by-rule',
        x: path.x,
        y: path.y,
        connections: 0
      };
    }

    return {
      kind: 'possible-red',
      x: path.x,
      y: path.y,
      connections: countKnownConnections(grid, path, candidate)
    };
  }

  if (path.type === TILE_TYPES.NOT_RED) {
    return {
      kind: 'not-red',
      x: path.x,
      y: path.y,
      connections: 0
    };
  }

  return {
    kind: 'occupied-or-blocked',
    x: path.x,
    y: path.y,
    connections: 0
  };
}

function tierFor(candidate) {
  if (candidate.knownRedPaths > 0) {
    return 'known-red';
  }

  if (candidate.possibleRedPaths >= 3) {
    return 'strong-possible';
  }

  if (candidate.possibleRedPaths > 0) {
    return 'possible';
  }

  return 'none';
}

export function findUltraSecretCandidates(grid) {
  const candidates = [];

  forEachCell(grid, (type, x, y) => {
    if (type !== TILE_TYPES.UNKNOWN) {
      return;
    }

    const candidate = { x, y };
    const paths = orthogonalNeighbors(grid, x, y)
      .map((path) => classifyPath(grid, path, candidate));

    const knownRed = paths.filter((path) => path.kind === 'known-red');
    const possibleRed = paths.filter((path) => path.kind === 'possible-red');

    if (knownRed.length === 0 && possibleRed.length === 0) {
      return;
    }

    const knownConnections = knownRed.reduce((sum, path) => sum + path.connections, 0);
    const possibleConnections = possibleRed.reduce((sum, path) => sum + path.connections, 0);
    const score = knownRed.length * 10 + knownConnections * 3 + possibleRed.length + possibleConnections;

    const result = {
      type: 'ultra-secret',
      x,
      y,
      score,
      tier: 'none',
      knownRedPaths: knownRed.length,
      possibleRedPaths: possibleRed.length,
      knownConnections,
      possibleConnections,
      paths,
      reasons: []
    };

    result.tier = tierFor(result);
    result.reasons = [
      `${result.knownRedPaths} known red path${result.knownRedPaths === 1 ? '' : 's'}`,
      `${result.possibleRedPaths} possible red path${result.possibleRedPaths === 1 ? '' : 's'}`,
      'not-red and blocked tiles are treated as negative evidence without assigning a cause'
    ];

    candidates.push(result);
  });

  return candidates.sort((a, b) => b.score - a.score || a.y - b.y || a.x - b.x);
}
