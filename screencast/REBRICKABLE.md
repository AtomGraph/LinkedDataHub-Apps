# Rebrickable: what a set is made of

*Plan for one screencast, drafted 2026-10-27. Shot on the local Rebrickable stack at
`rebrickable.localhost` with the assistant enabled. The cut runs on YouTube and in posts as
it is, and the same take goes to individual contacts with a cover note. Nothing on screen,
in the captions or in the description is specific to any recipient, so one video serves
all three.*

## The question

A LEGO set is a product built from components: a bill of materials. The video asks two
questions anyone would ask of a product catalogue, one about a single product and one
about a component across all products, and answers both on a page that keeps the answers.

1. **What is King's Castle made of?** Set 6080-1, 1984, 679 parts. Light Gray dominates:
   466 pieces on 49 inventory lines, then Black with 107.
2. **When did the grey change?** In 2004 LEGO replaced Light Gray with Light Bluish Gray.
   The data shows it without being told. Sets per year containing the 2×4 brick (3001) in
   each colour:

   | Year | Light Gray | Light Bluish Gray |
   |---|---:|---:|
   | 2002 | 13 | 1 |
   | 2003 | 17 | 2 |
   | **2004** | **2** | **19** |
   | 2005 | 0 | 22 |

   Measured 2026-10-27 against `rebrickable.linkeddatahub.com/sparql`; both queries
   return in about a second.

The second question is the hook: a fact fans know, found in data by someone asking in
plain words. The first one sets up how it is read.

## Two takes, cut together

**Take A: the walkthrough** (about 40 s, 2×, dark). It opens on the strongest frame:
King's Castle's own page, with the box photograph and the parts grid.

| Beat | On screen | Caption |
|---|---|---|
| A1 | The set page loaded: the photograph and the parts list | "One set: King's Castle, 1984, 679 parts." |
| A2 | Scroll the parts list, which is the set's inventory | "Its page lists every part, in every colour, with the quantity." |
| A3 | Click the 2×4 brick in Light Gray (4 in this set) | "Each part is a page of its own." |
| A4 | The brick's Colors view, the same brick in 78 colours (the existing `supercut-rebrickable-flow` beats) | "The same brick, in every colour it has been made in." |
| A5 | The view's "appears in" list: the sets that use it | "And every set that uses it." |

The route is links only. Search and the title lookup time out on this dataset (README,
"not shot"), so no scene uses them.

**Take B: the assistant** (about 70 s once the waits for the model are sped up). It is
shot on a page created off camera, titled "What King's Castle is made of", in Content
mode, following `overview-h-assistant.mjs`.

| Beat | On screen | Caption |
|---|---|---|
| B1 | An empty page; the create bar's Assistant starts a chat | "Ask the data in plain words." |
| B2 | Typed: *What is King's Castle made of, by colour?* The steps run; the answer and a bar chart | "It plans the lookups, runs them, and charts the answer." |
| B3 | The trace unfolded for two seconds, then folded | "Every step it took is shown." |
| B4 | Typed: *How many sets each year from 1999 to 2008 used the 2×4 brick in Light Gray, and how many in Light Bluish Gray?* Chart: the switch in 2004 | "In 2004, Light Gray gives way to Light Bluish Gray." |
| B5 | Typed: *Add both charts to this page.* The plan waits for Execute; pointer on Execute | "Changes wait for your approval." |
| B6 | Executed: two chart blocks on the page | "The answers are now part of the page." |
| B7 | Page reloaded: the charts and the conversation are both still there | "Saved, with the conversation that made it." |

The page ends with the answers on it, written by the work itself, as RULES asks.

## Before shooting

- [ ] **The stack.** Rebrickable is a dataspace of the `linkeddatahub.com` stack, at
      `https://rebrickable.localhost/`. Its dev `.env` already sets
      `COMPOSE_PROFILES=assistant` and `LINKEDDATAHUB_VERSION=latest`; the model key is
      `secrets/openai_api_key.txt`. Confirm that the platform image is 6.3 or later and
      that the dark theme renders. The earlier Rebrickable takes were dropped from the
      dark cut because the old standalone stack ran 5.6.0.
- [ ] **Data loaded**, about 15M quads (`make -C rebrickable load dev` in `linkeddatahub.com`). Run `node inventory.mjs --base
      https://rebrickable.localhost` and confirm the set's parts view and the part's
      Colors and "appears in" views exist. Nothing the dataset already has gets created
      on camera.
- [ ] **Rehearse each question five times, cold.** Four correct answers out of five, each
      with a chart, or reword the question. Two risks are known:
      - Release years are plain strings (`dct:issued "1984"`), not typed years. A plan
        that compares them as numbers returns nothing. If the model keeps doing that,
        type the year as `xsd:gYear` in the ETL (`linkeddatahub.com/rebrickable/etl`) rather than coaching the prompt.
      - "Light Gray" also matches Light Bluish Gray and Pearl Light Gray by substring.
        The answer must keep the colours apart.
- [ ] **A clean browser.** A fresh profile: no bookmarks bar, no other tabs, no history
      in the address bar. The page title and slug are generic.

## Not on screen, anywhere

- No organisation, person, meeting or project other than the public ones the data
  itself names: Rebrickable, the set, the parts, the colours.
- No use case attributed to anyone. "Bill of materials" is said as a fact about sets,
  not as somebody's requirement.
- No other dataspaces, mail, chat or calendar in the frame.
- On the end card and in the description: *LEGO® is a trademark of the LEGO Group, which
  does not sponsor, authorize or endorse this video. Data: Rebrickable
  (rebrickable.com/downloads).*

## Outputs

| Output | Shape | Where |
|---|---|---|
| YouTube | Takes A and B cut together, about 2 min, captions burned in, with the 10–15 s face intro the channel uses | Brand channel |
| Short | B4 alone, the 2004 switch, 30–40 s | YouTube Shorts, and the image or clip at the top of a founder X post |
| Direct | The YouTube link with a cover note written per recipient | Off-feed outreach |
| Stills | A1 (the set page) and B4's chart, as posters | Thumbnail, post images |

Scene files: `scenes/rebrickable-walk.mjs` (Take A) and `scenes/rebrickable-assistant.mjs`
(Take B), with the cut and captions in `rebrickable.json`. Each take gets its own track
name as soon as it is recorded, since running `make scene` again overwrites the track.

## Open

- Working title: "The year the grey changed" (the hook) or "What a set is made of"
  (the method).
- Whether B3, the trace, stays in. It shows that the assistant is a plan, not a guess.
  It costs two seconds and shows terms a business viewer won't know.
