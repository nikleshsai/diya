import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, 'vercel-dist');

function run(cmd, cwd) {
  console.log(`\n> ${cmd} (in ${path.relative(rootDir, cwd) || '.'})`);
  execSync(cmd, { cwd, stdio: 'inherit' });
}

fs.rmSync(outDir, { recursive: true, force: true });

run('npm install --prefix frontend && npm run --prefix frontend build', rootDir);
run('npm install --prefix admin && npm run --prefix admin build', rootDir);

fs.cpSync(path.join(rootDir, 'frontend', 'dist'), outDir, { recursive: true });
fs.cpSync(path.join(rootDir, 'admin', 'dist'), path.join(outDir, 'admin'), {
  recursive: true,
});

console.log(`\nCombined Vercel output ready at ${outDir}`);
