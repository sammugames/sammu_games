#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const requiredFiles = ['server.js', 'multi_servers.js'];
for (const relativePath of requiredFiles) {
  const fullPath = path.join(root, relativePath);
  assert.ok(fs.existsSync(fullPath), `Missing required server file: ${relativePath}`);
  const check = spawnSync(process.execPath, ['--check', fullPath], { encoding: 'utf8' });
  assert.equal(check.status, 0, `JavaScript syntax check failed for ${relativePath}:\n${check.stderr || check.stdout}`);
  process.stdout.write(`✓ syntax: ${relativePath}\n`);
}

for (const dependency of ['express', 'socket.io', 'three']) {
  assert.ok(pkg.dependencies && pkg.dependencies[dependency], `Required dependency is missing: ${dependency}`);
}

const dependencyNames = Object.keys(pkg.dependencies || {}).map(name => name.toLowerCase());
const cloudDatabasePackages = dependencyNames.filter(name =>
  /^(firebase|supabase|mongoose|prisma)(-|$)/.test(name) || /^@(supabase|prisma)\//.test(name)
);
assert.deepEqual(cloudDatabasePackages, [], 'Cloud database/ORM dependency found; this project is configured to run database-free.');
process.stdout.write('✓ required runtime dependencies present\n');
process.stdout.write('✓ no Firebase, Supabase, or database ORM dependency\n');
process.stdout.write('Sammu Games smoke checks passed.\n');
