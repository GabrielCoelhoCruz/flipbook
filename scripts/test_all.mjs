/* Everything `npm test` runs: the player, the tools and the included examples. Suites are independent, so four run
   at a time. A failing suite prints its whole output and fails the run. */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), browser = process.argv.slice(2), scratch = await mkdtemp(join(tmpdir(), 'lesson-all-'));
const node = (script, ...parameters) => new Promise(done => {
  const child = spawn(process.execPath, [join(root, 'scripts', script), ...parameters, ...(script === 'pack.mjs' ? [] : browser)], { cwd: root });
  let output = ''; child.stdout.on('data', d => { output += d; }); child.stderr.on('data', d => { output += d; });
  child.on('close', code => done({ code, output }));
});
// Steps of a suite depend on each other; the first failure ends it.
const packed = join(scratch, 'packed.html'), shots = join(scratch, 'qa');
const example = path => join(root, 'examples', path);
const suites = {
  kit: [['test_kit.mjs']], player: [['test_player.mjs']], view: [['test_view.mjs']], checker: [['test_check.mjs']], review: [['test_review.mjs']],
  tools: [['pack.mjs', example('mechanism.html'), '--out', packed], ['capture.mjs', packed, '--out', shots], ['audit.mjs', packed, '--capture', join(shots, 'manifest.json'), '--out', join(scratch, 'audit.json')], ['test_tools.mjs', packed, '--capture', join(shots, 'manifest.json')]],
  'example mechanism': [['check.mjs', example('mechanism.html')]], 'example flow': [['check.mjs', example('flow.html')]], 'example object': [['check.mjs', example('object.html')]], 'example dns': [['check.mjs', example('dns/lesson.html')]]
};
const queue = Object.entries(suites), failed = [];
try {
  const environment = await node('check_env.mjs');
  if (environment.code) { console.error(environment.output); process.exitCode = 1; }
  else await Promise.all(Array.from({ length: 4 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, steps] = next, started = Date.now(); let result;
      for (const step of steps) { result = await node(...step); if (result.code) { failed.push(name); console.error(`FAIL ${name}: ${step[0]}\n${result.output}`); break; } }
      if (!result.code) console.log(`ok   ${name} (${((Date.now() - started) / 1000).toFixed(0)} s) ${result.output.trim().split('\n').pop().slice(0, 160)}`);
    }
  }));
} finally { await rm(scratch, { recursive: true, force: true }); }
if (failed.length) { console.error(`Failed: ${failed.join(', ')}`); process.exitCode = 1; }
