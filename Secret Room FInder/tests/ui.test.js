import test from 'node:test';
import assert from 'node:assert/strict';

import { candidateKey, formatCandidate, tileClass } from '../src/ui.js';

test('tileClass returns base and typed tile classes', () => {
  assert.equal(tileClass('not-red'), 'tile tile-not-red');
});

test('candidateKey returns comma-separated coordinates', () => {
  assert.equal(candidateKey({ x: 4, y: 7 }), '4,7');
});

test('formatCandidate includes rank, coordinates, tier, score, and reasons', () => {
  const html = formatCandidate({
    x: 6,
    y: 5,
    type: 'secret',
    tier: 'best',
    score: 3,
    reasons: [
      '3 adjacent known rooms',
      'not adjacent to boss'
    ]
  }, 1);

  assert.match(html, /2\. \(6, 5\)/);
  assert.match(html, /best/);
  assert.match(html, /Score 3/);
  assert.match(html, /3 adjacent known rooms/);
  assert.match(html, /not adjacent to boss/);
});
