import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  candidateKey,
  formatCandidate,
  getTileFromPointer,
  parseGridData,
  serializeGrid,
  tileClass
} from '../src/ui.js';
import { TILE_TYPES, createGrid, setTile } from '../src/model.js';

const appRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const styles = readFileSync(join(appRoot, 'src', 'styles.css'), 'utf8');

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

test('formatCandidate escapes rendered candidate values', () => {
  const html = formatCandidate({
    x: '<img src=x onerror=alert(1)>',
    y: '7<script>alert(2)</script>',
    type: 'secret',
    tier: '<b>best</b>',
    score: '9"><svg onload=alert(3)>',
    reasons: [
      '<script>alert(4)</script>',
      'safe & sound'
    ]
  }, 0);

  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /7&lt;script&gt;alert\(2\)&lt;\/script&gt;/);
  assert.match(html, /&lt;b&gt;best&lt;\/b&gt;/);
  assert.match(html, /Score 9&quot;&gt;&lt;svg onload=alert\(3\)&gt;/);
  assert.match(html, /&lt;script&gt;alert\(4\)&lt;\/script&gt;/);
  assert.match(html, /safe &amp; sound/);
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<img/);
  assert.doesNotMatch(html, /<svg/);
});

test('getTileFromPointer hit-tests and returns the closest tile element', () => {
  const tile = { dataset: { x: '2', y: '3' } };
  const child = {
    closest(selector) {
      return selector === '[data-x]' ? tile : null;
    }
  };
  const documentLike = {
    elementFromPoint(x, y) {
      assert.equal(x, 20);
      assert.equal(y, 30);
      return child;
    }
  };

  assert.equal(getTileFromPointer(documentLike, 20, 30), tile);
});

test('getTileFromPointer returns null safely', () => {
  assert.equal(getTileFromPointer(null, 1, 2), null);
  assert.equal(getTileFromPointer({}, 1, 2), null);
  assert.equal(getTileFromPointer({ elementFromPoint: () => null }, 1, 2), null);
  assert.equal(getTileFromPointer({ elementFromPoint: () => ({}) }, 1, 2), null);
});

test('serializeGrid and parseGridData round-trip map state', () => {
  const grid = setTile(createGrid(), 6, 7, TILE_TYPES.RED);
  const parsed = parseGridData(serializeGrid(grid));

  assert.equal(parsed[7][6], TILE_TYPES.RED);
  assert.equal(parsed[0][0], TILE_TYPES.UNKNOWN);
  assert.notEqual(parsed, grid);
});

test('parseGridData accepts a raw grid array', () => {
  const grid = setTile(createGrid(), 3, 4, TILE_TYPES.NOT_RED);
  const parsed = parseGridData(JSON.stringify(grid));

  assert.equal(parsed[4][3], TILE_TYPES.NOT_RED);
});

test('parseGridData rejects invalid tile data', () => {
  const grid = createGrid();
  grid[0][0] = 'glitched';

  assert.throws(
    () => parseGridData(JSON.stringify({ grid })),
    /Unknown tile type/
  );
});

test('parseGridData rejects wrong-sized maps', () => {
  assert.throws(
    () => parseGridData(JSON.stringify({ grid: [[TILE_TYPES.UNKNOWN]] })),
    /13 by 13/
  );
});

test('start and shop rooms keep distinct requested colors', () => {
  assert.match(styles, /\.tile-start\s*\{[^}]*background:\s*#1f5a33;/s);
  assert.match(styles, /\.tile-shop\s*\{[^}]*background:\s*#70410f;/s);
  assert.doesNotMatch(styles, /\.tile-normal,\s*\.tile-start/s);
});
