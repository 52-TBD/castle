// api/openapi.yaml must list the routes the reference receiver serves, and its $refs must resolve.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
const openapi = read('api/openapi.yaml');

test('openapi.yaml lists exactly the routes the receiver serves', () => {
  const served = [...read('packages/sim/src/receiver.mjs').matchAll(/case '([A-Z]+) \/crp\/v1(\/[^']*)'/g)].map(([, method, path]) => `${method} ${path}`);
  const documented = [];
  let path;
  for (const line of openapi.slice(openapi.indexOf('\npaths:'), openapi.indexOf('\ncomponents:')).split('\n')) {
    path = /^ {2}(\/\S*):$/.exec(line)?.[1] ?? path;
    const method = /^ {4}(get|post|put|patch|delete):$/.exec(line)?.[1];
    if (method) documented.push(`${method.toUpperCase()} ${path}`);
  }
  assert.ok(served.length > 0);
  assert.deepEqual(documented.sort(), served.sort());
});

test('openapi.yaml only refers to definitions that exist', () => {
  const { $defs } = JSON.parse(read('packages/contracts/schema/crp-v1.schema.json'));
  const names = [...openapi.matchAll(/crp-v1\.schema\.json#\/\$defs\/(\w+)/g)].map((m) => m[1]);
  assert.ok(names.length > 0);
  for (const name of names) assert.ok($defs[name], `${name} is not in the schema`);
});
