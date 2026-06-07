import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  DEFAULT_HOST,
  SERVER_ROOT,
  getPath,
  isServeableFile
} from '../scripts/serve.mjs';

const appRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const repoRoot = dirname(appRoot);
const serveScript = join(appRoot, 'scripts', 'serve.mjs');

test('rejects encoded traversal to sibling paths sharing root prefix', () => {
  assert.equal(getPath('/..%2fSecret%20Room%20FInder-other/file.txt'), null);
});

test('directory requests are not serveable files', () => {
  assert.equal(isServeableFile(join(SERVER_ROOT, 'src')), false);
});

test('malformed percent encoding is treated as an invalid path', () => {
  assert.doesNotThrow(() => getPath('/%E0%A4%A'));
  assert.equal(getPath('/%E0%A4%A'), null);
});

test('default host only binds localhost', () => {
  assert.equal(DEFAULT_HOST, '127.0.0.1');
});

test('server root is derived from script location instead of process cwd', () => {
  const result = spawnSync(process.execPath, [
    '--input-type=module',
    '-e',
    [
      `const module = await import(${JSON.stringify(pathToFileURL(serveScript).href)});`,
      'process.stdout.write(module.SERVER_ROOT);'
    ].join('\n')
  ], {
    cwd: repoRoot,
    encoding: 'utf8'
  });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, appRoot);
});
