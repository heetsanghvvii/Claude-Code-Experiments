// Screenshot views at phone and desktop widths and report console errors.
// Usage: node scripts/shots.cjs [baseUrl] [outDir] [hash ...]
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:4173/';
const out = process.argv[3] || 'screenshots';
const hashes = process.argv.slice(4);
const widths = [390, 1440];
(async () => {
  const fs = require('fs');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const errors = [];
  for (const w of widths) {
    const page = await browser.newPage({ viewport: { width: w, height: w < 500 ? 844 : 900 }, reducedMotion: 'reduce' });
    page.on('console', (m) => m.type() === 'error' && errors.push(`${w} ${m.text()}`));
    page.on('pageerror', (e) => errors.push(`${w} ${e.message}`));
    for (const h of hashes) {
      await page.goto(base + '#' + h);
      await page.waitForTimeout(900);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (overflow > 0) errors.push(`${w} #${h} page overflows by ${overflow}px`);
      await page.screenshot({ path: `${out}/${w}-${h.replace(/[^a-z0-9-]/gi, '_')}.png`, fullPage: true });
    }
    await page.close();
  }
  await browser.close();
  console.log(errors.length ? errors.join('\n') : 'no console errors, no overflow');
})();
