// Final demo check: every view at 390 and 1440, every role in list and walk-through mode,
// journey drawer, swipe, play-through, presentation mode, footer, dashes, no discussion content, console errors.
// Usage: node scripts/demo-check.cjs [baseUrl]
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:4173/';
const roles = ['customer', 'contact-center', 'surveyor', 'tsm-gbd', 'dealer', 'contractor', 'ca', 'tqc', 'finance', 'dispatcher'];
const views = ['start', 'journey', 'how'];
const FOOT = 'PaintCraft end-to-end flow | Birla Opus CX | Draft for discussion, 23 Nov 2026';
// discussion content must not appear anywhere in the guide
const BANNED = /\b(G\d\d|OD\d\d)\b|\bgaps?\b|open decision|In system today|By phone, not recorded|Not happening today|Not reviewed on|Proposed dispatcher call|incident code|Show process issues/i;
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const w of [390, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 500 ? 844 : 900 }, hasTouch: w < 500 });
    const page = await ctx.newPage();
    page.on('console', (m) => m.type() === 'error' && errors.push(`${w} console: ${m.text()}`));
    page.on('pageerror', (e) => errors.push(`${w} pageerror: ${e.message}`));
    const checkPage = async (label) => {
      const r = await page.evaluate(
        ([foot, banned]) => {
          window.scrollTo(0, document.body.scrollHeight);
          const f = document.querySelector('footer');
          const bar = [...document.querySelectorAll('nav[aria-label="Main"]')].find((n) => getComputedStyle(n).position === 'fixed' && n.offsetParent !== null);
          const covered = f && bar ? f.getBoundingClientRect().bottom > bar.getBoundingClientRect().top + 1 : false;
          window.scrollTo(0, 0);
          return {
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            footer: document.body.innerText.includes(foot),
            covered,
            dash: /[–—]/.test(document.body.innerText),
            banned: (document.body.innerText.match(new RegExp(banned, 'i')) || [])[0] || null,
          };
        },
        [FOOT, BANNED.source],
      );
      if (r.overflow > 0) errors.push(`${w} ${label}: overflow ${r.overflow}px`);
      if (!r.footer) errors.push(`${w} ${label}: footer missing`);
      if (r.covered) errors.push(`${w} ${label}: bottom bar covers the footer`);
      if (r.dash) errors.push(`${w} ${label}: em or en dash in UI`);
      if (r.banned) errors.push(`${w} ${label}: discussion content visible ("${r.banned}")`);
    };
    for (const v of views) {
      await page.goto(base + '#' + v);
      await page.waitForTimeout(250);
      await checkPage(v);
    }
    // removed views land on Start
    await page.goto(base + '#gaps');
    await page.waitForTimeout(250);
    if (!(await page.evaluate(() => location.hash === '#start'))) errors.push(`${w} #gaps did not redirect to #start`);

    for (const r of roles) {
      await page.goto(base + `#role-${r}`);
      await page.waitForTimeout(200);
      await checkPage(`role-${r}`);
      const first = page.locator('main ol button[aria-expanded]').first();
      await first.click();
      await page.waitForTimeout(150);
      if (!(await page.locator('text=Before you').count())) errors.push(`${w} role-${r}: step did not expand`);
      // walk through
      await page.getByRole('tab', { name: 'Walk through' }).click();
      await page.waitForTimeout(150);
      await checkPage(`role-${r} walk`);
      const total = Number(((await page.locator('main').innerText()).match(/Step 1 of (\d+)/) || [])[1]);
      if (!total) errors.push(`${w} role-${r}: walk-through did not start at step 1`);
      else if (total > 1) {
        await page.getByRole('button', { name: /Next step/ }).click();
        await page.waitForTimeout(150);
        if (!(await page.locator('main').innerText()).includes(`Step 2 of ${total}`)) errors.push(`${w} role-${r}: Next step did not move`);
      }
    }

    // swipe on the walk-through card (phone)
    if (w < 500) {
      await page.goto(base + '#role-customer?mode=walk');
      await page.waitForTimeout(250);
      const box = await page.locator('section[aria-label="Walk through your steps"] .rounded-2xl').first().boundingBox();
      await page.evaluate(({ x, y }) => {
        const el = document.elementFromPoint(x, y);
        const t = (cx) => new Touch({ identifier: 1, target: el, clientX: cx, clientY: y });
        el.dispatchEvent(new TouchEvent('touchstart', { touches: [t(x + 120)], bubbles: true }));
        el.dispatchEvent(new TouchEvent('touchend', { changedTouches: [t(x - 60)], bubbles: true }));
      }, { x: box.x + box.width / 2 - 60, y: box.y + 60 });
      await page.waitForTimeout(250);
      if (!(await page.locator('main').innerText()).includes('Step 2 of')) errors.push('swipe did not move the walk-through');
      // bottom bar search
      await page.getByRole('button', { name: 'Search' }).click();
      await page.waitForTimeout(150);
      await page.fill('#pc-search-m', 'OTP');
      await page.waitForTimeout(150);
      if (!(await page.locator('#pc-search-m-results li').count())) errors.push('phone search shows no results');
      await page.keyboard.press('Escape');
    }

    // step drawer
    await page.goto(base + '#journey?stage=S');
    await page.waitForTimeout(250);
    await page.locator('main button[aria-label*="Open details"]').first().click();
    await page.waitForTimeout(250);
    if (!(await page.locator('[aria-label="Step details"]').count())) errors.push(`${w} drawer did not open`);
    await checkPage('journey drawer');
    await page.keyboard.press('Escape');

    if (w === 1440) {
      await page.goto(base + '#journey?stage=L');
      await page.waitForTimeout(200);
      await page.getByRole('button', { name: /Play journey/ }).click();
      await page.waitForTimeout(2500 * 11 + 1500);
      const txt = await page.locator('main').innerText();
      if (!txt.includes('Stage 12 of 12')) errors.push('play journey did not reach the last stage');
      await page.goto(base + '#start');
      await page.waitForTimeout(200);
      await page.keyboard.press('p');
      for (let i = 0; i < 19; i++) {
        await page.waitForTimeout(200);
        await checkPage(`present frame ${i + 1}`);
        await page.keyboard.press('ArrowRight');
      }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      if (await page.evaluate(() => document.documentElement.classList.contains('present'))) errors.push('presentation did not exit on Esc');
    }
    await ctx.close();
  }
  await browser.close();
  console.log(errors.length ? 'FAIL\n' + errors.join('\n') : 'Demo check passed: zero console errors, no overflow, footer everywhere, no dashes, no discussion content.');
  process.exit(errors.length ? 1 : 0);
})();
