/**
 * Bots section in a real browser: list, filters, detail page (3D preview, capabilities,
 * add-ons, tutorials, my robots), compare, one-click add-ons in the workspace,
 * responsive layouts and accessibility basics. Screenshots: docs/testing/phase-11/bots/.
 */
import { mkdirSync } from 'node:fs';
import { assert, createSuite, launch, startServer } from './helpers.mjs';

const SHOTS = 'docs/testing/phase-11/bots';
mkdirSync(SHOTS, { recursive: true });
const suite = createSuite('bots');
const step = (name, fn) => suite.step(name, fn);
const server = await startServer(4204);
const BASE = server.url;
let ok = false;

try {
  const browser = await launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  suite.watch(page);
  console.log('\nBots\n');
  const shot = (name) => page.screenshot({ path: `${SHOTS}/${name}.png` });
  const nav = () => page.getByRole('navigation', { name: 'Main' });
  const projects = async () => JSON.parse((await page.evaluate(() => localStorage.getItem('arai.projects.v1'))) ?? '{"state":{"projects":{}}}').state.projects;

  await step('Sidebar has Bots; the list shows all five bots', async () => {
    await page.goto(BASE);
    await nav().getByRole('link', { name: 'Bots' }).click();
    await page.getByRole('heading', { name: 'Bots', level: 1 }).waitFor();
    assert((await page.getByTestId('bot-card').count()) === 5, `cards: ${await page.getByTestId('bot-card').count()}`);
    await shot('01-bots-list');
  });

  await step('Filters: type, real hardware and search', async () => {
    await page.getByTestId('bots-type').selectOption('legged');
    assert((await page.getByTestId('bot-card').count()) === 1, 'legged filter');
    await page.getByTestId('bots-type').selectOption('all');
    await page.getByTestId('bots-hardware').check();
    assert((await page.getByTestId('bot-card').getAttribute('data-bot')) === 'explorer-bot', 'hardware filter');
    await page.getByTestId('bots-hardware').uncheck();
    await page.getByTestId('bots-search').fill('drone');
    assert((await page.getByTestId('bot-card').count()) === 1, 'search');
    await page.getByTestId('bots-search').fill('');
  });

  await step('Explorer Bot page: purpose, 3D preview, specs, can and cannot do, hardware status, add-ons, tutorials', async () => {
    await page.getByRole('link', { name: 'Explorer Bot: view details' }).click();
    await page.getByTestId('bot-detail').waitFor();
    for (const id of ['purpose', 'specs', 'can', 'cannot', 'addons', 'tutorials', 'mine']) await page.getByTestId(`bot-section-${id}`).waitFor();
    await page.getByTestId('bot-preview').locator('canvas').waitFor({ timeout: 15000 });
    assert((await page.getByTestId('bot-hardware').locator('[data-status]').getAttribute('data-status')) === 'hardware-deployment', 'hardware status');
    assert((await page.getByTestId('bot-hardware').textContent()).includes('simulated device only'), 'hardware caveat');
    assert((await page.getByTestId('bot-cannot').textContent()).includes('Follow a line'), 'cannot list');
    assert((await page.getByTestId('bot-tutorials').locator('li').count()) === 5, 'five tutorials');
    await page.waitForTimeout(800);
    await shot('02-explorer-bot-detail');
  });

  await step('Explorer Bot: "Standard sensors" add-on on a new robot reports honestly that they are already there', async () => {
    await page.getByTestId('addon-standard-sensors').click();
    await page.getByTestId('addon-dialog').waitFor();
    await page.getByTestId('addon-apply-new').click();
    await page.getByTestId('workspace').waitFor();
    await page.getByTestId('addon-notice').waitFor({ timeout: 15000 });
    assert((await page.getByTestId('addon-notice').getAttribute('data-ok')) === 'false', 'should not succeed');
    assert((await page.getByTestId('addon-notice').textContent()).includes('already there'), await page.getByTestId('addon-notice').textContent());
    assert(!page.url().includes('addon='), 'add-on parameter not removed');
  });

  await step('Humanoid page states it cannot walk; Joint actuators add-on poses the joints in the workspace', async () => {
    await page.goto(`${BASE}/bots/humanoid-robot`);
    await page.getByTestId('bot-detail').waitFor();
    assert((await page.getByTestId('bot-cannot').textContent()).includes('Walk or balance'), 'walk limitation');
    assert((await page.getByTestId('bot-section-tutorials').textContent()).includes('No guided tutorial'), 'no tutorial note');
    const before = Object.keys(await projects()).length;
    await page.getByTestId('addon-joint-actuators').click();
    await page.getByTestId('addon-apply-new').click();
    await page.getByTestId('workspace').waitFor();
    await page.getByTestId('addon-notice').waitFor({ timeout: 15000 });
    assert((await page.getByTestId('addon-notice').getAttribute('data-ok')) === 'true', await page.getByTestId('addon-notice').textContent());
    assert((await page.getByTestId('addon-notice').textContent()).includes('Left Shoulder'), 'actuators');
    assert(Object.keys(await projects()).length === before + 1, 'new project');
    await page.getByTestId('save-state').getByText(/Unsaved/).waitFor();
    await shot('03-addon-applied-in-workspace');
    await page.getByTestId('save').click();
    await page.getByTestId('save-state').getByText(/Saved/).waitFor();
  });

  await step('Add-on on an EXISTING robot: the head camera becomes a working camera; My robots lists it', async () => {
    await page.goto(`${BASE}/bots/humanoid-robot`);
    await page.getByTestId('bot-mine').getByRole('link').first().waitFor();
    await page.getByTestId('addon-camera').click();
    await page.getByTestId('addon-project').waitFor();
    await page.getByTestId('addon-apply-existing').click();
    await page.getByTestId('addon-notice').waitFor({ timeout: 15000 });
    assert((await page.getByTestId('addon-notice').getAttribute('data-ok')) === 'true', await page.getByTestId('addon-notice').textContent());
    await page.getByTestId('save').click();
    const saved = Object.values(await projects()).find((p) => p.templateId === 'humanoid');
    assert(saved.sensors.some((s) => s.type === 'camera'), 'camera not saved');
    assert(saved.actuators.length === 7, `actuators saved: ${saved.actuators.length}`);
  });

  await step('Compare bots side by side', async () => {
    await page.goto(`${BASE}/bots/compare?a=explorer-bot`);
    await page.getByTestId('compare-table').waitFor();
    await page.getByTestId('compare-b').selectOption('quadcopter-drone');
    const text = await page.getByTestId('compare-table').textContent();
    assert(text.includes('Quadcopter Drone') && text.includes('Fly'), 'compare content');
    await shot('04-compare');
  });

  await step('Tutorials section starts a tutorial from the bot page', async () => {
    await page.goto(`${BASE}/bots/robotic-arm`);
    await page.getByTestId('bot-tutorial-pick-and-place-arm').click();
    await page.getByTestId('start-tutorial-dialog').waitFor();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByTestId('bot-section-addons').getByText('Joint actuators').waitFor();
  });

  await step('Responsive: list, detail and compare at 1024, 768 and 375 px without horizontal overflow', async () => {
    for (const width of [1024, 768, 375]) {
      await page.setViewportSize({ width, height: 900 });
      for (const [name, path] of [['list', '/bots'], ['detail', '/bots/explorer-bot'], ['compare', '/bots/compare']]) {
        await page.goto(`${BASE}${path}`);
        await page.locator('h1').first().waitFor();
        await page.waitForTimeout(200);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert(overflow <= 1, `${name} at ${width}px overflows by ${overflow}px`);
        if (width === 375) await shot(`responsive-375-${name}`);
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  await step('Accessibility: one h1, named buttons and links, labeled controls', async () => {
    for (const path of ['/bots', '/bots/quadcopter-drone', '/bots/compare']) {
      await page.goto(`${BASE}${path}`);
      await page.locator('h1').first().waitFor();
      const r = await page.evaluate(() => {
        const visible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
        const unnamed = [...document.querySelectorAll('button, a[href]')].filter((el) => visible(el) && !(el.getAttribute('aria-label') || el.textContent.trim() || el.getAttribute('title'))).length;
        const unlabeled = [...document.querySelectorAll('input, select, textarea')].filter((el) => visible(el) && !(el.getAttribute('aria-label') || (el.id && document.querySelector(`label[for="${el.id}"]`)) || el.closest('label'))).length;
        return { h1: document.querySelectorAll('h1').length, unnamed, unlabeled };
      });
      assert(r.h1 === 1 && r.unnamed === 0 && r.unlabeled === 0, `${path}: ${JSON.stringify(r)}`);
    }
  });

  await step('No browser console errors', async () => {
    assert(suite.consoleErrors.length === 0, `console errors: ${suite.consoleErrors.slice(0, 3).join(' | ')}`);
  });

  await browser.close();
  ok = suite.summary();
} catch (error) {
  console.error(error);
} finally {
  server.stop();
}
process.exit(ok ? 0 : 1);
