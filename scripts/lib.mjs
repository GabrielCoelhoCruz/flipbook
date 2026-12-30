import { availableParallelism, freemem } from 'node:os';
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
const require = createRequire(import.meta.url);
export function dependency(name) {
  const paths = [process.env.LESSON_NODE_MODULES, process.cwd(), dirname(fileURLToPath(import.meta.url))].filter(Boolean);
  try { return require(require.resolve(name, { paths })); }
  catch { throw new Error(`Dependency ${name} not found. Set LESSON_NODE_MODULES to an existing node_modules directory or install it in your work/tooling directory.`); }
}
export function args(argv = process.argv.slice(2)) {
  const result = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--') && argv[i].includes('=')) {
      const [key, ...rest] = argv[i].slice(2).split('=');
      result[key] = rest.join('=');
    } else if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      result[key] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    } else result._.push(argv[i]);
  }
  return result;
}
export const hash = data => createHash('sha256').update(data).digest('hex');
export async function sourceHash(file) { return hash(await readFile(file)); }
// Identity of a capture: the view, the files and every image in it. An approval given to one never fits another.
export const fingerprint = m => hash(JSON.stringify([m.view, m.dependencies, m.frames.map(f => [f.viewport, f.state, f.imageHash])]));
export function positive(value, name) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new Error(`${name} must be positive`);
  return number;
}
// The share of pixels that differ between two pictures of the same size. Edge smoothing varies a little between runs.
export async function difference(first, second) {
  const sharp = dependency('sharp'), [a, b] = await Promise.all([first, second].map(png => sharp(png).raw().toBuffer({ resolveWithObject: true })));
  if (a.data.length !== b.data.length) return 1;
  let differing = 0; for (let p = 0; p < b.data.length; p += a.info.channels) if (Math.abs(a.data[p] - b.data[p]) + Math.abs(a.data[p + 1] - b.data[p + 1]) + Math.abs(a.data[p + 2] - b.data[p + 2]) > 24) differing++;
  return differing / (a.info.width * a.info.height);
}
// How many pages to open at once: a page takes a core and some hundreds of MB, and other work may be using the machine.
export const pages = most => Math.max(1, Math.min(most, Math.floor(availableParallelism() / 2), Math.floor(freemem() / 2 ** 30)));
export async function launch(options = {}) {
  const { chromium } = dependency('playwright');
  return chromium.launch({ headless: true, ...(options.channel ? { channel: String(options.channel) } : {}), args: ['--force-color-profile=srgb', '--allow-file-access-from-files'] });
}
// The view is always pinned (first language and light unless asked), so results do not depend on this machine.
export async function openLesson(browser, file, viewport = { width: 1440, height: 900 }, { lang, theme = 'light', scale = 1 } = {}) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale });
  const errors = [], external = [], files = new Set();
  page.on('request', request => { if (request.url().startsWith('file:')) files.add(fileURLToPath(new URL(request.url()))); });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('requestfailed', request => errors.push(`Request failed: ${request.url().slice(0, 160)}`));
  await page.route(/^https?:\/\//, route => { external.push(route.request().url()); return route.abort(); });
  // A lesson that throws while being created never becomes ready: fail with its reason, not with a timeout.
  const crashed = new Promise((_, reject) => page.once('pageerror', reject)); crashed.catch(() => {});
  try {
    await page.goto(pathToFileURL(resolve(file)).href);
    await Promise.race([crashed, page.waitForFunction(() => window.lesson?.ready === true || window.lesson?.error, null, { timeout: 30000 })]);
    await page.evaluate(({ lang, theme }) => {
      if (window.lesson.error) throw new Error(window.lesson.error);
      window.lesson.setTheme(theme); window.lesson.setLang(lang || window.lesson.getView().langs[0]);
    }, { lang, theme });
  } catch (error) { await page.close(); throw error; }
  return { page, errors, external, files };
}
// The states a step must be reviewed in. A screen opts out of the default one when its defaults cannot reach the
// step (a quiz without an answer); an audit case may name the only steps it applies to.
export const scenarios = (slide, step) => [...(slide.auditDefault ? [{ id: 'default', inputs: {} }] : []), ...slide.auditCases].filter(s => !s.steps || s.steps.includes(step.id));
export function isMain(url) { return !!process.argv[1] && fileURLToPath(url) === resolve(process.argv[1]); }
