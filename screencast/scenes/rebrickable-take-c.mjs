// Take C of the Rebrickable plan, part 2 (rebrickable-vocab/SCRIPT.md): the vocabulary written, then used.
// The Play features scheme opens empty (V1); its concepts are made from its own Concepts in scheme view, the
// first one naming where its document goes, Vehicles with a Danish label too (V2); a concept with no label
// is refused (V3); Motorized is made under Vehicles from its Narrower concepts view (V4). Two sets are
// classified by hand through the Subject lookup (V5), the rest by the assistant's plan (A1-A3), and the
// concept's page lists what it classifies (V6). Shot on the local linkeddatahub.com stack with the
// taxonomy package imported; a scheme is written off camera, since the platform's Create menu makes
// documents and nothing offers a scheme to a container page.
//
// Shots, each opening on its own document (a cut, not a route): --shots=V1,V2,V3,V4,V5a,V5b,A,V6 picks
// some. V5 onwards works on the Vehicles V2 made when V2 is in the run, else on the snapshot's. A live model
// answers A1-A3, so the beats assert the card's states and never its text; the two waits (A1-asked →
// A2-plan, A3-execute → A3-done) are kept and played fast in the cut.
//
// Screencast only: the take's writes are undone by rebrickable-vocab/restore-scheme.sh, before the take
// (empty when V2 is in the run, so it has concepts to make; the snapshot otherwise) and after it.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runScene, resolve, geometryFrom, sleep, until } from '../lib/harness.mjs';
import { ui } from '../lib/dom.mjs';
import { switchDocumentMode } from '../lib/blocks.mjs';
import { currentDocumentMode } from '../lib/modes.mjs';
import { GEOMETRY_2X, zoom2x, focus, centre, load, easeScrollTo } from '../lib/supercut.mjs';

const opts = await resolve('/taxonomies/play-features/vehicles/');
const { base, identity } = opts;
const ONLY = (process.argv.find((a) => a.startsWith('--shots=')) ?? '').slice(8).split(',').filter(Boolean);
const want = (id) => !ONLY.length || ONLY.includes(id);

const SKOS = 'http://www.w3.org/2004/02/skos/core#';
const SCHEME = `${base}/taxonomies/play-features/`;
const SCHEME_CONCEPT = `${SCHEME}#this`;
// the snapshot's Vehicles, until V2 makes its own
let VEHICLES = opts.target;
let CONCEPT = `${VEHICLES}#this`;
const SUBJECT = 'http://purl.org/dc/terms/subject';
const SETS = [
  { shot: 'V5a', doc: `${base}/sets/6929-1/`, what: 'a Space set' },
  { shot: 'V5b', doc: `${base}/sets/60052-1/`, what: 'a City set' },
];
const CONCEPTS = [
  { name: 'Vehicles', danish: 'Køretøjer' },
  { name: 'Buildings' },
  { name: 'Creatures' },
];
const QUESTION = 'Every set with Space Shuttle in its title is a vehicle: add Vehicles to its subjects';
const contentUrl = () => `${VEHICLES}?mode=${encodeURIComponent('https://w3id.org/atomgraph/linkeddatahub#ContentMode')}`;
const MODEL = 300_000;

const sh = (script, ...args) => console.log('  ' + execFileSync('sh', [fileURLToPath(new URL(`../rebrickable-vocab/${script}`, import.meta.url)), ...args], { encoding: 'utf8' }).trim());
const restore = (...args) => sh('restore-scheme.sh', ...args);
restore(...(want('V2') ? ['--empty'] : []));
// a run that starts after V2 opens on the scheme V2 made (its three concepts, both labels on Vehicles),
// not on the snapshot's one concept
if (!want('V2')) sh('after-v2.sh');

