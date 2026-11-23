// Final demo check: every view at 390 and 1440, roles with issues off and on,
// random tag clicks, journey play-through, presentation mode, footer, dashes, console errors.
// Usage: node scripts/demo-check.cjs [baseUrl]
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:4173/';
const roles = ['customer', 'contact-center', 'surveyor', 'tsm-gbd', 'dealer', 'contractor', 'ca', 'tqc', 'finance', 'dispatcher'];
const views = ['start', 'overview', 'journey', 'cutaway', 'gaps', 'decisions', 'rules', 'contractors', 'dispatcher', 'how'];
const FOOT = 'PaintCraft end-to-end flow | Birla Opus CX | Draft for discussion, 23 Nov 2026';
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const w of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width: w, height: w < 500 ? 844 : 900 } });
    page.on('console', (m) => m.type() === 'error' && errors.push(`${w} console: ${m.text()}`));
    page.on('pageerror', (e) => errors.push(`${w} pageerror: ${e.message}`));
    const checkPage = async (label) => {
      const r = await page.evaluate((foot) => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        footer: document.body.innerText.includes(foot),
        dash: /[\u2013\u2014]/.test(document.body.innerText),
      }), FOOT);
      if (r.overflow > 0) errors.push(`${w} ${label}: overflow ${r.overflow}px`);
      if (!r.footer) errors.push(`${w} ${label}: footer missing`);
      if (r.dash) errors.push(`${w} ${label}: em or en dash in UI`);
    };
    for (const v of views) {
      await page.goto(base + '#' + v);
      await page.waitForTimeout(250);
      await checkPage(v);
    }
    for (const r of roles) {
      for (const iss of ['0', '1']) {
        await page.goto(base + `#role-${r}?issues=${iss}`);
        await page.waitForTimeout(200);
        await checkPage(`role-${r} issues=${iss}`);
        if (iss === '0') {
          const leak = await page.evaluate(() => /\b(G\d\d|OD\d\d)\b/.test(document.querySelector('main').innerText));
          if (leak) errors.push(`${w} role-${r}: IDs visible at level 1`);
          const first = page.locator('main ol button[aria-expanded]').first();
          await first.click();
          await page.waitForTimeout(100);
          if (!(await page.locator('text=Before you').count())) errors.push(`${w} role-${r}: step did not expand`);
        }
      }
    }
    // 10 random tag clicks
    await page.goto(base + '#gaps');
    await page.waitForTimeout(200);
    for (const v of ['overview', 'journey?stage=E', 'journey?stage=A']) {
      await page.goto(base + '#' + v);
      await page.waitForTimeout(250);
      const tags = page.locator('main button[aria-controls][aria-expanded]');
      const n = await tags.count();
      for (let i = 0; i < Math.min(4, n); i++) {
        const t = tags.nth(Math.floor(Math.random() * n));
        await t.scrollIntoViewIfNeeded();
        await t.click();
        await page.waitForTimeout(80);
        if (!(await page.locator('[role="dialog"]').count())) errors.push(`${w} ${v}: tag popover did not open`);
        await page.keyboard.press('Escape');
      }
    }
    // step drawer
    await page.goto(base + '#journey?stage=S');
    await page.waitForTimeout(250);
    await page.locator('main button[aria-label*="Open details"]').first().click();
    await page.waitForTimeout(250);
    if (!(await page.locator('[aria-label="Step details"]').count())) errors.push(`${w} drawer did not open`);
    await page.keyboard.press('Escape');
    if (w === 1440) {
      // play journey end to end (fast check of the timer)
      await page.goto(base + '#journey?stage=L');
      await page.waitForTimeout(200);
      await page.getByRole('button', { name: /Play journey/ }).click();
      await page.waitForTimeout(2500 * 11 + 1500);
      const txt = await page.locator('main').innerText();
      if (!txt.includes('Stage 12 of 12')) errors.push('play journey did not reach the last stage');
      // presentation mode
      await page.goto(base + '#start');
      await page.waitForTimeout(200);
      await page.keyboard.press('p');
      for (let i = 0; i < 25; i++) {
        await page.waitForTimeout(200);
        await checkPage(`present frame ${i + 1}`);
        await page.keyboard.press('ArrowRight');
      }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      if (await page.evaluate(() => document.documentElement.classList.contains('present'))) errors.push('presentation did not exit on Esc');
    }
    await page.close();
  }
  await browser.close();
  console.log(errors.length ? 'FAIL\n' + errors.join('\n') : 'Demo check passed: zero console errors, no overflow, footer everywhere, no dashes.');
  process.exit(errors.length ? 1 : 0);
})();
