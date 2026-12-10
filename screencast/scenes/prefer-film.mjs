// The PREFER film, in one take (prefer/SCRIPT.md).
//
// Opens on the demo/prefer home page: the intro, the competency question from the PREFER paper, the
// productivity chart and the table of rates that answer it. Then the data behind them: the Li et al.
// experiment, one of its runs with its process variables, and the run form PREFER derives, opened from
// the experiment's own list and closed without saving. It ends on the home page's gaps section.
//
// Read-only: the form is closed, nothing is written. Light, 2×. Every shot has a <id>-start and <id>-end
// beat, held apart for at least the shot's narration line, read from tracks/prefer/voice.json (run
// `node overview/voice.mjs prefer/SCRIPT.md` first), so the cutter never has to stretch a shot.
//
// Two takes, so that the owner's editing controls are on screen only where the shot needs the owner: the
// anonymous take records every shot but P7, and the owner's `form` take records P7 alone, since only an
// agent who can write is offered the Create button.
//
//   make scene SCENE=prefer-film FLAGS=--anonymous
//   make scene SCENE=prefer-film FLAGS="--take form"
import fs from 'node:fs/promises';
import path from 'node:path';
import { runScene, resolve, geometryFrom, sleep, until, TRACKS } from '../lib/harness.mjs';
import { ui } from '../lib/dom.mjs';
import { GEOMETRY_2X, zoom2x, focus, load, easeScrollTo, easeScrollTop } from '../lib/supercut.mjs';

const opts = await resolve('/');
const { base, identity } = opts;
const HOME = `${base}/`;
const EXPERIMENT = `${base}/experiments/li-2020-tyrosine/`;
const RUN = 'GHLTYR-168 fed-batch, 5 L';

// a shot holds for its line plus a breath either side
const voice = JSON.parse(await fs.readFile(path.join(TRACKS, 'prefer', 'voice.json'), 'utf8'));
const line = Object.fromEntries(voice.map((l) => [l.id, l.seconds]));
const hold = async (id, spent = 0) => sleep(Math.max(0, (line[id] + 1.6) * 1000 - spent));

const formOnly = opts.take === 'form';
if (formOnly && opts.anonymous) throw new Error('the form take needs the owner: drop --anonymous');

