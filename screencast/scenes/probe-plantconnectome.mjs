// Probe for the PlantConnectome film (plantconnectome/SCRIPT.md): the blocks and links on the route the
// anonymous take walks — the home page, the FLC network page its intro links to, FLC's gene page and one
// statement. Prints what it saw; asserts nothing.
//
//   node scenes/probe-plantconnectome.mjs --base https://plantconnectome.localhost:4443 --anonymous --no-video
import { runScene, resolve, geometryFrom, sleep } from '../lib/harness.mjs';
import { ui } from '../lib/dom.mjs';
import { GEOMETRY_2X, zoom2x, load } from '../lib/supercut.mjs';
import { graphState } from '../lib/graph.mjs';

const opts = await resolve('/');
const { base, identity } = opts;
const HOME = `${base}/`;

const blocks = async (page) => ui(page).locator('.ldh-block').evaluateAll((els) => els.map((e) => ({
  head: (e.querySelector('h1, h2, h3, .ttl')?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 80),
  cls: e.className, forClass: e.getAttribute('data-for-class'),
  svg: e.querySelectorAll('svg').length, canvas: e.querySelectorAll('canvas').length,
  rows: e.querySelectorAll('tbody tr').length,
})));
const links = async (loc) => loc.locator('a[href]').evaluateAll((els) => els.slice(0, 40).map((a) => `${a.textContent.replace(/\s+/g, ' ').trim().slice(0, 50)} → ${a.getAttribute('href')}`));

await runScene({
  id: 'probe-plantconnectome', target: HOME, warm: HOME, identity,
  geometry: geometryFrom(opts, GEOMETRY_2X),
  async body({ page }) {
    await zoom2x(page);
    if (!process.argv.includes('--pages')) {
    await load(page, HOME, '.ldh-pane.is-active .ldh-block', 4000);
    await sleep(8000);
    console.log('HOME blocks', JSON.stringify(await blocks(page), null, 1));
    const intro = ui(page).locator('.ldh-block').first();
    console.log('HOME intro links', await links(intro));

    const net = intro.locator('a').filter({ hasText: /network/i }).first();
    console.log('network link', await net.count(), await net.getAttribute('href').catch(() => null));
    if (await net.count()) {
      await net.click();
      await page.waitForLoadState('load').catch(() => {});
      await sleep(12000);
      console.log('NET url', page.url());
      console.log('NET blocks', JSON.stringify(await blocks(page), null, 1));
      console.log('NET graph', JSON.stringify(await graphState(page)).slice(0, 1500));
      const first = ui(page).locator('.ldh-block').first();
      console.log('NET intro links', await links(first));
      const table = ui(page).locator('.ldh-block').filter({ has: page.locator('tbody tr') }).first();
      console.log('NET table head', await table.locator('thead th').allTextContents().catch(() => []));
      console.log('NET table first rows', (await table.locator('tbody tr').allTextContents().catch(() => [])).slice(0, 3).map((t) => t.replace(/\s+/g, ' ').trim().slice(0, 200)));
      console.log('NET table row links', (await links(table.locator('tbody tr').first())));
    }
    }

    for (const url of [`${base}/entities/gene-identifier/AT5G10140/`, `${base}/papers/23667042/`]) {
      await load(page, url, '.ldh-pane.is-active .ldh-block', 4000);
      await sleep(8000);
      console.log('PAGE', page.url());
      console.log(JSON.stringify(await blocks(page)));
      const main = ui(page).locator('.ldh-block').first();
      console.log('text', (await main.textContent()).replace(/\s+/g, ' ').trim().slice(0, 900));
      console.log('chat buttons', await page.locator('button.ldh-chat-open').count());
      const st = page.locator('[id="s856775"], [about$="#s856775"]').first();
      if (await st.count()) console.log('STATEMENT', (await st.textContent()).replace(/\s+/g, ' ').trim().slice(0, 1200));
    }
  },
});
