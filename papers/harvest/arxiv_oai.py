"""Harvest ArXiv papers over OAI-PMH and convert them to schema.org RDF."""

import logging
import re
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date, timedelta
from email.utils import parsedate_to_datetime
from typing import Any, ClassVar, Iterator, Optional

from mcp import types
from rdflib import BNode, Dataset, Literal, Namespace, URIRef
from rdflib.namespace import RDF, XSD
from web_algebra.mcp_tool import MCPTool
from web_algebra.operation import Operation

logger = logging.getLogger(__name__)

SCHEMA = Namespace("http://schema.org/")
OAI_NS = {"oai": "http://www.openarchives.org/OAI/2.0/", "arxiv": "http://arxiv.org/OAI/arXivRaw/"}
USER_AGENT = "LinkedDataHub-Apps-papers/1.0 (https://github.com/AtomGraph/LinkedDataHub-Apps)"


# TeX accent commands and the Unicode combining marks they stand for
TEX_ACCENTS = {"'": "\u0301", "`": "\u0300", "^": "\u0302", '"': "\u0308", "~": "\u0303", "=": "\u0304",
               ".": "\u0307", "u": "\u0306", "v": "\u030C", "H": "\u030B", "c": "\u0327", "k": "\u0328",
               "r": "\u030A", "d": "\u0323", "b": "\u0331"}
# TeX's letters with no base letter to accent
TEX_LETTERS = {"o": "ø", "O": "Ø", "l": "ł", "L": "Ł", "ss": "ß", "aa": "å", "AA": "Å", "ae": "æ", "AE": "Æ",
               "oe": "œ", "OE": "Œ", "i": "ı", "j": "ȷ"}
# \'o, \'{o}, \' o, \c c, \v{s}, \'{\i}: a symbol accent takes the next letter, a letter accent (\c, \v) a group or a
# letter after a space
TEX_ACCENT = re.compile(r"""\\(?:([`'^"~=.])\s*|([uvHckrdb])(?:\s+|(?=\{)))(\{\s*(\\[ij](?![A-Za-z]))\s*\}|\{\s*([A-Za-z])\s*\}|(\\[ij])(?![A-Za-z])\s*|([A-Za-z]))""")
TEX_LETTER = re.compile(r"\\(ss|aa|AA|ae|AE|oe|OE|[oOlLij])(?![A-Za-z])(?:\{\}|\s*)")
TEX_MATH = re.compile(r"(?<!\\)(\$\$.*?(?<!\\)\$\$|\$.*?(?<!\\)\$)", re.S)


def decode_tex(text: str) -> str:
    """Turn the TeX accents and special letters of arXivRaw's metadata into Unicode: R\\'obert V\\'ertesi into
    Róbert Vértesi, {\\"O}zg{\\"u}r into Özgür, \\L{}ukasz into Łukasz. Math between $ signs is left as it is."""
    def accent(m: re.Match) -> str:
        mark = TEX_ACCENTS[m.group(1) or m.group(2)]
        # \i and \j are dotless so that an accent can replace the dot: accented, they are plain i and j
        base = m.group(5) or m.group(7) or (m.group(4) or m.group(6))[1:]
        return base + mark

    def plain(segment: str) -> str:
        segment = TEX_ACCENT.sub(accent, segment)
        segment = TEX_LETTER.sub(lambda m: TEX_LETTERS[m.group(1)], segment)
        # the groups that held an accented letter, {Ö}: TeX source braces without a command in them
        return re.sub(r"\{([^{}\\$]*)\}", r"\1", segment)

    parts = TEX_MATH.split(text)
    decoded = "".join(part if i % 2 else plain(part) for i, part in enumerate(parts))
    return unicodedata.normalize("NFC", decoded)


def split_authors(authors: str) -> list[str]:
    """Split arXivRaw's author string ("A, B, and C", "A and B (MIT)") into names, dropping
    parenthesised affiliations."""
    flat, depth = [], 0
    for ch in authors:
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth = max(depth - 1, 0)
        elif depth == 0:
            flat.append(ch)
    parts = re.split(r",\s*(?:and\s+)?|\s+and\s+", "".join(flat))
    return [" ".join(part.split()) for part in parts if part.strip()]