await runScene({
  id: 'rebrickable-take-c', target: VEHICLES, warm: want('V1') || want('V2') ? SCHEME : VEHICLES, identity,
  geometry: geometryFrom(opts, GEOMETRY_2X),
  async body({ page, cursor, type, marks }) {
    await zoom2x(page);

    const modal = () => page.locator('div.modal.modal-constructor').first();
    const fieldsets = () => modal().locator('fieldset.ldh-fieldset');
    const group = (scope, property) => scope.locator(`div.ldh-prop-group:has(input[name="pu"][value="${property}"])`);
    const view = (property, title) => ui(page).locator(`div.block.ldh-block[data-property="${SKOS}${property}"]`).filter({ hasText: title }).first();
    // the view's Create, pointed at and pressed; the dialog's two forms, the document's over the concept's
    // the page's views render as they come into view and move what is below them: the button is pointed at
    // once it has stood still, and pressed again by its locator if the dialog has not come in a while
    const settled = async (l) => {
      let prev = null;
      for (let i = 0; i < 20; i++) {
        const b = await l.boundingBox();
        if (prev && b && Math.abs(b.x - prev.x) < 1 && Math.abs(b.y - prev.y) < 1) return;
        prev = b; await sleep(400);
      }
    };
    const openCreate = async (v, note) => {
      const create = v.locator('button.add-instance').first();
      await until(create.waitFor({ state: 'visible', timeout: 120_000 }), 'the view\'s Create');
      // the button has to be the thing under the pointer: a block above the view rendering late pulls the
      // view up under the fixed bars, and a press on a half-covered button lands on the bar (takec13.failed).
      // The scroll is repeated with more room until the hit test says the button, never left to Playwright's
      // click, which scrolls the pane itself and under the 2× zoom jumps the page sideways (takec12, 14.3 s).
      const underPointer = async () => create.evaluate((el, [x, y]) => { const t = document.elementFromPoint(x, y); return !!t && (t === el || el.contains(t)); }, await centre(create));
      for (let i = 0; i < 4; i++) {
        await easeScrollTo(v, { ms: i ? 600 : 1000, margin: 160 + 120 * i }); await sleep(600);
        await settled(create);
        if (await underPointer()) break;
      }
      await cursor.moveTo(...(await centre(create)), { duration: 700 });
      if (note) await marks.beat(note[0], note[1], await focus(v));
      await cursor.click(create);
      // the dialog's forms load over HTTP, cold after a restore: a second press, re-aimed, only if nothing has come
      if (!(await modal().waitFor({ state: 'visible', timeout: 15_000 }).then(() => true, () => false))) await cursor.click(create);
      await until(modal().waitFor({ state: 'visible', timeout: 30_000 }), 'the Create dialog');
      await until(fieldsets().nth(1).waitFor({ state: 'visible', timeout: 30_000 }), 'the concept\'s form');
      await sleep(1200);
    };
    // nothing determined the container (an empty view): the scheme's document is typed for and picked
    const pickContainer = async (shot) => {
      const container = group(fieldsets().first(), 'http://rdfs.org/sioc/ns#has_container');
      const input = container.locator('input.resource-combobox').first();
      if (!(await input.count())) return false;
      await cursor.moveTo(...(await centre(input)), { duration: 500 });
      await cursor.click(input);
      await type(input, 'Play');
      const pick = container.locator(`div.ac-cb-panel li[title="${SCHEME}"]`).first();
      await until(pick.waitFor({ state: 'visible', timeout: 60_000 }), 'Play features in the container lookup');
      await sleep(1000);
      await marks.beat(`${shot}-container`, 'where the concept\'s document goes: the lookup offers Play features', await focus(modal()));
      await cursor.click(pick); await sleep(900);
      return true;
    };
    const labelInput = (scope) => group(scope, `${SKOS}prefLabel`);
    const saveDialog = async () => {
      const save = modal().locator('button.btn-save').first();
      await cursor.moveTo(...(await centre(save)), { duration: 600 });
      await cursor.click(save);
    };

    // ── V1 · the scheme, empty ───────────────────────────────────────────────────
    if (want('V1')) {
      await load(page, SCHEME, `.ldh-pane.is-active div.block.ldh-block[about="${SCHEME_CONCEPT}"]`, 2500, { timeout: 180_000 });
      const scheme = ui(page).locator(`div.block.ldh-block[about="${SCHEME_CONCEPT}"]`).first();
      await marks.beat('V1-start', 'the Play features scheme, no concepts yet', await focus(scheme));
      const inScheme = view('inScheme', 'Concepts in scheme');
      await until(inScheme.locator('button.add-instance').waitFor({ state: 'visible', timeout: 120_000 }), 'Create on the empty view');
      await easeScrollTo(inScheme, { ms: 1400, margin: 160 }); await sleep(1500);
      await marks.beat('V1-end', 'Concepts in scheme: nothing in it, and Create', await focus(inScheme));
    }

    // ── V2 · its concepts, from its own view; Vehicles with a Danish label ────────
    if (want('V2')) {
      await load(page, SCHEME, `.ldh-pane.is-active div.block.ldh-block[about="${SCHEME_CONCEPT}"]`, 2000, { timeout: 180_000 });
      const inScheme = view('inScheme', 'Concepts in scheme');
      for (const [i, { name, danish }] of CONCEPTS.entries()) {
        const shot = `V2-${name.toLowerCase()}`;
        await openCreate(inScheme, i === 0 ? ['V2-start', 'pointer on Create'] : null);
        // the first concept names the container; the ones after it find it filled in from the first
        const picked = await pickContainer(shot);
        const label = labelInput(fieldsets().nth(1)).first();
        const input = label.locator('input[name="ol"]').first();
        await easeScrollTo(label, { ms: 900, block: 'center' }); await sleep(300);
        await cursor.moveTo(...(await centre(input)), { duration: 500 });
        await cursor.click(input);
        await type(input, name);
        if (danish) {
          // the property picker at the form's foot: a second preferred label, then its language
          const picker = fieldsets().nth(1).locator('div.ldh-prop-addrow').last();
          await easeScrollTo(picker, { ms: 900, block: 'center' }); await sleep(300);
          const select = picker.locator('select').first();
          await cursor.moveTo(...(await centre(select)), { duration: 500 });
          await select.selectOption(`${SKOS}prefLabel`); await sleep(500);
          await cursor.click(picker.locator('button.add-value').first());
          // the second group, by its index: .last() would answer with the first until the picker has appended it
          const second = labelInput(fieldsets().nth(1)).nth(1);
          await until(second.locator('input[name="ol"]').first().waitFor({ state: 'visible', timeout: 30_000 }), 'the second label field');
          await sleep(600);
          const secondInput = second.locator('input[name="ol"]').first();
          await cursor.moveTo(...(await centre(secondInput)), { duration: 500 });
          await cursor.click(secondInput);
          await type(secondInput, danish);
          const lang = second.locator('.ldh-lang input[name="ll"]').first();
          await cursor.moveTo(...(await centre(lang)), { duration: 500 });
          await cursor.click(lang);
          await lang.fill('');
          await type(lang, 'da');
          await sleep(800);
          await marks.beat(`${shot}-danish`, 'a second preferred label, tagged da', await focus(modal()));
        }
        const doc = await modal().getAttribute('about');
        const concept = await modal().getAttribute('data-instance');
        await saveDialog();
        await until(modal().waitFor({ state: 'detached', timeout: 60_000 }), `${name} saved`);
        const row = inScheme.locator(`a[href="${concept}"]`).first();
        await until(row.waitFor({ state: 'visible', timeout: 60_000 }), `${name} in the scheme's view`);
        if (name === 'Vehicles') { VEHICLES = doc; CONCEPT = concept; }
        await easeScrollTo(inScheme, { ms: 900, margin: 160 }); await sleep(1500);
        await marks.beat(`${shot}-end`, `${name} listed${picked ? ', the document under Play features' : ''}`, await focus(inScheme));
      }
    }

    // ── V3 · a concept without a label is refused ────────────────────────────────
    if (want('V3')) {
      if (!want('V2')) await load(page, SCHEME, `.ldh-pane.is-active div.block.ldh-block[about="${SCHEME_CONCEPT}"]`, 2000, { timeout: 180_000 });
      const inScheme = view('inScheme', 'Concepts in scheme');
      await openCreate(inScheme, ['V3-start', 'Create again; the label is left empty']);
      await pickContainer('V3');
      await saveDialog();
      const violation = labelInput(fieldsets().nth(1)).first();
      await until(violation.locator('.ldh-prop-row.is-violation').first().waitFor({ state: 'visible', timeout: 30_000 }), 'the refused label');
      await easeScrollTo(violation, { ms: 900, block: 'center' }); await sleep(1800);
      await marks.beat('V3-refused', 'refused: the preferred label marked, the form kept', await focus(modal()));
      const close = modal().locator('span.ac-modal-x button').first();
      await cursor.moveTo(...(await centre(close)), { duration: 600 });
      await cursor.click(close);
      await until(modal().waitFor({ state: 'detached', timeout: 15_000 }), 'the dialog closed');
      await sleep(600);
    }

    // ── V4 · a hierarchy, built the same way: Motorized from the scheme's view, its broader concept picked ──
    // not from Vehicles' Narrower concepts view: the package hides that one while it is empty, and a concept
    // with nothing under it yet is exactly where the first narrower one is made
    if (want('V4')) {
      if (!(want('V2') || want('V3'))) await load(page, SCHEME, `.ldh-pane.is-active div.block.ldh-block[about="${SCHEME_CONCEPT}"]`, 2000, { timeout: 180_000 });
      const inScheme = view('inScheme', 'Concepts in scheme');
      await openCreate(inScheme, ['V4-start', 'Create once more, for a narrower concept']);
      await pickContainer('V4');
      const label = labelInput(fieldsets().nth(1)).first();
      const input = label.locator('input[name="ol"]').first();
      await easeScrollTo(label, { ms: 900, block: 'center' }); await sleep(300);
      await cursor.moveTo(...(await centre(input)), { duration: 500 });
      await cursor.click(input);
      await type(input, 'Motorized');
      // Has broader: the lookup is restricted to concepts, and Vehicles is typed for and picked
      const broader = group(fieldsets().nth(1), `${SKOS}broader`).first();
      const lookup = broader.locator('input.resource-combobox').first();
      await easeScrollTo(broader, { ms: 900, block: 'center' }); await sleep(300);
      await cursor.moveTo(...(await centre(lookup)), { duration: 500 });
      await cursor.click(lookup);
      await type(lookup, 'Veh');
      const pick = broader.locator(`div.ac-cb-panel li[title="${CONCEPT}"]`).first();
      await until(pick.waitFor({ state: 'visible', timeout: 60_000 }), 'Vehicles in the broader lookup');
      await sleep(1000);
      await marks.beat('V4-broader', 'Has broader: the lookup offers Vehicles', await focus(modal()));
      await cursor.click(pick); await sleep(900);
      const concept = await modal().getAttribute('data-instance');
      await saveDialog();
      await until(modal().waitFor({ state: 'detached', timeout: 60_000 }), 'Motorized saved');
      await until(inScheme.locator(`a[href="${concept}"]`).first().waitFor({ state: 'visible', timeout: 60_000 }), 'Motorized in the scheme');
      // the hierarchy, seen from Vehicles: its Narrower concepts view has its first row
      await load(page, VEHICLES, `.ldh-pane.is-active div.block.ldh-block[about="${CONCEPT}"]`, 2000, { timeout: 180_000 });
      const narrower = view('narrower', 'Narrower concepts');
      await until(narrower.locator(`a[href="${concept}"]`).first().waitFor({ state: 'visible', timeout: 120_000 }), 'Motorized under Vehicles');
      await easeScrollTo(narrower, { ms: 1200, margin: 160 }); await sleep(1800);
      await marks.beat('V4-end', 'Vehicles: Motorized among its narrower concepts', await focus(narrower));
    }

    // ── V5 · a set classified by hand: Subject, the lookup, the concept ──────────
    for (const { shot, doc, what } of SETS.filter((s) => want(s.shot))) {
      await load(page, doc, `.ldh-pane.is-active div.block.ldh-block[about="${doc}#this"] button.btn-edit`, 0, { timeout: 180_000 });
      const block = ui(page).locator(`div.block.ldh-block[about="${doc}#this"]`).first();
      // the set's views load as they scroll into view; the shot stays on the set's own block
      await sleep(2500);
      const edit = block.locator('button.btn-edit').first();
      await cursor.moveTo(...(await centre(edit)), { duration: 700 });
      await marks.beat(`${shot}-start`, `${what}; pointer on edit`, await focus(block));
      await cursor.click(edit);
      const form = block.locator('form').first();
      await until(form.waitFor({ state: 'visible', timeout: 30_000 }), 'the set\'s form');
      await sleep(1500);

      const addrow = form.locator('div.ldh-prop-addrow').last();
      await easeScrollTo(addrow, { ms: 1200, block: 'center' }); await sleep(400);
      const select = addrow.locator('select').first();
      await cursor.moveTo(...(await centre(select)), { duration: 600 });
      await select.selectOption(SUBJECT); await sleep(500);
      await cursor.click(addrow.locator('button.add-value').first());
      const group = form.locator(`div.ldh-prop-group:has(input[name="pu"][value="${SUBJECT}"])`).last();
      const input = group.locator('input.resource-combobox').last();
      await until(input.waitFor({ state: 'visible', timeout: 30_000 }), 'the Subject lookup');
      await sleep(600);
      await cursor.moveTo(...(await centre(input)), { duration: 500 });
      await type(input, 'Vehicles');
      // typing is not choosing: the concept is clicked in the lookup, its type on the row
      const pick = group.locator(`div.ac-cb-panel li[title="${CONCEPT}"]`).first();
      await until(pick.waitFor({ state: 'visible', timeout: 60_000 }), 'Vehicles in the lookup');
      await sleep(1200);
      await marks.beat(`${shot}-lookup`, `the lookup offers: ${(await group.locator('div.ac-cb-panel li').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim()).join(' | ')}`, await focus(group));
      await cursor.click(pick); await sleep(800);

      const saveBtn = form.locator('button.btn-save').first();
      await cursor.moveTo(...(await centre(saveBtn)), { duration: 600 });
      await cursor.click(saveBtn);
      await until(page.waitForFunction((about) => { const b = document.querySelector(`div.block.ldh-block[about="${about}"]`); return b && !b.querySelector('form') && !b.classList.contains('is-loading'); }, `${doc}#this`, { timeout: 60_000 }), 'the saved set');
      const subject = block.locator(`a[href="${CONCEPT}"], a[href^="${VEHICLES}"]`).first();
      await until(subject.waitFor({ state: 'visible', timeout: 30_000 }), 'Vehicles among the set\'s subjects');
      await easeScrollTo(subject, { ms: 1000, block: 'center' }); await sleep(1800);
      await marks.beat(`${shot}-end`, `saved: ${what} is a vehicle`, await focus(block));
      await sleep(800);
    }

    // ── A1-A3 · the rest by the assistant's plan ─────────────────────────────────
    if (want('A')) {
      await load(page, contentUrl(), '.ldh-pane.is-active .ldh-create-dock .ldh-chat-open', 3000);
      const content = ui(page).locator('.content-body').filter({ has: page.locator('> .ldh-create-dock') }).first();
      const assistant = content.locator('> .ldh-create-dock .ldh-chat-open');
      // the chat block moves out of the ephemeral slot once stored: it is found by its own URI
      let chatUri = null;
      const chat = { locator: (sel) => page.locator(`.ldh-chat[data-chat="${chatUri}"]`).locator(sel) };
      const chatEl = () => page.locator(`.ldh-chat[data-chat="${chatUri}"]`);
      const composer = () => chat.locator('> form.ldh-chat-composer textarea');
      const card = () => chat.locator('.ldh-chat-log > .ldh-chat-plan').last();
      const execute = () => card().locator('.ldh-chat-execute');
      // the chat scrolls its newest card into view on every update; the camera is the scene's
      await page.evaluate(() => {
        if (Element.prototype.__siv) return;
        Element.prototype.__siv = Element.prototype.scrollIntoView;
        Element.prototype.scrollIntoView = function (o) { if (this.closest && this.closest('.ldh-chat')) return; return this.__siv(o); };
      });

      await cursor.moveTo(...(await centre(assistant)), { duration: 700 });
      await marks.beat('A1-start', 'the Vehicles page; pointer on the Assistant', await focus(content));
      await cursor.click(assistant);
      const fresh = content.locator('> .ldh-chat-ephemeral .ldh-chat');
      await until(fresh.waitFor({ state: 'visible', timeout: 15_000 }), 'the chat block');
      chatUri = await fresh.getAttribute('data-chat');
      await sleep(600);
      await cursor.moveTo(...(await centre(composer())), { duration: 600 });
      await type(composer(), QUESTION);
      await sleep(400);
      await page.keyboard.press('Enter');
      const turn = chat.locator('.ldh-chat-turn').filter({ hasText: QUESTION }).last();
      await until(turn.waitFor({ state: 'visible', timeout: 10_000 }), 'the question in the log');
      await easeScrollTo(turn, { ms: 1000, margin: 220 }); await sleep(400);
      await marks.beat('A1-asked', `asked: ${QUESTION}`, await focus(chatEl()));

      await until(execute().waitFor({ state: 'visible', timeout: MODEL }), 'the plan, waiting for Execute');
      const ops = (await card().locator('.ldh-chat-step .op').allTextContents()).map((o) => o.trim());
      await easeScrollTo(turn, { ms: 1200, margin: 220 }); await sleep(1500);
      await marks.beat('A2-plan', `waiting for Execute: ${ops.join(', ')}`, await focus(card()));
      await sleep(3500);

      // Execute is at the card's foot, and the cut keeps the top 1620 of the take's 1800 rows: the page scrolls
      // on camera until the button stands well inside that frame, then the pointer goes to it
      await easeScrollTo(execute(), { ms: 1200, block: 'end', margin: 320 }); await sleep(800);
      await cursor.moveTo(...(await centre(execute())), { duration: 700 }); await sleep(500);
      await marks.beat('A3-execute', 'pointer on Execute', await focus(card()));
      await cursor.click(execute());
      await until(card().locator('.ldh-chat-answer').filter({ hasText: /\S/ }).waitFor({ timeout: MODEL }), 'the answer');
      if (await card().locator('.ldh-chat-step.is-failed').count()) throw new Error('A3: a step failed');
      const answer = (await card().locator('.ldh-chat-answer').textContent()).trim();
      await easeScrollTo(card().locator('.ldh-chat-answer'), { ms: 1200, block: 'center' }); await sleep(1000);
      await marks.beat('A3-done', `executed: ${answer.slice(0, 160)}`, await focus(card()));
      await sleep(3000);
    }

    // ── V6 · the concept's page lists what it classifies ─────────────────────────
    if (want('V6')) {
      // after A3 the document holds the conversation, so it opens on its content: the chat, a block of the
      // page, is the first thing seen, and the Properties layout is switched to on camera
      // the create dock is the one thing both layouts show at once; the content body itself has no box of its own
      await load(page, VEHICLES, '.ldh-pane.is-active .ldh-create-dock', 2500, { timeout: 180_000 });
      if ((await currentDocumentMode(page)) === 'content-mode') {
        const chat = ui(page).locator('.ldh-chat').first();
        await until(chat.waitFor({ state: 'visible', timeout: 60_000 }), 'the stored chat');
        await sleep(2000);
        await marks.beat('V6-chat', 'the Vehicles page opens on the conversation, a block of the page', await focus(chat));
        await switchDocumentMode(page, cursor, 'read-mode');
      }
      const concept = ui(page).locator(`div.block.ldh-block[about="${CONCEPT}"]`).first();
      await until(concept.waitFor({ state: 'visible', timeout: 120_000 }), 'the concept\'s block');
      await sleep(1500);
      await marks.beat('V6-start', 'the Vehicles page', await focus(concept));
      // its views load as they come into view: glide down to the first, then wait for the sets in it
      const views = ui(page).locator('div.block.ldh-block[data-property]');
      await until(views.first().waitFor({ state: 'attached', timeout: 60_000 }), 'the concept\'s views');
      await easeScrollTo(views.first(), { ms: 2000, margin: 160 });
      const view = views.filter({ has: page.locator('a[href*="/sets/"]') }).first();
      await until(view.waitFor({ state: 'visible', timeout: 120_000 }), 'the sets Vehicles classifies');
      await easeScrollTo(view, { ms: 1200, margin: 160 }); await sleep(3000);
      await marks.beat('V6-end', 'sets from Space, City and beyond, under one concept', await focus(view));
      await sleep(1500);
    }
    await marks.beat('end');
  },
});

restore();
