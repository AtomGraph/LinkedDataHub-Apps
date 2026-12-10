// Take C of the Rebrickable plan, part 1, the transition and the end (rebrickable-vocab/SCRIPT.md): the data
// and who built it (W1-W4), the question the themes cannot answer (T1-T2), and the scheme's download menu (Z1).
// Every shot reads; nothing is written, so no restore. Shots open on their own document (a cut, not a route),
// except W4, which is a click on the set's Subject, and T2, a click on the breadcrumb: those two are routes
// the narration follows. --shots=W1,W2,W3,W4,T1,T2,Z1 picks some.
import { runScene, resolve, geometryFrom, sleep, until } from '../lib/harness.mjs';
import { ui } from '../lib/dom.mjs';
import { GEOMETRY_2X, zoom2x, focus, centre, load, easeScrollTo, easeScrollTop } from '../lib/supercut.mjs';

const opts = await resolve('/sets/6080-1/');
const { base, identity } = opts;
const ONLY = (process.argv.find((a) => a.startsWith('--shots=')) ?? '').slice(8).split(',').filter(Boolean);
const want = (id) => !ONLY.length || ONLY.includes(id);

const SET = opts.target; // King's Castle, 1984, 679 parts
const BRICK = `${base}/parts/3001/`; // Brick 2 x 4
const THEME = `${base}/taxonomies/themes/199/`; // Lion Knights, the set's subject, under Castle
const THEMES = `${base}/taxonomies/themes/`;
const SCHEME = `${base}/taxonomies/play-features/`;
const block = (page, about) => ui(page).locator(`div.block.ldh-block[about="${about}"]`).first();
const viewTitled = (page, title) => ui(page).locator('div.block.ldh-block[data-property]').filter({ has: page.locator(`h2:has-text("${title}")`) }).first();
const treeRow = (page, uri) => page.locator(`ul.concept-tree a.tree-link[title="${uri}"]`).first();