await runScene({
  id: 'prefer-film', target: HOME, warm: HOME, identity,
  geometry: geometryFrom(opts, GEOMETRY_2X),
  async body({ page, cursor, marks }) {
    await zoom2x(page);
    const block = (text) => ui(page).locator('.ldh-block').filter({ hasText: text }).first();
    const timed = async (fn) => { const t0 = Date.now(); await fn(); return Date.now() - t0; };

    // the home page and the data: the anonymous take
    if (!formOnly) {
      await load(page, HOME, '.ldh-pane.is-active .ldh-block', 3000);
      await until(page.waitForFunction(() => document.querySelectorAll('.ldh-pane.is-active svg rect, .ldh-pane.is-active canvas').length > 0, null, { timeout: 40_000 }), 'the productivity chart');
      await cursor.moveTo(1500, 1300, { duration: 400 });
      await sleep(1200);

      // ── P1 · the dataspace, and what it is built on ─────────────────────────────
      const intro = block('Precision fermentation with PREFER');
      await marks.beat('P1-start', 'the home page: title and intro', await focus(intro.locator('h2, p').first()));
      await hold('P1');
      await marks.beat('P1-end');

      // ── P2 · the six runs ───────────────────────────────────────────────────────
      const data = intro.locator('p').nth(1);
      await marks.beat('P2-start', 'the intro: two published runs, four sample ones', await focus(data));
      await hold('P2');
      await marks.beat('P2-end');

      // ── P3 · the competency question ────────────────────────────────────────────
      const question = block('The competency question');
      const s3 = await timed(() => easeScrollTo(question, { ms: 1600, margin: 140 }));
      await marks.beat('P3-start', 'the question, quoted from the paper', await focus(question.locator('blockquote')));
      await hold('P3', s3);
      await marks.beat('P3-end');

      // ── P4 · the chart that answers it ──────────────────────────────────────────
      const chart = block('L-tyrosine productivity by run');
      const s4 = await timed(() => easeScrollTo(chart, { ms: 1600, margin: 120 }));
      await marks.beat('P4-start', 'productivity by run', await focus(chart));
      await hold('P4', s4);
      await marks.beat('P4-end');

      // ── P5 · all the rates ──────────────────────────────────────────────────────
      const table = block('All rates for tyrosine runs');
      const s5 = await timed(() => easeScrollTo(table, { ms: 1600, margin: 120 }));
      await marks.beat('P5-start', 'every rate, by bioreactor', await focus(table));
      await hold('P5', s5);
      await marks.beat('P5-end');

      // ── P6 · an experiment and one of its runs ──────────────────────────────────
      await load(page, EXPERIMENT, '.ldh-pane.is-active .ldh-block[data-for-class]', 2500);
      const runs = ui(page).locator('.ldh-block[data-for-class]').filter({ hasText: 'Runs in this experiment' }).first();
      await marks.beat('P6-start', 'the Li et al. experiment and its runs', await focus(runs));
      const t6 = Date.now();
      await sleep(2200);
      const runLink = runs.locator('a').filter({ hasText: new RegExp(`^\\s*${RUN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).first();
      if (!(await runLink.count())) throw new Error(`P6: no link to ${RUN}`);
      await cursor.click(runLink);
      await page.waitForLoadState('load').catch(() => {});
      const variables = ui(page).locator('.ldh-block[data-for-class], .ldh-block').filter({ hasText: 'Process variables' }).first();
      await until(variables.waitFor({ state: 'visible', timeout: 30_000 }), 'the run\'s process variables');
      await sleep(1500);
      await marks.beat('P6-run', `${RUN}: its properties`);
      await sleep(2000);
      await easeScrollTo(variables, { ms: 1600, margin: 140 });
      await marks.beat('P6-variables', 'the process variables calculated for the run', await focus(variables));
      await hold('P6', Date.now() - t6);
      await marks.beat('P6-end');
    }

    // the form: the owner's take
    if (!opts.anonymous) {
      // ── P7 · the run form PREFER derives, opened and closed ─────────────────────
      await load(page, EXPERIMENT, '.ldh-pane.is-active .ldh-block[data-for-class]', 2000);
      const list = ui(page).locator('.ldh-block[data-for-class]').filter({ hasText: 'Runs in this experiment' }).first();
      await marks.beat('P7-start', 'the experiment\'s own list of runs, with Create', await focus(list));
      const t7 = Date.now();
      await sleep(1500);
      const createBtn = list.locator('button.add-instance').first();
      await until(createBtn.waitFor({ state: 'visible', timeout: 20_000 }), 'Create on the runs list');
      await cursor.click(createBtn);
      const modal = ui(page).locator('.modal-constructor, .ac-modal').last();
      await until(modal.waitFor({ state: 'visible', timeout: 15_000 }), 'the run form');
      await sleep(1200);
      const fields = (await modal.locator('.ldh-prop-group').allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim().slice(0, 40));
      await marks.beat('P7-form', `the run form: ${fields.join(' | ')}`, await focus(modal));
      await hold('P7', Date.now() - t7);
      await page.keyboard.press('Escape');
      const closed = await modal.waitFor({ state: 'hidden', timeout: 4000 }).then(() => true, () => false);
      if (!closed) {
        const close = modal.locator('button.btn-close, button.close, button').filter({ hasText: /Close|Cancel|×/ }).first();
        if (await close.count()) await cursor.click(close);
        await until(modal.waitFor({ state: 'hidden', timeout: 8000 }), 'the run form, closed without saving');
      }
      await sleep(800);
      await marks.beat('P7-end', 'the form closed, nothing saved');
    }

    // the gaps and the closing frame: the anonymous take
    if (!formOnly) {
      // ── P8 · what PREFER does not say yet ───────────────────────────────────────
      await load(page, HOME, '.ldh-pane.is-active .ldh-block', 2500);
      const gaps = block('What the question needed that PREFER does not say');
      const s8 = await timed(() => easeScrollTo(gaps, { ms: 2200, margin: 120 }));
      await marks.beat('P8-start', 'the gaps', await focus(gaps));
      await hold('P8', s8);
      await marks.beat('P8-end');

      // ── Z1 · back to the top, under the closing card ────────────────────────────
      await easeScrollTop(page, { ms: 1800 });
      await sleep(1500);
      await marks.beat('Z1', 'the home page again, for the closing card');
      await sleep(2000);
    }

    await marks.beat('end');
  },
});
