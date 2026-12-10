# Rebrickable: writing a vocabulary over the data

*Draft 1, 2026-11-16. Take C of the Rebrickable plan (REBRICKABLE.md has A and B), shot on the local
linkeddatahub.com stack at `https://rebrickable.localhost/`, on the `contract` image with the taxonomy package
imported. Screencast only: the import, the Play features scheme and the wider `dct:subject` are never deployed.
About 2 min, narrated. Nothing on screen names a recipient; the cover note does that.*

## Part 1: the data, and who built it (about 45 s)

| Beat | On screen | Narration |
|---|---|---|
| W1 | The Rebrickable front page | "Rebrickable is a fan site that catalogues LEGO: every set, part and minifigure. Its datasets are publicly available. This is that catalogue as a LinkedDataHub dataspace: 28,000 sets, their parts, their colours and their themes." |
| W2 | King's Castle (6080-1): the box photo, then the parts grid scrolling | "An AI agent built it from Rebrickable's download: the mappings, the ontology and every page on screen." |
| W3 | Click the 2×4 brick in Light Gray: its page and its colours | "Every set lists its parts, and every part the colours it was made in." |
| W4 | Back on the set, click its Subject, Castle: the theme page, the concept tree beside it | "The themes are a vocabulary: a hierarchy of concepts, shown as a tree." |

## Transition (about 10 s)

| Beat | On screen | Narration |
|---|---|---|
| T1 | The tree, scrolled from Castle across to Space and City | "The themes came with the data. A set's theme gives its product line. Which sets are vehicles, across every line, is not recorded anywhere. That takes another vocabulary." |
| T2 | The breadcrumb up to Taxonomies | "So we can write one." |

The cut works because T1 asks a question the tree on screen cannot answer, and the answer is the next part.

## Part 2: writing the vocabulary, then using it (about 80 s)