await runScene({
  id: 'rebrickable-take-c-part1', target: SET, warm: SET, identity,
  geometry: geometryFrom(opts, GEOMETRY_2X),
  async body({ page, cursor, marks }) {
    await zoom2x(page);

    // ── W1 · the front page ───────────────────────────────────────────────────────
    if (want('W1')) {
      await load(page, `${base}/`, '.ldh-pane.is-active div.block.ldh-block', 3000, { timeout: 180_000 });
      // the set photographs come from Rebrickable's CDN, slowly on a cold browser (27 of 79 in five seconds):
      // the shot waits for the first block's to be in before its first beat, so the cut never shows them landing
      await until(page.waitForFunction(() => { const imgs = [...document.querySelectorAll('.ldh-pane.is-active div.block.ldh-block img')].slice(0, 12); return imgs.length && imgs.every((i) => i.complete && i.naturalWidth > 0); }, null, { timeout: 90_000 }), 'the newest sets photographs');
      await sleep(800);
      const first = ui(page).locator('div.block.ldh-block').first();
      await marks.beat('W1-start', 'the Rebrickable dataspace: its front page', await focus(first));
      await sleep(3500);
      await marks.beat('W1-end', 'held on the front page', await focus(first));
    }

    // ── W2 · King's Castle: the box, then its parts ────────────────────────────────
    if (want('W2')) {
      await load(page, SET, `.ldh-pane.is-active div.block.ldh-block[about="${SET}#this"]`, 2500, { timeout: 180_000 });
      const set = block(page, `${SET}#this`);
      await until(set.locator('img').first().waitFor({ state: 'visible', timeout: 60_000 }), 'the box photograph');
      await sleep(1500);
      await marks.beat('W2-start', 'King\'s Castle, 1984: the box photograph', await focus(set));
      const parts = viewTitled(page, 'Parts');
      await until(parts.locator('li > a.card img').first().waitFor({ state: 'visible', timeout: 120_000 }), 'the parts grid');
      await easeScrollTo(parts, { ms: 2200, margin: 120 }); await sleep(1200);
      await marks.beat('W2-parts', 'its parts, every one in its colour with the quantity', await focus(parts));
      await easeScrollTo(parts.locator('li > a.card').nth(12), { ms: 2600, block: 'center' }); await sleep(1500);
      await marks.beat('W2-end', 'the grid scrolled: 679 parts', await focus(parts));
    }

    // ── W3 · a part: the 2×4 brick, and the colours it was made in ────────────────
    if (want('W3')) {
      await load(page, BRICK, `.ldh-pane.is-active div.block.ldh-block[about="${BRICK}#this"]`, 2500, { timeout: 180_000 });
      const brick = block(page, `${BRICK}#this`);
      await marks.beat('W3-start', 'the 2×4 brick\'s own page', await focus(brick));
      const colors = viewTitled(page, 'Colors');
      await until(colors.locator('img').first().waitFor({ state: 'visible', timeout: 120_000 }), 'the Colors photographs');
      await easeScrollTo(colors, { ms: 2200, margin: 120 }); await sleep(2500);
      await marks.beat('W3-end', 'Colors: the same brick in every colour it has been made in', await focus(colors));
    }

    // ── W4 · the set's subject: a theme, and the tree of themes beside it ─────────
    if (want('W4')) {
      await load(page, SET, `.ldh-pane.is-active div.block.ldh-block[about="${SET}#this"]`, 2500, { timeout: 180_000 });
      const set = block(page, `${SET}#this`);
      const subject = set.locator(`a[href="${THEME}#this"]`).first();
      await until(subject.waitFor({ state: 'visible', timeout: 60_000 }), 'the set\'s Subject');
      await easeScrollTo(subject, { ms: 1000, block: 'center' }); await sleep(500);
      await cursor.moveTo(...(await centre(subject)), { duration: 800 });
      await marks.beat('W4-start', 'the set\'s Subject: Lion Knights; pointer on it', await focus(set));
      await cursor.click(subject);
      await until(page.waitForURL((u) => u.href.startsWith(THEME), { timeout: 120_000 }), 'the theme page');
      await until(block(page, `${THEME}#this`).waitFor({ state: 'visible', timeout: 120_000 }), 'the theme\'s block');
      await until(treeRow(page, `${THEME}#this`).waitFor({ state: 'visible', timeout: 120_000 }), 'the theme in the tree');
      await sleep(2500);
      await marks.beat('W4-end', 'Lion Knights, under Castle, in the tree of themes', await focus(page.locator('ul.concept-tree').first(), block(page, `${THEME}#this`)));
    }

    // ── T1 · the tree, from Castle across to City and Space ───────────────────────
    if (want('T1')) {
      if (!want('W4')) {
        await load(page, THEME, `.ldh-pane.is-active div.block.ldh-block[about="${THEME}#this"]`, 2500, { timeout: 180_000 });
        await until(treeRow(page, `${THEME}#this`).waitFor({ state: 'visible', timeout: 120_000 }), 'the theme in the tree');
      }
      const tree = page.locator('ul.concept-tree').first();
      // the tree scrolls inside its own box, so a row is brought to that box's middle by easing the box's own
      // scrollTop and nothing else: scrollIntoView would drag the window along with it, and the pointer
      // and the row would part ways. The window is held at the top, where the column sits
      // The box may run past the bottom of the viewport, so the row is put at the middle of the part of
      // it that shows; and the tree keeps its own counsel about where it scrolls (it brings the active
      // concept in on its own), so the position is checked after settling and eased again if it moved
      const reveal = async (row, ms) => {
        for (let attempt = 0; attempt < 3; attempt++) {
          const moved = await row.evaluate((el, ms) => new Promise((done) => {
            let box = el.parentElement;
            while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
            if (!box) return done(0);
            const b = box.getBoundingClientRect();
            const visible = Math.min(b.bottom, window.innerHeight) - Math.max(b.top, 0);
            const want = Math.max(b.top, 0) + visible / 2;
            // rects come back in zoomed pixels under the 2× zoom, scrollTop stays in layout pixels
            const z = Number(document.documentElement.style.zoom || 1);
            const delta = (el.getBoundingClientRect().top + el.offsetHeight * z / 2 - want) / z;
            if (Math.abs(delta) < 24) return done(0);
            const from = box.scrollTop, t0 = performance.now();
            const step = (t) => {
              const k = Math.min(1, (t - t0) / ms);
              const e = k < 0.5 ? 2 * k * k : -1 + (4 - 2 * k) * k;
              box.scrollTop = from + delta * e;
              if (k < 1) requestAnimationFrame(step); else done(delta);
            };
            requestAnimationFrame(step);
          }), attempt ? 500 : ms);
          await sleep(500);
          if (!moved) break;
        }
      };
      await easeScrollTop(page, { ms: 800 }); await sleep(300);
      const castle = treeRow(page, `${THEMES}186/#this`);
      await reveal(castle, 1200);
      await marks.beat('T1-start', 'the tree: Castle, with the set\'s theme under it', await focus(tree));
      const city = treeRow(page, `${THEMES}52/#this`);
      await reveal(city, 1400);
      await sleep(1200);
      await marks.beat('T1-city', 'City', await focus(tree));
      const space = treeRow(page, `${THEMES}126/#this`);
      await reveal(space, 2600);
      await sleep(1500);
      await marks.beat('T1-end', 'Space: product lines, which is the one question the themes answer', await focus(tree));
    }

    // ── T2 · the breadcrumb, up to Taxonomies ────────────────────────────────────
    if (want('T2')) {
      if (!(want('W4') || want('T1'))) await load(page, THEME, `.ldh-pane.is-active div.block.ldh-block[about="${THEME}#this"]`, 2500, { timeout: 180_000 });
      const crumb = page.locator('.ldh-bc a.bc-pill').filter({ hasText: 'Taxonomies' }).first();
      await until(crumb.waitFor({ state: 'visible', timeout: 30_000 }), 'the Taxonomies crumb');
      await cursor.moveTo(...(await centre(crumb)), { duration: 900 }); await sleep(600);
      await marks.beat('T2-start', 'the breadcrumb; pointer on Taxonomies', await focus(page.locator('.ldh-bc').first()));
      await cursor.click(crumb);
      await until(page.waitForURL((u) => u.href.startsWith(`${base}/taxonomies/`) && !u.href.includes('/themes/'), { timeout: 120_000 }), 'the Taxonomies page');
      await until(ui(page).locator(`a[href^="${SCHEME}"]`).first().waitFor({ state: 'visible', timeout: 120_000 }), 'Play features among the taxonomies');
      await sleep(2000);
      await marks.beat('T2-end', 'Taxonomies: the themes, and room for one more', await focus(ui(page).locator('div.block.ldh-block').first()));
    }

    // ── Z1 · the scheme's download menu ──────────────────────────────────────────
    if (want('Z1')) {
      await load(page, SCHEME, `.ldh-pane.is-active div.block.ldh-block[about="${SCHEME}#this"]`, 2500, { timeout: 180_000 });
      const scheme = block(page, `${SCHEME}#this`);
      await marks.beat('Z1-start', 'Play features, written', await focus(scheme));
      // the page has two of these menus; the download one is told by its icon
      const wrap = page.locator('div.ldh-of-wrap').filter({ has: page.locator('button.drop-toggle .msi:text-is("download")') }).first();
      const toggle = wrap.locator('button.drop-toggle').first();
      await cursor.moveTo(...(await centre(toggle)), { duration: 900 }); await sleep(400);
      // the locator's click, not the cursor's: the cursor's synthetic events reach the page's outside-click
      // handler too, which closes the menu it just opened
      await toggle.click();
      const menu = wrap.locator('.ldh-of-menu').first();
      await until(menu.waitFor({ state: 'visible', timeout: 15_000 }), 'the download menu');
      const turtle = menu.locator('a.it').filter({ hasText: 'Turtle' }).first();
      await cursor.moveTo(...(await centre(turtle)), { duration: 700 }); await sleep(2000);
      await marks.beat('Z1-end', 'the download menu: RDF/XML, Turtle, JSON-LD - stored as SKOS, yours to take', await focus(wrap, scheme));
      await sleep(1500);
    }
    await marks.beat('end');
  },
});
