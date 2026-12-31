// The PlantConnectome film (plantconnectome/SCRIPT.md).
//
// Opens on the plantconnectome home page: the intro, the species chart and the loci chart, with FLC the
// second most-studied locus (P1–P3). Then the evidence, every page reached by a click: the intro's "FLC
// network" link to its table of FLC's statements (P4), the network page's FLC link to the gene page (P5), and
// one of FLC's statements, in its paper's document with the section it came from (P6). The answer is the
// assistant's, asked on FLC's page (A1–A4).
//
// Every shot has a <id>-start and <id>-end beat, held apart for at least the shot's narration line, read
// from tracks/plantconnectome/voice.json (`node overview/voice.mjs plantconnectome/SCRIPT.md` first); a
// line not synthesised yet is held for its words at 2.6 a second, so a dry run needs no voice.
//
// Two takes. The anonymous take records P1–P6 and Z1 and writes nothing. The owner's `assistant` take
// records A1–A4, since only an agent who can write is offered the Assistant; its question writes a chat
// block into FLC's own document (#chat-…, and the Object block that places it), which is removed by PATCH
// before the next take; the take never deletes a document. A live model answers, so the beats assert the card's states and never its
// text; A3's numbers are read from the take's marks into the script before the voice is synthesised. The
// model's wait is not filmed into the cut: A1-asked marks where it begins and A2-start where the plan has
// arrived, and the cut joins the two with a hard cut.
//
//   make scene SCENE=plantconnectome-film BASE=https://plantconnectome.localhost:4443 FLAGS=--anonymous
//   make scene SCENE=plantconnectome-film BASE=https://plantconnectome.localhost:4443 FLAGS="--take assistant"
import fs from 'node:fs/promises';
import path from 'node:path';
import { runScene, resolve, geometryFrom, sleep, until, TRACKS } from '../lib/harness.mjs';
import { ui } from '../lib/dom.mjs';
import { GEOMETRY_2X, zoom2x, focus, centre, load, easeScrollTo, easeScrollTop } from '../lib/supercut.mjs';

const opts = await resolve('/');
const { base, identity } = opts;
const HOME = `${base}/`;
const FLC = `${base}/entities/gene-identifier/AT5G10140/`;
const QUESTION = 'Which genes does this gene repress, and in how many papers each?';
const MODEL = 600_000;

// a shot holds for its line plus a breath either side
const voice = JSON.parse(await fs.readFile(path.join(TRACKS, 'plantconnectome', 'voice.json'), 'utf8'));
const line = Object.fromEntries(voice.map((l) => [l.id, l.seconds ?? l.spoken.split(/\s+/).length / 2.6]));
const hold = async (id, spent = 0) => sleep(Math.max(0, (line[id] + 1.6) * 1000 - spent));

const assistantTake = opts.take === 'assistant';
if (assistantTake && opts.anonymous) throw new Error('the assistant take needs the owner: drop --anonymous');
if (!assistantTake && !opts.anonymous) throw new Error('P1–P6 are the anonymous take: pass --anonymous, or --take assistant');

let chatUri = null;

