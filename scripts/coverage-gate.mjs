// Gate de cobertura: aplica os limites de .coverage-thresholds.json ao backend e à web.
// O backend é compilado antes porque os specs importam os .js gerados ao lado dos .ts.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const web = join(root, 'web');
const { thresholds, overrides } = JSON.parse(readFileSync(join(root, '.coverage-thresholds.json'), 'utf8'));

function limitsFor(values) {
  return ['lines', 'branches', 'functions', 'statements'].map((name) => {
    const value = values?.[name];
    if (typeof value !== 'number' || value < 0 || value > 100) {
      throw new Error(`.coverage-thresholds.json: limite inválido para ${name}: ${value}`);
    }
    return `--coverage.thresholds.${name}=${value}`;
  });
}

const backendLimits = limitsFor(thresholds);
const webLimits = limitsFor({ ...thresholds, ...overrides?.web });

function run(cwd, args) {
  return new Promise((resolve) => {
    let output = '';
    const child = spawn(process.execPath, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('error', (error) => resolve({ code: 1, output: `${output}${error.message}\n` }));
    child.on('close', (code) => resolve({ code: code ?? 1, output }));
  });
}

function coverage(cwd, include, exclude, limits) {
  return run(cwd, [
    join(cwd, 'node_modules/vitest/vitest.mjs'),
    'run',
    '--coverage',
    '--coverage.provider=v8',
    '--coverage.reporter=text',
    '--coverage.reporter=text-summary',
    `--coverage.include=${include}`,
    ...exclude.map((pattern) => `--coverage.exclude=${pattern}`),
    ...limits,
  ]);
}

async function backend() {
  const build = await run(root, [join(root, 'node_modules/typescript/bin/tsc')]);
  if (build.code !== 0) return build;
  return coverage(root, 'src/**/*.{ts,js}', ['src/generated/**', '**/*.spec.*', '**/*.d.ts'], backendLimits);
}

const results = await Promise.all([
  backend().then((result) => ({ name: 'backend', ...result })),
  coverage(web, 'src/**/*.{ts,tsx}', ['**/*.test.*', 'src/test/**', '**/*.d.ts'], webLimits)
    .then((result) => ({ name: 'web', ...result })),
]);

for (const { name, code, output } of results) {
  const readable = output.split('\n').filter((line) => !line.startsWith('{"level":')).join('\n');
  process.stdout.write(`\n=== ${name}: ${code === 0 ? 'OK' : 'FALHOU'} ===\n${readable}\n`);
}
process.exitCode = results.some(({ code }) => code !== 0) ? 1 : 0;
