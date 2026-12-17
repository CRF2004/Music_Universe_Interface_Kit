#!/usr/bin/env node

import { spawn } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const testRoots = ['src', 'scripts'].map(directory => path.join(repositoryRoot, directory));

async function findTests(directory) {
  const tests = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      tests.push(...(await findTests(absolutePath)));
    } else if (/\.test\.(ts|mjs)$/.test(entry.name)) {
      tests.push(absolutePath);
    }
  }
  return tests;
}

const tests = (await Promise.all(testRoots.map(findTests))).flat().sort();
if (tests.length === 0) {
  console.error('No test files found under src/ or scripts/.');
  process.exit(1);
}

const child = spawn(
  process.execPath,
  ['--import', 'tsx', '--test', ...tests],
  { cwd: repositoryRoot, stdio: 'inherit' },
);
child.on('exit', (code, signal) => {
  if (signal) {
    console.error(`Test runner stopped by ${signal}.`);
    process.exit(1);
  }
  process.exit(code ?? 1);
});
