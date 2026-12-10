# PlantConnectome in LinkedDataHub — narration script (draft 3)

A short film for PlantConnectome's authors: their knowledge graph loaded into a LinkedDataHub dataspace, one
question a plant biologist would ask of it, and the assistant answering it from the data. About two minutes,
two takes of `scenes/plantconnectome-film.mjs` against the `plantconnectome.localhost:4443` dataspace. Voice,
synthesis, pacing and mix are the overview's (`overview/SCRIPT.md`, Production notes), as for PREFER:

```bash
node overview/voice.mjs plantconnectome/SCRIPT.md
make scene SCENE=plantconnectome-film BASE=https://plantconnectome.localhost:4443 FLAGS=--anonymous
make scene SCENE=plantconnectome-film BASE=https://plantconnectome.localhost:4443 FLAGS="--take assistant" CERT_FILE=… CERT_PASSWORD_FILE=…
node render/overview.mjs plantconnectome/cut.json
```

The data is the full knowledge graph from https://plant.connectome.tools/download, credited on screen and in
the description (Data credit, below). Nothing on screen names the recipient; the cover note does that.

## The question

| # | On screen | Narration |
|---|---|---|
| P1 | The home page: the title and the intro | This is PlantConnectome as a LinkedDataHub dataspace. It is a knowledge graph of plant biology, mined from the literature: 4.8 million statements from 71,136 PubMed papers. |
| P2 | The species chart, then the loci chart below it | Species are linked to NCBI Taxonomy, and Arabidopsis genes to their locus codes. |
| P3 | The loci chart, the pointer on its second bar, AT5G10140 | The second most-studied locus is FLC, FLOWERING LOCUS C, a repressor of flowering. Which genes does it repress, and in how many papers? |

## The evidence

| # | On screen | Narration |
|---|---|---|
| P4 | Back up to the intro; click "FLC network": the FLC statements table under the page's graph | Here are FLC's regulatory statements, one row each. The table lists the claims, but counting papers per gene takes a query. |
| P5 | Click FLC in the page's intro: the gene page, its names, locus code, Araport link and statement count | FLC's own page has its names, its locus code, a link to Araport and its 3,608 statements. |
| P6 | Click one statement: its row in the paper's document, the relation, the basis, the species and the section it came from | Each statement is kept with its paper, the section it was extracted from, and the evidence it rests on. |

## The answer

| # | On screen | Narration |
|---|---|---|
| A1 | On FLC's page, open the Assistant and ask: "Which genes does this gene repress, and in how many papers each?" | Now the question, asked on FLC's page. |
| A2 | The plan: its steps listed, then run, each step ticked with its time | The assistant answers with a plan of queries over the dataspace. Writing it took fourteen seconds, and the wait is cut. The plan and every query in it are shown. |
| A3 | The answer, then the table of repressed genes and paper counts, scrolled | FT has the most support, with 41 papers, then SOC1, with 35. Every name in the table links to its page. |
| A4 | The page in Content mode: the conversation as a block under FLC's statements | The question and the answer stay on FLC's page, as a block of it. |
| Z1 | The closing card | One CSV, mapped to Linked Data with SPARQL and established vocabularies. LinkedDataHub is open source, at linkeddatahub.com. |

A2's minutes and A3's numbers are read from the take of record (the `A2-start` and `A3-start` beats in
`tracks/plantconnectome-film-takeassistant.marks.json`), not from this script: a new take can count differently,
and the lines are rewritten to match before the voice is synthesised. The cut joins `A1-asked` to `A2-start`
with a hard cut, and A2's line says so.

## Closing card

- Eyebrow: PlantConnectome in LinkedDataHub
- Title: A knowledge graph from the literature, as Linked Data.
- Lede: Biolink · PROV-O · BIBO · DoCO · SKOS · NCBI Taxonomy
- Links: linkeddatahub.com (primary), github.com/AtomGraph/LinkedDataHub
- Note: Open source under Apache 2.0

## Data credit

On the closing card under the note, and first in the YouTube description: *Data: PlantConnectome
(plant.connectome.tools), Mutwil lab, Nanyang Technological University. Lim et al., "PlantConnectome: A
knowledge graph database encompassing >71,000 plant articles", The Plant Cell (2025).* Check the author list and
journal against the article before it goes on screen.

## Takes

| Take | Shots | Notes |
|---|---|---|
| `plantconnectome-film` | P1–P6 | Anonymous, 2×, light. One `page.goto`, the home page; every other page is reached by a click: the intro's "FLC network" link, the network page's FLC link, a statement row. Holds each shot for its line from `tracks/plantconnectome/voice.json` |
| `plantconnectome-film --take assistant` | A1–A4 | The owner, since only an agent who can write is offered the Assistant. Opens on FLC's gene page (the scene's bookmark), so the take starts where P5 left off. Removes its chat block from FLC's page once recorded |

## Open before shooting

- [x] **The plan's wait.** A hard cut from the question to the plan, said in A2's line. A shot caption would reach the
      subtitles only.
- [ ] **The question is asked on FLC's page, as "this gene".** Asked by name, the query writer ignored the lookup's
      URIs and scanned every literal, which timed out. The film shows the form that works and claims nothing more.
- [ ] **The assistant's GET-limit fix** (`WEBALGEBRA_TRUSTED_MAX_GET_REQUEST_SIZE`, LinkedDataHub #577) is in the
      running stack: without it the 36-URI query returns 400.
- [x] The graph is not a shot. The view's query returns the statements but not FLC or their objects, so FLC is a hub
      labelled by its URI among URI-labelled nodes, and hiding those leaves unconnected statements. The camera passes it
      on the way to the table. A view that also describes the objects would make it a shot again.
- [x] P7: the row's link lands on the statement in its paper's document. Its passage is the paper section, shown by its
      title ("Introduction"): the data has no passage text, so the line says "section", and the evidence is the basis.
- [ ] A4: confirm the chat block lands on the gene page, not on *Ask PlantConnectome*.
- [ ] The first-time-message cookie is seeded; the welcome dialog cut from the first promo must not appear.
- [ ] Varnish purged after any data or ontology change.

## Pronunciation

| Written | Spoken |
|---|---|
| LinkedDataHub | Linked Data Hub |
| linkeddatahub.com | linked data hub dot com |
| SPARQL | sparkle |
| PlantConnectome | Plant Connectome |
| PubMed | Pub Med |
| FLOWERING LOCUS C | flowering locus C |
| FLC | F L C |
| SOC1 | sock one |
| FT | F T |
| Araport | Ara-port |
| 71,136 | seventy-one thousand, one hundred and thirty-six |
| 3,608 | three thousand, six hundred and eight |
