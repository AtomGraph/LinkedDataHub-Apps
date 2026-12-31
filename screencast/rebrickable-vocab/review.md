# Rebrickable screencast, take C: the narration script, for review

## What this is

A narrated screencast, 3 min 36 s, of LinkedDataHub, an open-source Knowledge Graph application
platform, showing one thing: a person writes a small vocabulary over a dataset in the browser and
then classifies the data with it, by hand and then through an assistant. The dataset is
Rebrickable's public LEGO catalogue (28,000 sets, 64,000 parts), loaded as a LinkedDataHub
dataspace by an AI coding agent working from Rebrickable's download.

- **Audience**: people who own or run product data at a company, not developers. They know what a
  catalogue, a product line and a classification are. They do not know RDF, SKOS or SPARQL and
  must not need to.
- **Distribution**: YouTube on the company channel, and the link sent directly with a short cover
  note per recipient. Nothing in the film names a recipient.
- **Form**: screen recording of the real application at 2× scale, a synthesised male voice
  (ElevenLabs, "Daniel", British English) reading the lines below, subtitles from the same text,
  quiet music under the voice. No face, no slides apart from a closing card.
- **Measured pace of the voice**: about 135 words a minute; a line of 25 words holds its shot 11 s.
- **What the film must not do**: overstate what the AI agent did (it wrote the data mappings, the
  ontology and the pages, directed by a person; "autonomously" would overstate it); name RDF terms
  beyond the two the script already names, SKOS and Web-Algebra; make claims with numbers that
  are not on screen.

## The lines, in order, with what is on screen

Times are on the film's timeline. "Shot" is how long the picture lasts; "line" is how long the
voice takes. Where the shot is longer than its line, the picture runs on in silence (typing,
scrolling, the assistant working).

| # | At | Shot | Line | On screen | Narration |
|---|---|---|---|---|---|
| W1 | 0:00 | 15.0 s | 13.5 s | The dataspace's front page: an introduction, then "Newest sets", a grid of set photographs | This is Rebrickable's public LEGO database as a LinkedDataHub dataspace: 28,000 sets, 64,000 parts, 17,000 minifigures, their colours and their themes. |
| W2 | 0:15 | 12.4 s | 10.9 s | King's Castle (1984): the box photograph, its facts, then its parts as a grid of part photographs, scrolled | An AI agent built it from Rebrickable's download: the mappings, the ontology and every page you see. Nobody wrote a page by hand. |
| W3 | 0:27 | 6.6 s | 5.1 s | The 2×4 brick's own page, then its "Colors" view: the same brick photographed in every colour | Every set lists its parts, and every part the colours it was made in. |
| W4 | 0:34 | 8.6 s | 7.1 s | On the set's page the pointer goes to its Subject, "Lion Knights", clicks; the theme's page opens with a tree of all themes beside it, Lion Knights highlighted under Castle | The themes are a vocabulary: a hierarchy of concepts, which the dataspace shows as a tree. |
| T1 | 0:43 | 14.5 s | 12.9 s | The tree of themes scrolls from Castle past City to Space | The themes came with the data, and they answer one question: which product line. Ask a different one, which sets are vehicles, in any line, and you need a vocabulary of your own. |
| T2 | 0:57 | 3.9 s | 1.3 s | The breadcrumb at the top; Taxonomies is clicked; a page listing the taxonomies | So, write one. |
| V1 | 1:01 | 4.5 s | 2.2 s | A scheme page titled "Play features", empty: its "Concepts in scheme" list has nothing in it, with a Create button | A new scheme: play features. |
| V2 | 1:05 | 21.6 s | 5.0 s | Create opens a dialog; the container is picked in a lookup; "Vehicles" typed as the preferred label; a second label added through a picker, "Køretøjer", tagged da; saved; Vehicles appears in the list | Its concepts, each with a preferred label, in as many languages as needed. |
| V2b | 1:27 | 9.1 s | silent | The same dialog twice more at 3.5× speed: Buildings, then Creatures | |
| V3 | 1:36 | 7.0 s | 2.8 s | Create again; Save pressed with no label; the label field marked in red, the dialog stays | A concept without a label isn't accepted. |
| V4 | 1:43 | 23.2 s | 2.6 s | Create once more: "Motorized" typed; in "Has broader" the lookup offers Vehicles, which is picked; saved; then Vehicles' own page, with Motorized under "Narrower concepts" | And a hierarchy, built the same way. |
| V5 | 2:06 | 30.9 s | 5.9 s | A Space set's page; Edit; a Subject field added; "Vehicles" typed, picked from the lookup; saved, Vehicles among the set's facts. The same on a City set | Now classify the data with it. A Space set is a vehicle; so is a City one. |
| A1 | 2:37 | 15.0 s | 3.1 s | The Vehicles page; the Assistant opened; typed: "Every set with Space Shuttle in its title is a vehicle: add Vehicles to its subjects"; sent | Two by hand. For the rest, ask. |
| A2w | 2:52 | 3.0 s | silent | The assistant working, played at 34× | |
| A2 | 2:55 | 8.2 s | 6.6 s | The plan it answers with, as a tree of operations, and an Execute button; the pointer on Execute | The assistant answers with a plan, in Web-Algebra, and nothing changes until someone executes it. |
| A3w | 3:03 | 2.0 s | silent | Executing, played at 12× | |
| A3 | 3:05 | 6.5 s | 4.9 s | The answer: "Vehicles was added as a subject to 18 sets whose titles contain Space Shuttle", with each written document listed | Executed, it makes the same writes a person would, under the same permissions. |
| V6 | 3:12 | 11.7 s | 8.1 s | The Vehicles page reloaded: the conversation is now a block on it; then its "Sets" list, Space Shuttle sets and the two done by hand, from several product lines | The conversation stays, a block of the page. And the concept's page lists what it classifies, across product lines. |
| Z1 | 3:24 | 13.1 s | 10.1 s | The Play features page; the download menu opened: RDF/XML, Turtle, JSON-LD; a closing card fades in: "Write a vocabulary over your data.", linkeddatahub.com, github.com/AtomGraph/LinkedDataHub, Apache 2.0 | Written in the browser, stored as SKOS, and yours to download. LinkedDataHub is open source, at linkeddatahub.com. |

