// Design-drift guard for the greige CAD design: computed styles of key elements vs. a committed baseline.
// Usage: node tools/stylecheck.mjs index.html --record   (record baseline after an intended design change)
//        node tools/stylecheck.mjs index.html            (compare)
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from './node_modules/playwright/index.mjs';
import { startServer } from './serve.mjs';

const args = process.argv.slice(2);
const record = args.includes('--record');
const pagePath = args.find((a) => !a.startsWith('--'));
if (!pagePath) {
  console.error('usage: node tools/stylecheck.mjs <pagePath> [--record]');
  process.exit(2);
}
const root = path.resolve(import.meta.dirname, '..');
const BASELINE = path.join(import.meta.dirname, 'style-baseline.json');
const FREEZE_CSS =
  '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}#heroCanvas{visibility:hidden!important}html{scroll-behavior:auto!important}';

const BTN = ['paddingTop', 'paddingLeft', 'borderTopLeftRadius', 'color', 'backgroundColor', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'textTransform'];
const KEYS = [
  { key: 'navPill', sel: 'nav[aria-label="Hauptnavigation"]', props: ['backgroundColor', 'borderTopLeftRadius', 'paddingTop', 'paddingLeft', 'borderTopColor'] },
  { key: 'h1', sel: 'h1', props: ['fontFamily', 'fontSize', 'lineHeight', 'fontWeight', 'color', 'letterSpacing'] },
  { key: 'h1Accent', sel: 'h1 span', props: ['fontStyle', 'fontWeight', 'color'] },
  { key: 'heroBadge', sel: '#top .font-mono.rounded-full', props: ['paddingTop', 'paddingLeft', 'borderTopLeftRadius', 'backgroundColor', 'borderTopColor', 'fontFamily'] },
  { key: 'spectrumBox', sel: '#top .greige-glass', props: ['borderTopLeftRadius', 'paddingTop', 'backgroundColor', 'borderTopColor'] },
  { key: 'portraitCard', sel: '#profil .bg-anthracite', props: ['borderTopLeftRadius', 'paddingTop', 'backgroundColor', 'color'] },
  { key: 'serviceH3', sel: '#leistungen h3', props: ['fontFamily', 'fontSize', 'fontWeight', 'color', 'lineHeight'] },
  { key: 'sectionH2', sel: '#leistungen h2', props: ['fontFamily', 'fontSize', 'fontWeight', 'color', 'letterSpacing'] },
  { key: 'kicker', sel: '#leistungen span.font-mono', props: ['fontFamily', 'fontSize', 'letterSpacing', 'textTransform', 'color'] },
  { key: 'btnPrimary', sel: '#wp-load', props: BTN },
  { key: 'btnSubmit', sel: '#contact-form button[type="submit"]', props: BTN },
  { key: 'input', sel: '#f-name', props: ['backgroundColor', 'borderTopColor', 'borderTopLeftRadius', 'fontSize', 'color'] },
  { key: 'footer', sel: 'footer', props: ['backgroundColor', 'borderTopColor', 'borderTopWidth', 'paddingTop', 'fontSize', 'color', 'fontFamily'] },
  { key: 'body', sel: 'body', props: ['backgroundColor', 'color', 'fontFamily'] },
];

const server = await startServer(root);
const browser = await chromium.launch({ channel: 'chrome' });
const actual = {};
try {
  const url = `http://127.0.0.1:${server.port}/` + pagePath.replace(/^\/+/, '');
  for (const w of [1440, 375]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: FREEZE_CSS });
    for (const k of KEYS) {
      if (k.vw && !k.vw.includes(w)) continue;
      actual[`${k.key}@${w}`] = await page.evaluate(
        ({ sel, props }) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const cs = getComputedStyle(el);
          return Object.fromEntries(props.map((p) => [p, cs[p]]));
        },
        { sel: k.sel, props: k.props },
      );
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.close();
}

if (record) {
  fs.mkdirSync(path.dirname(BASELINE), { recursive: true });
  fs.writeFileSync(BASELINE, JSON.stringify(actual, null, 2) + '\n');
  console.log(`recorded ${Object.keys(actual).length} keys -> ${path.relative(root, BASELINE)}`);
  process.exit(0);
}
if (!fs.existsSync(BASELINE)) {
  console.error('baseline missing: run with --record first');
  process.exit(2);
}
const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
let fail = 0;
for (const [id, exp] of Object.entries(base)) {
  const act = actual[id];
  if (!act) {
    console.log(`FAIL styles ${id} element missing`);
    fail++;
    continue;
  }
  if (!exp) {
    console.log(`FAIL styles ${id} baseline element was missing`);
    fail++;
    continue;
  }
  const diffs = Object.keys(exp).filter((p) => exp[p] !== act[p]);
  if (diffs.length) {
    fail++;
    for (const p of diffs) console.log(`FAIL styles ${id} ${p}: ${exp[p]} != ${act[p]}`);
  } else console.log(`PASS styles ${id}`);
}
process.exit(fail ? 1 : 0);