class ArxivOAIFeed(Operation, MCPTool):
    """
    Harvests papers from ArXiv's OAI-PMH endpoint (metadataPrefix=arXivRaw) and converts them to RDF using
    schema.org vocabulary, one named graph per paper.

    OAI-PMH selects records by set (e.g. cs:cs:DB) and by datestamp, the date the record's metadata last
    changed. It has no keyword search: `keywords` are matched against title and abstract here. With
    `new_only`, only papers first submitted (<created>) within the date range are kept, not older papers
    revised in it.

    arXivRaw, not arXiv: only arXivRaw dates each version, and v1's date is the submission date. The
    arXiv format's <created> is not (it carries a later version's date for revised papers).
    """

    ENDPOINT: ClassVar[str] = "https://oaipmh.arxiv.org/oai"
    MIN_REQUEST_INTERVAL: ClassVar[float] = 3.0  # ArXiv asks for at least 3 seconds between requests
    MAX_RETRIES: ClassVar[int] = 5
    _last_request_time: ClassVar[float] = 0.0

    @classmethod
    def description(cls) -> str:
        return ("Harvests ArXiv papers of an OAI-PMH set (e.g. cs:cs:DB) changed in a date range, optionally "
                "filtered by keywords in title or abstract, as RDF using schema.org vocabulary.")

    @classmethod
    def inputSchema(cls) -> dict:
        return {
            "type": "object",
            "properties": {
                "set": {"type": "string", "description": "OAI-PMH set, e.g. 'cs', 'cs:cs:DB', 'cs:cs:AI'"},
                "from_date": {"type": "string", "description": "Start date, YYYY-MM-DD (default: 7 days ago)"},
                "until_date": {"type": "string", "description": "End date, YYYY-MM-DD (default: today)"},
                "keywords": {"type": "string",
                             "description": "Comma-separated terms; a paper is kept if its title or abstract "
                                            "contains any of them (case-insensitive). Optional."},
                "max_results": {"type": "integer", "description": "Maximum number of papers (default: 10)"},
                "new_only": {"type": "boolean",
                             "description": "Keep only papers first submitted within the date range (default: true)"},
            },
            "required": ["set"],
        }

    def execute(self, set_spec: Literal, from_date: Optional[Literal] = None,
                until_date: Optional[Literal] = None, keywords: Optional[Literal] = None,
                max_results: Optional[Literal] = None, new_only: Optional[Literal] = None) -> Dataset:
        until = date.fromisoformat(str(until_date)) if until_date else date.today()
        since = date.fromisoformat(str(from_date)) if from_date else until - timedelta(days=7)
        limit = int(max_results.toPython()) if max_results is not None else 10
        only_new = bool(new_only.toPython()) if new_only is not None else True
        terms = [t.strip() for t in str(keywords).split(",") if t.strip()] if keywords else []
        pattern = re.compile("|".join(r"\b" + re.escape(t) + r"\b" for t in terms), re.I) if terms else None

        ds = Dataset()
        kept = seen = 0
        for paper in self._records(str(set_spec), since, until):
            seen += 1
            if only_new and not (since.isoformat() <= paper["created"] <= until.isoformat()):
                continue
            if pattern and not pattern.search(paper["title"] + " " + paper["abstract"]):
                continue
            self._add_paper(ds, paper)
            kept += 1
            if kept >= limit:
                break

        logger.info("Kept %d of %d harvested records", kept, seen)
        return ds

    def _records(self, set_spec: str, since: date, until: date) -> Iterator[dict]:
        """Yield the papers of ListRecords, following resumption tokens."""
        params = {"verb": "ListRecords", "metadataPrefix": "arXivRaw", "set": set_spec,
                  "from": since.isoformat(), "until": until.isoformat()}
        while params:
            root = ET.fromstring(self._fetch(self.ENDPOINT + "?" + urllib.parse.urlencode(params)))

            error = root.find("oai:error", OAI_NS)
            if error is not None:
                if error.get("code") == "noRecordsMatch":
                    return
                raise RuntimeError(f"OAI-PMH error {error.get('code')}: {(error.text or '').strip()}")

            for record in root.iterfind("oai:ListRecords/oai:record", OAI_NS):
                header = record.find("oai:header", OAI_NS)
                meta = record.find("oai:metadata/arxiv:arXivRaw", OAI_NS)
                if meta is None or (header is not None and header.get("status") == "deleted"):
                    continue
                yield self._parse(meta)

            token = root.find("oai:ListRecords/oai:resumptionToken", OAI_NS)
            token_text = (token.text or "").strip() if token is not None else ""
            params = {"verb": "ListRecords", "resumptionToken": token_text} if token_text else None

    @staticmethod
    def _parse(meta: ET.Element) -> dict:
        def text(path: str) -> str:
            return decode_tex(" ".join((meta.findtext(path, default="", namespaces=OAI_NS) or "").split()))

        version_dates = sorted(
            parsedate_to_datetime(d.text).date().isoformat()
            for d in meta.iterfind("arxiv:version/arxiv:date", OAI_NS) if d.text)

        return {
            "id": text("arxiv:id"),
            "created": version_dates[0] if version_dates else "",
            "updated": version_dates[-1] if len(version_dates) > 1 else "",
            "title": text("arxiv:title"),
            "abstract": text("arxiv:abstract"),
            "categories": text("arxiv:categories").split(),
            "authors": split_authors(text("arxiv:authors")),
            "doi": text("arxiv:doi"),
            "journal_ref": text("arxiv:journal-ref"),
            "license": text("arxiv:license"),
        }

    @staticmethod
    def _add_paper(ds: Dataset, paper: dict) -> None:
        """Add a paper as a schema:ScholarlyArticle blank node in its own named graph."""
        arxiv_id = paper["id"]
        g = ds.graph(URIRef(f"http://arxiv.org/paper/{arxiv_id}"))
        p = g.resource(BNode())
        p.set(RDF.type, SCHEMA.ScholarlyArticle)
        p.set(SCHEMA.identifier, Literal(arxiv_id))
        p.set(SCHEMA.url, URIRef(f"https://arxiv.org/abs/{arxiv_id}"))
        p.set(SCHEMA.encoding, URIRef(f"https://arxiv.org/pdf/{arxiv_id}"))
        if paper["title"]:
            p.set(SCHEMA.headline, Literal(paper["title"]))
            p.set(SCHEMA.name, Literal(paper["title"]))
        if paper["abstract"]:
            p.set(SCHEMA.abstract, Literal(paper["abstract"]))
        for name in paper["authors"]:
            author = g.resource(BNode())
            author.set(RDF.type, SCHEMA.Person)
            author.set(SCHEMA.name, Literal(name))
            p.add(SCHEMA.author, author.identifier)
        if paper["authors"]:
            # schema:author is a set, so the authors' order lives here, as the credit an attribution needs
            names = paper["authors"]
            p.set(SCHEMA.creditText, Literal(names[0] if len(names) == 1 else ", ".join(names[:-1]) + " and " + names[-1]))
        if paper["created"]:
            p.set(SCHEMA.datePublished, Literal(paper["created"], datatype=XSD.date))
        if paper["updated"]:
            p.set(SCHEMA.dateModified, Literal(paper["updated"], datatype=XSD.date))
        for category in paper["categories"]:
            p.add(SCHEMA.keywords, Literal(category))
        if paper["doi"]:
            p.set(SCHEMA.sameAs, URIRef(f"https://doi.org/{paper['doi']}"))
        if paper["license"]:
            p.set(SCHEMA.license, URIRef(paper["license"]))
        if paper["journal_ref"]:
            issue = g.resource(BNode())
            issue.set(RDF.type, SCHEMA.PublicationIssue)
            issue.set(SCHEMA.name, Literal(paper["journal_ref"]))
            p.set(SCHEMA.isPartOf, issue.identifier)

    def _fetch(self, url: str) -> str:
        """GET with ArXiv's 3-second spacing, honouring OAI-PMH flow control (503 + Retry-After)."""
        for attempt in range(self.MAX_RETRIES):
            wait = ArxivOAIFeed._last_request_time + self.MIN_REQUEST_INTERVAL - time.time()
            if wait > 0:
                time.sleep(wait)
            logger.info("Fetching %s", url)
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": USER_AGENT})) as r:
                    return r.read().decode("utf-8")
            except urllib.error.HTTPError as e:
                if e.code not in (429, 503) or attempt == self.MAX_RETRIES - 1:
                    raise
                retry_after = e.headers.get("Retry-After", "")
                delay = int(retry_after) if retry_after.isdigit() else 10 * (attempt + 1)
                logger.warning("ArXiv OAI-PMH answered %d, retrying in %d s", e.code, delay)
                time.sleep(delay)
            finally:
                ArxivOAIFeed._last_request_time = time.time()
        raise RuntimeError("unreachable")

    def execute_json(self, arguments: dict, variable_stack: list = None) -> Dataset:
        def argument(name: str):
            if name not in arguments:
                return None
            return Operation.json_to_rdflib(
                Operation.process_json(self.settings, arguments[name], self.context, variable_stack))

        return self.execute(argument("set"), argument("from_date"), argument("until_date"),
                            argument("keywords"), argument("max_results"), argument("new_only"))

    def mcp_run(self, arguments: dict, context: Any = None) -> list[types.TextContent]:
        def lit(name: str, datatype=None):
            return Literal(arguments[name], datatype=datatype) if arguments.get(name) is not None else None

        ds = self.execute(Literal(arguments["set"]), lit("from_date"), lit("until_date"), lit("keywords"),
                          lit("max_results", XSD.integer), lit("new_only", XSD.boolean))
        return [types.TextContent(type="text", text=ds.serialize(format="trig"))]