## Pronunciation given to the voice

LinkedDataHub as "Linked Data Hub"; linkeddatahub.com as "linked data hub dot com"; SKOS as "skoss";
Web-Algebra as "Web Algebra"; 2×4 as "two-by-four"; Rebrickable as "Re-brick-able".

## The rules the lines are held to

From the author's own writing rules, which apply to the script as to his book:

1. Plain sentences. One idea per sentence. At most one colon. A sentence over about 35 words is
   suspect. Keep "because" and "so" and concrete referents rather than compressing.
2. Never lengthen. An edit that makes a line longer needs a reason.
3. No imported metaphors; no meta-narration, no drumroll, no staged questions.
4. No LLM tics: preemptive denials ("this is not X"); the "X stops being A and becomes B" formula;
   a closing slogan that restates what was just said; drumroll setups ("one more thing", "hold
   that"); "exactly"/"precisely" as intensifiers; asserting obviousness; appeals to "the
   literature"; quantitative claims not on screen.
5. A line holds its shot: at 135 words a minute, 30 words is the ceiling for any one line.

## Changes already proposed, not yet applied

| # | Old | Proposed | Why |
|---|---|---|---|
| T1 | The themes came with the data, and they answer one question: which product line. Ask a different one, which sets are vehicles, in any line, and you need a vocabulary of your own. | The themes came with the data. They say which product line a set belongs to, and nothing else. Which sets are vehicles, across every line, they cannot say. That takes another vocabulary. | A staged question inside the sentence, and a clause chain holding the verb to the end; the author called it weird. |
| V4 | And a hierarchy, built the same way. | Motorized goes under Vehicles, and the tree follows. | A fragment that names nothing on screen; the author called it annoying. |
| A1 | Two by hand. For the rest, ask. | Two by hand. The rest, the assistant does. | Borderline drumroll fragment. Optional. |
| W2 | …and every page you see. Nobody wrote a page by hand. | …and every page you see. | The second sentence restates the first as a slogan. Optional. |

## What to review

1. Tics and register, line by line, against the rules above. Name the line and the shape.
2. Whether each line says what its picture shows, no more. A line that promises something the
   shot does not show is a defect.
3. Whether a viewer who has never heard of RDF follows the whole thing. Flag any word that would
   lose them.
4. Pacing. Three shots run long past their lines in silence: V2 (21.6 s for a 5 s line), V4
   (23.2 s for 2.6 s), V5 (30.9 s for 5.9 s). Say whether the silence reads as "watch this
   happen" or as dead air, and whether a line should be split to cover it.
5. The claim in W2, as a claim. The agent (Claude Code) wrote the ETL, the ontology and the views,
   directed by a person. Is "Nobody wrote a page by hand" true as the viewer will hear it?
6. The close, Z1. It carries the one call to action. Say whether it lands.

Reply with the line id, the problem in one sentence, and a replacement of equal or shorter length.
