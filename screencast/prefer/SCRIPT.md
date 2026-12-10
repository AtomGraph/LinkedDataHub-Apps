# PREFER in LinkedDataHub — narration script (draft 2)

A short film for the PREFER ontology's authors: the ontology loaded into a LinkedDataHub dataspace, the
competency question from its paper (arXiv 2602.16755) answered as a live query, and what describing six runs
in its terms showed the ontology does not yet say. About two and a half minutes, one take of
`scenes/prefer-film.mjs` against the `demo/prefer` dataspace. Voice, synthesis, pacing and mix are the
overview's (`overview/SCRIPT.md`, Production notes):

```bash
node overview/voice.mjs prefer/SCRIPT.md
make scene SCENE=prefer-film BASE=https://localhost:4443 CERT_FILE=… CERT_PASSWORD_FILE=…
node render/overview.mjs prefer/cut.json
```

## The question

| # | On screen | Narration |
|---|---|---|
| P1 | The home page: the title and the intro | This is a LinkedDataHub dataspace built on the PREFER ontology alone. Its forms, views and queries come from PREFER's own classes and properties. |
| P2 | The intro's second paragraph | The data is six fermentation runs producing L-tyrosine in E. coli. Two are published five litre runs. Four are sample runs in an Ambr250, made up for this demo and labelled as such. |
| P3 | The competency question, quoted from the paper | The PREFER paper gives this as a question the ontology should answer: all rates for runs in 250 millilitre and five litre bioreactors, for tyrosine products. |
| P4 | The productivity chart | Here it is as a live SPARQL query over the runs. Each bar is PREFER's compound production rate variable, read from the run it is about. |
| P5 | The table of all rates, by bioreactor | And here are all the rates, grouped by bioreactor, each named by its PREFER class and given with its unit. |

## The data

| # | On screen | Narration |
|---|---|---|
| P6 | Experiments, the Li et al. experiment, a run's page with its process variables | Each run has a page of its own, with its experiment, bioreactor, strain, product from ChEBI and calculated process variables. |
| P7 | The experiment's runs; Create opens the run form derived from PREFER; the form is closed | New runs are entered from the experiment's own list, in a form derived from PREFER. |

## What the question needed

| # | On screen | Narration |
|---|---|---|
| P8 | The home page's gaps section | To answer the question, this dataspace had to add three things of its own: the size of a vessel, a scale that tells 250 millilitres from five litres, and a link from a run to its rates. |
| Z1 | The closing card | A dataspace like this tests an ontology against its own competency questions. LinkedDataHub is open source, at linkeddatahub.com. |

## Takes

| Take | Shots | Notes |
|---|---|---|
| `prefer-film` | P1–P8, Z1 | `scenes/prefer-film.mjs`, 2×, light; holds each shot for its line from `tracks/prefer/voice.json` |

## Pronunciation

| Written | Spoken |
|---|---|
| LinkedDataHub | Linked Data Hub |
| linkeddatahub.com | linked data hub dot com |
| SPARQL | sparkle |
| ChEBI | chebby |
| Ambr250 | Ambr two-fifty |
| E. coli | E coli |
| L-tyrosine | L tyrosine |