| Beat | On screen | Narration |
|---|---|---|
| V1 | The Play features scheme, written off camera, empty: its Concepts in scheme view with nothing in it, and Create | "A new scheme: play features." |
| V2 | Create Vehicles, Buildings and Creatures from that view. The first names where its document goes, Play features picked in the container lookup; the next two find it filled in. Vehicles gets a second preferred label through the property picker, "Køretøjer", tagged da | "A concept, Vehicles, with a preferred label in English and another in Danish." |
| V3 | Try to save a concept with no label: refused, the field marked, the form kept | "A concept without a label isn't accepted." |
| V4 | Create Motorized from the same view, Vehicles picked in its Has broader lookup; then the Vehicles page, Motorized in its Narrower concepts | "Motorized goes under Vehicles, a narrower concept, and the tree follows." |
| V5 | Open a Space set, edit, add Subject: type "Vehicles", pick the concept from the lookup, save. The same on a City set | "Now the sets. A Space set is a vehicle, and so is a City set, whatever their product lines." |
| A1 | On the Vehicles page, open the Assistant and ask: "Every set with Space Shuttle in its title is a vehicle: add Vehicles to its subjects" | "Two sets classified by hand. The assistant classifies the rest." |
| A2 | The plan arrives and waits: its operations listed (a ForEach over the sets it finds, a PATCH of each set's document), the Execute button | "The assistant answers with a plan, in Web-Algebra. Nothing changes until a person has read it and executes it." |
| A3 | Execute; the steps report as they run, the answer says how many sets it classified | "Executed, it makes the same writes a person would, under the same permissions." |
| V6 | The Vehicles page opens on the conversation, now a block of the page; the layout switched to Properties, its Sets list shows the shuttles and the two by hand, from Space, City, Creator and Technic, Play features in the tree beside it | "The conversation with the assistant is stored as a block of the page. And the concept's page lists what it classifies, across product lines." |
| P1 | The Vehicles page; its timestamp clicked; History: two versions, when and by whom, Restore on the earlier one; Compare; the version page, the definition marked as added | "Every write is a version: what changed, when, by whom, and any earlier version can be restored." |
| Z1 | The scheme's download menu, then the end card | "Written in the browser, stored as SKOS, an open standard, and yours to download. LinkedDataHub is open source, at linkeddatahub.com." |

## Before shooting

- [x] V1–V4 scripted (2026-11-18), on the Create dialog that takes the new document's container (#557): the
      document's form over the concept's, the container a lookup where nothing determined it and a chip where
      the view's rows did. The scheme itself is written off camera: the platform's Create menu makes documents
      and nothing offers a scheme to a container page, so V1 is the empty scheme, not its creation. V4 goes
      through the scheme's view with Has broader picked rather than Vehicles' Narrower concepts view, which the
      package hides while empty. Two platform fixes the shots needed, on #560: the property picker's Add did
      nothing in a dialog, and a view's next Create did not know the container the first concept decided.
- [x] Dry run of V5–V6 headless (2026-11-17): `scenes/rebrickable-take-c.mjs`, shots V5a, V5b, A, V6.
- [x] Dry run of all of part 2 headless (2026-11-18): V1–V5b as one run in 165 s (`dry5`), A1–V6 in 132 s with the plan
      in 58 s and Execute in 29 s, 18 sets (`dry6`).
- [x] Part 1, the transition and Z1 scripted and shot (2026-11-18, evening): `scenes/rebrickable-take-c-part1.mjs`, shots
      W1–W4, T1–T2, Z1, every one a read, no restore. W3 opens the brick's own page (`/parts/3001/`) as a cut: the set's
      parts are a paged grid of cards linking to the inventory, and the 2×4 brick is not on its first page. W4 is the one
      route, the set's Subject clicked (Lion Knights, under Castle). T1 scrolls the tree's own box, with the pointer
      parked: under the 2× zoom the rects come back in zoomed pixels while scrollTop stays in layout ones, and pointer
      targets inside a scrolled box land off the row. The take of record is `takep6`, 17 beats in 64 s, with W1 retaken as `takep7` once the shot waited for the front page's set photographs, which Rebrickable's CDN delivers slowly to a cold browser.
- [ ] Varnish purged (restart varnish-frontend and varnish-end-user, then nginx) after any data or ontology change.
- [ ] REBRICKABLE.md's "Not on screen" list and end-card trademark notice apply here as well.
- [ ] A1–A3 need the `assistant` profile with a model key (`secrets/openai_api_key.txt`, `OPENAI_MODEL` in `.env`)
      and the executor at `WEBALGEBRA_VERSION=2.0.0-SNAPSHOT`: the October `latest` cannot evaluate the package's plans.
- [x] Dry run of A1–A3 (2026-11-17, gpt-5.5, executor 2.0.0-SNAPSHOT), the wording above three times: the plan in
      44–73 s, Execute in 15–43 s, no failed step, 18 or 19 sets each time, every link in the set's own document as
      V5's are. Rejected wordings: "Classify every set … as Vehicles" writes all the links in one POST into the
      Vehicles document, so a set's own page would not show it; "…, editing each set" failed with a 400 on a PATCH;
      "…, in each set's own document" made the model write invalid SPARQL and gave no plan in 4 min.
- [x] Undo after a take: the chat block the take leaves in the Vehicles document, and the `dct:subject` links to
      Vehicles in the set documents. `restore-scheme.sh` beside this script does both and more, from `vehicles-before.nt`: every document a take
      made in the scheme goes, Vehicles is put back as snapshotted, and `--empty` leaves the scheme without it, which is
      how V2 opens (the scene passes it when V2 is in the run). `restore-vehicles.sh` is the earlier, Vehicles-only undo;
      the scene runs it before and after every take.
- [x] The image carries #550 (the class-restricted lookup in V5 took 45 s without it), the hydration fix (#553: a
      saved set lost its views and logged a page error) and the redraw's property labels (#554: "Date Issued" for
      "Released" after a save). Built from the local `screencast-build` branch, never pushed - until 2026-11-18: since then the image is develop,
      every fix of the list merged (#553, #554, #555, #557, #558), with #560 applied on top, tagged `screencast`
      (`LINKEDDATAHUB_VERSION` in the stack's `.env`), and `screencast-build` is obsolete.
- [x] nginx waits 10 minutes for a plan, not 2 (#555): three of six plan requests passed 120 s and were cut, and
      the card said the endpoint could not be reached. The local stack runs the fixed compose file.
- [ ] After the take: restore linkeddatahub.com's `.env`, override and `docker-compose.yml` from their `.bak`s.
- [ ] P1 (`rebrickable-take-c-versioning.mjs`) needs the Rebrickable dataspace versioned: `lds:versioningRepository` on
      `<urn:rebrickable:apps/end-user>` and the `<urn:rebrickable:versioning/end-user>` repository block in the stack's
      `config/system.trig` (with the `doap:` and `github:` prefixes), a fine-grained token with Contents read and write on
      `namedgraph/LinkedDataHub-Versioning-Test` in `secrets/credentials.trig`, and the platform recreated (a restart keeps the
      old secret). The commits go under `github:pathPrefix "rebrickable-film"`, a fresh path so Vehicles' history is the two
      versions the shot shows. The state is made off camera (see the scene's header); the takes' writes are not versioned.
      After the shoot: `config/system.trig` and `secrets/credentials.trig` back from their `.screencast-bak`s, platform recreated.

## Open

- A1–A3 are a live model: the plan's wording and step count differ from take to take, so the scene asserts the
  card's states (waiting, executed, answered), never its text, as `scenes/overview-h-assistant.mjs` does. Of the
  first seven attempts on the wording above, four executed cleanly (18 sets each, the plan in 38–120 s, Execute
  in 22–100 s), one timed out before #555, and two were plans the executor refused (a query matching parts and
  inventories; a `Values` fed one binding). A refused plan shows Revise and Retry; the shot is simply retaken.
- The take of record (2026-11-18, evening): `takec10`, the whole of part 2 from V1 as one take, clean, 28 beats in
  339 s, the plan in 101 s, Execute in 24 s, 18 sets; the one page error is V3's deliberate 422. V4 is retaken as `takec11` on the build with #564: under the take's 2× zoom the lookup's panel had been placed 548px above its field, a platform defect in placement under a CSS zoom, fixed there. `takec11` was shot on the snapshot, so its view listed one concept where V2 had just made three; `takec13` (2026-11-19) retakes it on the scheme as V2 leaves it (`after-v2.sh`: the Danish label, Buildings and Creatures, run by the scene for any take that starts after V2) and is the one in the cut. In every take before it the view's Create sat half under the fixed bars, so the pointer's press landed on the bar and the dialog opened only through the harness's fallback, Playwright's click, 8 s later: that is the pointer resting on Create in V2 and V3, and in `takec12` the sideways jump of the page before the dialog. The scene now scrolls until the hit test says the button is under the pointer. `takec14` (2026-11-19) retakes V5a–V6 as one run on the same state: in `takec10` the plan card's Execute sat in the bottom tenth of the take, which the 16:9 cut drops, so the pointer went to a button out of frame; the scene now scrolls Execute well into the frame on camera first. 14 steps, 18 sets, the plan in 60 s, Execute in 25 s. V5, A1–A3 and V6 are cut from it. V1–V3 are `takec15` (2026-11-19), retaken once the chart was gone from the stack: `takec10`'s V1 showed it, empty, on the scheme's page. Nothing in the cut is `takec10` any more. Z1 is `part1-takep8` (2026-11-19): `takep6` was shot on the snapshot, one concept and the test package's narrower-count chart on the scheme's page; p8 is shot on the state after V4 (`after-v2.sh`, `after-v4.sh`) with the chart deleted from the stack's copy of the package ontology (LinkedDataHub PR #565 drops it from the package). Shot on develop
  with #560 merged and develop's own copy of the package (`tests/packages/editor/taxonomy`) on the stack's registry,
  after the earlier tracks below were found to pair develop's platform with the package-contract revision of the
  package from LinkedDataHub-Apps, which left the concept tree on "Loading…" (collapsed in those tracks, so unseen).
- Earlier the same day, the whole of part 2 from V1 in two clean tracks, since a take is cut by shots:
  `takec9` is V1–V5b, 20 beats in 169 s, the Danish label through the property picker, Motorized under Vehicles,
  the two sets by hand; `takec8` is A1–V6, 9 beats in 183 s, the plan in 116 s, Execute in 24 s, 18 sets, the
  conversation a block of the Vehicles page. `takec7` is the same run as one take, clean through A3-execute, then
  the answer never arrived within the 300 s bound after the executor repaired the plan twice (`.failed.webm`,
  V1–V5b usable at a pinch).
- Takes on file (2026-11-17): `takec6` is the full part 2, V5a to V6, clean: 15 beats in 191 s, the plan in
  82 s, Execute in 19 s, 18 sets, the Sets view at 20. `takec1` (V5a, V5b, A1–A3) and `takec5` (A1–A3, V6, the
  Sets view at 18) are spares.
- V6 opens on the Content layout because the document now holds the chat block: that is the beat, not a detour.
  The Properties layout is switched to on camera, with the layout switcher.
- Set box photos: `cdn.rebrickable.com/media/sets/<n>.jpg` answers 404 for older sets (6929-1, 6080-1) and loads
  for newer ones (the shuttles in V6). W2's King's Castle photo needs checking before part 1 is shot.
- The model's two waits are kept, each a shot of its own between marks (question sent → plan shown, Execute →
  answered), and played fast to a fixed length rather than a fixed rate: about 3 s for the plan (15–25× on the
  44–73 s measured), about 2 s for the execution, with a small "⏩ sped up" label on both. Typing, the plan and the
  result play at 1×. Agreed 2026-11-17.

- W2's claim. Accurate: an AI coding agent (Claude Code) wrote the ETL, the ontology and the views against
  LinkedDataHub, directed by a person. "Autonomously" and "using LinkedDataHub's skills" would overstate it:
  the plugin skills came after. The line above says only what holds.
- V3 is optional if the take runs long.

## Pronunciation

How the voice says what the script writes; the subtitles keep the written form.

| Written | Spoken |
|---|---|
| LinkedDataHub | Linked Data Hub |
| linkeddatahub.com | linked data hub dot com |
| SKOS | skoss |
| Web-Algebra | Web Algebra |
| 2×4 | two-by-four |
| Rebrickable | Re-brick-able |
