// Focused workshop runner, using the same real scene and touch inputs as the full suite.
const { chromium } = require('playwright-core');
const { serve } = require('./polish_check');
const { once } = require('events');
const path = require('path');
(async () => {
  const server = serve(process.env.LP_POLISH_ROOT||path.resolve(__dirname, '..'), 0); await once(server, 'listening');
  let browser;
  try {
    require("./testlock.js").acquire("workshop_test");
    browser = await chromium.launch({ executablePath: process.env.CHROME_HEADLESS_SHELL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const results = [];
    const newPage = async (w, h) => {
      const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: !process.argv.includes('--desktop-context') });
      page.on('pageerror', e => { console.error(e); results.push(false); });
      page.on('console', m => { if (m.type() === 'error') { console.error(m.text()); results.push(false); } });
      await page.addInitScript('window.requestAnimationFrame=()=>0;localStorage.clear();');
      await page.goto(`http://127.0.0.1:${server.address().port}/cockpit/`); await page.waitForFunction(() => window.__lp);
      return { page };
    };
    await require(process.argv.includes('--framing')?'./eject_framing_checks':process.argv.includes('--finish')?'./toyfinish_checks':process.argv.includes('--offline')?'./workshop_offline_check':process.argv.includes('--robot-behavior')?'./robot_checks':process.argv.includes('--behavior')?'./workshop_checks':process.argv.includes('--robot')?'./robot_play_checks':process.argv.includes('--garden')?'./garden_play_checks':'./workshop_play_checks')({ newPage, airport: process.argv.includes('--california')?1:0, viewports:process.argv.includes('--phone')?[[390,844]]:undefined, shots: path.resolve(__dirname, '../qa-screenshots'), check: (name, ok, details) => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${details || ''}`); } });
    console.log(`${results.filter(Boolean).length}/${results.length} checks passed`);
    if (results.some(v => !v)) process.exitCode = 1;
  } finally { if (browser) await browser.close(); await new Promise(r => server.close(r)); }
})().catch(e => { console.error(e); process.exitCode = 1; });
