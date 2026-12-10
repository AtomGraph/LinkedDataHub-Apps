// Take C of the Rebrickable plan, the versioning beat (rebrickable-vocab/SCRIPT.md, P1): the Vehicles concept
// after the take, its version history opened from the action bar's timestamp, the two versions compared,
// and the version page with the added definition. Shot on the local linkeddatahub.com stack with the
// Rebrickable dataspace versioned into a Git repository (screencast only: config/system.trig's
// lds:versioningRepository, restored from system.trig.screencast-bak after the shoot).
//
// The state is made off camera, since the versioning came after the takes: Vehicles with both labels as
// its first version, Motorized under it, the twenty sets classified, then a definition added as the second
// version. --shots=P1 is the one shot; the scene makes no writes and restores nothing.
import { runScene, resolve, geometryFrom, sleep, until } from '../lib/harness.mjs';
import { ui } from '../lib/dom.mjs';
import { GEOMETRY_2X, zoom2x, focus, centre, load, easeScrollTo } from '../lib/supercut.mjs';

const opts = await resolve('/taxonomies/play-features/vehicles/');
const { identity } = opts;
const VEHICLES = opts.target;
const CONCEPT = `${VEHICLES}#this`;
const SKOS = 'http://www.w3.org/2004/02/skos/core#';

await runScene({
  id: 'rebrickable-take-c-versioning', target: VEHICLES, warm: VEHICLES, identity,
  geometry: geometryFrom(opts, GEOMETRY_2X),
  async body({ page, cursor, marks }) {
    await zoom2x(page);

    // ── P1 · the concept's history ────────────────────────────────────────────────
    await load(page, VEHICLES, `.ldh-pane.is-active div.block.ldh-block[about="${CONCEPT}"]`, 2500, { timeout: 180_000 });
    const concept = ui(page).locator(`div.block.ldh-block[about="${CONCEPT}"]`).first();
    await sleep(1500);
    await marks.beat('P1-start', 'the Vehicles page', await focus(concept));

    // the timestamp in the action bar links to the history of a versioned document
    const history = ui(page).locator('a.document-history').first();
    await until(history.waitFor({ state: 'visible', timeout: 30_000 }), 'the timestamp that opens the history');
    await cursor.moveTo(...(await centre(history)), { duration: 900 });
    await sleep(600);
    await cursor.click(history);
    const modal = page.locator('#document-history-modal');
    const rows = modal.locator('tr').filter({ has: page.locator('input[type=radio]') });
    await until(rows.first().waitFor({ state: 'visible', timeout: 60_000 }), 'the versions');
    await sleep(1800);
    await marks.beat('P1-history', 'two versions: when, by whom, From/To and Restore', await focus(modal));

    // the pointer rests on Restore, the way back, then on Compare
    const restore = rows.last().locator('button.btn-restore').first();
    if (await restore.count()) { await cursor.moveTo(...(await centre(restore)), { duration: 800 }); await sleep(1200); }
    const compare = modal.locator('button[type=submit]').filter({ hasText: /Compare/ }).first();
    await cursor.moveTo(...(await centre(compare)), { duration: 800 });
    await sleep(500);
    await cursor.click(compare);
    await until(page.waitForURL(/[?&]version=/, { timeout: 60_000 }), 'the version page');
    await until(page.getByText(/read-only historical version/i).waitFor({ state: 'visible', timeout: 60_000 }), 'the version notice');
    await sleep(1500);
    await marks.beat('P1-compare', 'the version page: what changed, marked', await focus(ui(page).locator('.ac-alert').first()));

    // the added definition, tinted as added
    const added = ui(page).locator('div.diff-added').first();
    if (await added.count()) {
      const group = ui(page).locator(`div.ldh-prop-group:has(div.diff-added), div.block.ldh-block[about="${CONCEPT}"]`).first();
      await easeScrollTo(group, { ms: 1200, margin: 200 });
      await sleep(600);
      await cursor.moveTo(...(await centre(added)), { duration: 900 });
    }
    await sleep(2500);
    await marks.beat('P1-end', 'the definition, added in the second version', await focus(ui(page).locator(`div.block.ldh-block[about="${CONCEPT}"]`).first()));
    await sleep(1000);
    await marks.beat('end');
  },
});