await runScene({
  id: 'plantconnectome-film', target: assistantTake ? FLC : HOME, warm: assistantTake ? FLC : HOME, identity,
  geometry: geometryFrom(opts, GEOMETRY_2X),
  async body({ page, cursor, type, marks }) {
    await zoom2x(page);
    const block = (title) => ui(page).locator('.ldh-block:not(.is-embedded)').filter({ has: page.locator('h2, h3, .ttl').filter({ hasText: title }) }).first();
    const timed = async (fn) => { const t0 = Date.now(); await fn(); return Date.now() - t0; };
    const clickTo = async (link, ready, what) => {
      await cursor.click(link);
      await page.waitForLoadState('load').catch(() => {});
      await until(ready.waitFor({ state: 'visible', timeout: 60_000 }), what);
    };

    if (!assistantTake) {
      await load(page, HOME, '.ldh-pane.is-active .ldh-block', 3000);
      const loci = block('Most-studied Arabidopsis loci');
      await until(loci.locator('svg text').filter({ hasText: 'AT5G10140' }).first().waitFor({ timeout: 90_000 }), 'the loci chart');
      await cursor.moveTo(1500, 1300, { duration: 400 });
      await sleep(1200);

      // ── P1 · the dataspace and its size ─────────────────────────────────────────
      const intro = ui(page).locator('.ldh-block').filter({ has: page.locator('a', { hasText: 'FLC network' }) }).first();
      await marks.beat('P1-start', 'the home page: title and intro', await focus(intro.locator('p.lead')));
      await hold('P1');
      await marks.beat('P1-end');

      // ── P2 · species and loci ───────────────────────────────────────────────────
      const species = block('Statements per species');
      const s2 = await timed(() => easeScrollTo(species, { ms: 1600, margin: 120 }));
      await marks.beat('P2-start', 'statements per species', await focus(species));
      const t2 = Date.now();
      await sleep(Math.max(1500, (line.P2 * 1000 - s2) / 2));
      await easeScrollTo(loci, { ms: 1600, margin: 120 });
      await marks.beat('P2-loci', 'the most-studied Arabidopsis loci', await focus(loci));
      await hold('P2', s2 + Date.now() - t2);
      await marks.beat('P2-end');

      // ── P3 · FLC, the second bar ────────────────────────────────────────────────
      const label = loci.locator('svg text').filter({ hasText: 'AT5G10140' }).first();
      await marks.beat('P3-start', 'the loci chart', await focus(loci));
      // an SVG child's box comes back already zoomed under the 2× CSS zoom, where an HTML element's does not
      const zoom = await page.evaluate(() => Number(getComputedStyle(document.documentElement).zoom) || 1);
      const s3 = await timed(async () => { await cursor.moveTo(...(await centre(label)).map((v) => v / zoom), { duration: 900 }); await sleep(600); });
      await marks.beat('P3-flc', 'the pointer on AT5G10140, the second bar', await focus(loci));
      await hold('P3', s3);
      await marks.beat('P3-end');

      // ── P4 · FLC's statements, as a table ───────────────────────────────────────
      const s4 = await timed(() => easeScrollTop(page, { ms: 1600 }));
      const network = intro.locator('a', { hasText: 'FLC network' });
      await cursor.moveTo(...(await centre(network)), { duration: 700 });
      const table = block('FLC statements');
      await clickTo(network, table.locator('tbody tr').first(), 'the FLC statements table');
      await sleep(2500);
      const t4 = Date.now();
      await easeScrollTo(table, { ms: 2200, margin: 120 });
      await marks.beat('P4-start', `the statements table: ${await table.locator('tbody tr').count()} rows`, await focus(table));
      await hold('P4', s4 + Date.now() - t4);
      await marks.beat('P4-end');

      // ── P5 · FLC's own page ─────────────────────────────────────────────────────
      const s5 = await timed(() => easeScrollTop(page, { ms: 1600 }));
      const gene = ui(page).locator('.ldh-block a', { hasText: 'FLOWERING LOCUS C' }).first();
      await cursor.moveTo(...(await centre(gene)), { duration: 700 });
      const props = ui(page).locator('.ldh-block').filter({ hasText: 'AT5G10140' }).first();
      await clickTo(gene, props, 'FLC\'s gene page');
      await sleep(2500);
      await marks.beat('P5-start', `FLC's page: ${(await props.textContent()).replace(/\s+/g, ' ').trim().slice(0, 160)}`, await focus(props));
      await hold('P5', s5);
      await marks.beat('P5-end');

      // ── P6 · one statement, with its paper and section ──────────────────────────
      const statements = ui(page).locator('.ldh-block').filter({ has: page.locator('h2, h3, .ttl').filter({ hasText: 'Statements with this as subject' }) }).first();
      await until(statements.locator('tbody tr').first().waitFor({ timeout: 60_000 }), 'FLC\'s statements');
      const s6 = await timed(() => easeScrollTo(statements, { ms: 1600, margin: 140 }));
      const row = statements.locator('tbody tr').filter({ hasText: 'represses' }).first();
      const statement = row.locator('a').first();
      const href = await statement.getAttribute('href');
      const fragment = href.split('#')[1];
      await cursor.moveTo(...(await centre(statement)), { duration: 700 });
      const inPaper = ui(page).locator(`[id="${fragment}"], [about$="#${fragment}"]`).first();
      await clickTo(statement, inPaper, 'the statement in its paper\'s document');
      // the paper's other blocks finish drawing above the statement and push it down: settle, then scroll to it again
      await sleep(4000);
      await easeScrollTo(inPaper, { ms: 1400, margin: 160 });
      await sleep(1500);
      await easeScrollTo(inPaper, { ms: 600, margin: 160 });
      await sleep(800);
      await marks.beat('P6-start', `the statement ${href}: ${(await inPaper.textContent()).replace(/\s+/g, ' ').trim().slice(0, 200)}`, await focus(inPaper));
      await hold('P6', s6);
      await marks.beat('P6-end');

      // ── Z1 · the home page again, under the closing card ────────────────────────
      await load(page, HOME, '.ldh-pane.is-active .ldh-block', 3000);
      await sleep(2000);
      await marks.beat('Z1', 'the home page again, for the closing card');
      await sleep(2000);
    } else {
      // ── A1 · the question, asked on FLC's page ──────────────────────────────────
      await load(page, FLC, '.ldh-pane.is-active .ldh-block', 3000);
      if (await page.locator('.ldh-chat').count()) throw new Error('A1: FLC\'s page already holds a chat block; remove it before the take');
      const open = page.locator('button.ldh-chat-open').filter({ visible: true }).first();
      await until(open.waitFor({ state: 'visible', timeout: 30_000 }), 'the Assistant button');
      await cursor.moveTo(...(await centre(open)), { duration: 700 });
      await marks.beat('A1-start', 'FLC\'s page; the pointer on the Assistant');
      await cursor.click(open);
      const chat = () => page.locator(chatUri ? `.ldh-chat[data-chat="${chatUri}"]` : '.ldh-chat').last();
      await until(chat().waitFor({ state: 'visible', timeout: 15_000 }), 'the chat block');
      chatUri = await chat().getAttribute('data-chat');
      const composer = chat().locator('form.ldh-chat-composer textarea');
      await cursor.moveTo(...(await centre(composer)), { duration: 500 });
      await type(composer, QUESTION);
      await sleep(400);
      await page.keyboard.press('Enter');
      const turn = chat().locator('.ldh-chat-turn').filter({ hasText: QUESTION }).last();
      await until(turn.waitFor({ state: 'visible', timeout: 10_000 }), 'the question in the log');
      await easeScrollTo(turn, { ms: 1000, margin: 220 });
      await sleep(600);
      await marks.beat('A1-asked', `asked: ${QUESTION}`, await focus(chat()));
      const asked = Date.now();

      // ── A2 · the plan, run ──────────────────────────────────────────────────────
      const card = () => chat().locator('.ldh-chat-log > .ldh-chat-plan').last();
      await until(card().locator('.ldh-chat-step').first().waitFor({ state: 'visible', timeout: MODEL }), 'the plan\'s steps');
      await sleep(500);
      await marks.beat('A2-start', `the plan arrived after ${((Date.now() - asked) / 1000).toFixed(0)} s: its steps`, await focus(card()));
      await until(card().locator('.ldh-chat-answer').filter({ hasText: /\S/ }).waitFor({ timeout: MODEL }), 'the answer');
      if (await card().locator('.ldh-chat-step.is-failed').count()) throw new Error('A2: a step failed');
      await marks.beat('A2-run', `answered ${((Date.now() - asked) / 1000).toFixed(0)} s after asking`, await focus(card()));
      const trace = card().locator('details.ldh-chat-trace > summary');
      if (await trace.count()) {
        await easeScrollTo(trace, { ms: 1000, block: 'center' });
        await cursor.click(trace);
        await sleep(2000);
      }
      await marks.beat('A2-end', `the plan: ${(await card().locator('.ldh-chat-step .op').allTextContents()).map((o) => o.trim()).join(', ')}`, await focus(card()));
      await hold('A2');
      if (await trace.count()) { await cursor.click(trace); await sleep(600); }

      // ── A3 · the answer and its table ───────────────────────────────────────────
      const answer = card().locator('.ldh-chat-answer');
      await easeScrollTo(answer, { ms: 1200, margin: 200 });
      await sleep(500);
      const rows = (await card().locator('table tbody tr').allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim()).slice(0, 8);
      await marks.beat('A3-start', `the answer: ${(await answer.textContent()).replace(/\s+/g, ' ').trim().slice(0, 300)} | rows: ${rows.join(' / ')}`, await focus(answer));
      const t3 = Date.now();
      const result = card().locator('.ldh-chat-result-block').first();
      if (await result.count()) {
        await sleep(2000);
        await easeScrollTo(result, { ms: 1600, margin: 160 });
        await marks.beat('A3-table', 'the repressed genes and their paper counts', await focus(result));
      }
      await hold('A3', Date.now() - t3);
      await marks.beat('A3-end');

      // ── A4 · the conversation, a block of FLC's page ────────────────────────────
      await marks.beat('A4-start', 'the page reloaded');
      await page.reload({ waitUntil: 'load' });
      const stored = page.locator(`.ldh-chat[data-chat="${chatUri}"]`);
      await until(stored.locator('.ldh-chat-turn').first().waitFor({ state: 'visible', timeout: 90_000 }), 'the stored chat block');
      await sleep(1500);
      await easeScrollTo(stored, { ms: 1600, margin: 200 });
      await sleep(1000);
      await marks.beat('A4-chat', 'the chat block on FLC\'s page, drawn from the store', await focus(stored));
      await hold('A4');
      await marks.beat('A4-end');
    }

    await marks.beat('end');
  },
});

// FLC's page goes back to how the take found it. The chat is a resource of FLC's own document (#chat-…), so
// nothing is deleted whole: the take only reports what it left, for an off-camera PATCH of those resources.
if (assistantTake && chatUri) {
  if (!chatUri.startsWith(FLC)) throw new Error(`the chat landed outside FLC's page: ${chatUri}`);
  console.log(`  left on FLC's page: ${chatUri} and the block placing it; remove them before the next take`);
}
