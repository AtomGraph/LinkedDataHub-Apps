"""Harvests papers from arXiv's OAI-PMH endpoint into a LinkedDataHub container.

Every paper gets an item with its metadata (CC0 at arXiv); a paper whose license allows republishing
it (CC BY, CC BY-SA, CC0 by default) also gets a metadata object block, an attribution block, its HTML
sections (cleaned up by arxiv-to-xhtml.xsl) and its figures, uploaded into the item. Formerly
AtomGraph/LinkedDataHub-Bots.
"""

import warnings
# Suppress Pydantic warning from web_algebra
warnings.filterwarnings("ignore", category=UserWarning, module="pydantic._internal._generate_schema")

import argparse
import os
import posixpath
import socket
import sys
import tempfile
import urllib.parse
from pathlib import Path
import urllib.request
import urllib.error
from datetime import datetime
from contextlib import contextmanager
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.serialization import pkcs12
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field
import rdflib
from rdflib import Literal, Namespace, URIRef
from rdflib.graph import DATASET_DEFAULT_GRAPH_ID
from rdflib.namespace import RDF, XSD
from tqdm import tqdm
from lxml import etree
import html5lib
from arxiv_oai import ArxivOAIFeed
from web_algebra.operations.linkeddatahub.create_item import CreateItem
from web_algebra.operations.linkeddatahub.content.add_xhtml_block import AddXHTMLBlock
from web_algebra.operations.linkeddatahub.content.add_object_block import AddObjectBlock
from web_algebra.operations.linkeddatahub.add_file import AddFile
from web_algebra.operations.linked_data.post import POST
from web_algebra.exceptions import WriteRefusedError

SCHEMA = Namespace("http://schema.org/")
XHTML_NS = "http://www.w3.org/1999/xhtml"
MATHML_NS = "http://www.w3.org/1998/Math/MathML"
USER_AGENT = "LinkedDataHub-Apps-papers/1.0 (https://github.com/AtomGraph/LinkedDataHub-Apps)"
HTTP_PRECONDITION_FAILED = 412

# The licenses under which a paper's full text (its HTML sections and figures) may be republished with attribution:
# CC BY, CC BY-SA and CC0, any version. Metadata, which arXiv makes available under CC0, is pushed for every paper. Not by
# default: arXiv's non-exclusive distribution license, which licenses arXiv alone; NC, since publishing may be commercial
# use; ND, since the HTML is restructured. --full-text-licenses widens or narrows the list.
DEFAULT_FULL_TEXT_LICENSES = (
    "http://creativecommons.org/licenses/by/",
    "http://creativecommons.org/licenses/by-sa/",
    "http://creativecommons.org/publicdomain/zero/",
)


def parse_date_to_arxiv_format(date_str: str) -> str:
    """Parse various date formats and convert to arXiv format (YYYYMMDDHHMM).

    Supported input formats:
    - YYYY-MM-DD (time defaults to 00:00)
    - YYYYMMDD (time defaults to 00:00)
    - YYYY-MM-DD HH:MM
    - YYYYMMDDHHMM (native arXiv format, returned as-is)

    Args:
        date_str: Date string in one of the supported formats

    Returns:
        Date in arXiv format (YYYYMMDDHHMM)

    Raises:
        ValueError: If date format is not recognized
    """
    date_str = date_str.strip()

    # Try native arXiv format first (YYYYMMDDHHMM)
    if len(date_str) == 12 and date_str.isdigit():
        return date_str

    # Try YYYYMMDD format
    if len(date_str) == 8 and date_str.isdigit():
        return date_str + "0000"

    # Try YYYY-MM-DD format
    try:
        dt = datetime.strptime(date_str, "%Y-%m-%d")
        return dt.strftime("%Y%m%d0000")
    except ValueError:
        pass

    # Try YYYY-MM-DD HH:MM format
    try:
        dt = datetime.strptime(date_str, "%Y-%m-%d %H:%M")
        return dt.strftime("%Y%m%d%H%M")
    except ValueError:
        pass

    raise ValueError(
        f"Invalid date format: '{date_str}'. "
        f"Supported formats: YYYY-MM-DD, YYYYMMDD, YYYY-MM-DD HH:MM, or YYYYMMDDHHMM"
    )


def fetch_arxiv_html(arxiv_id: str) -> tuple[str, str] | None:
    """Fetch the HTML version of an ArXiv paper.

    Args:
        arxiv_id: ArXiv ID, with or without version (e.g. "2510.12134" or "2510.12134v1")

    Returns:
        (HTML content, the URL it was served from after redirects), or None if there is no HTML version
    """
    url = f"https://arxiv.org/html/{arxiv_id}"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req) as response:
            return response.read().decode('utf-8'), response.geturl()
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise


def extract_sections(html_content: str) -> list[tuple[str, etree._Element, str]]:
    """Extract sections from ArXiv HTML.

    Args:
        html_content: Full HTML document as string

    Returns:
        List of tuples (section_id, section_element, section_title)
    """
    # ArXiv serves HTML5, which is not well-formed XML. html5lib parses it as a browser does and puts
    # the elements in the XHTML namespace (and <math> in MathML's), as an XHTML block needs them.
    root = html5lib.parse(html_content, treebuilder="lxml", namespaceHTMLElements=True)
    sections = []

    for section in root.xpath('//h:section[@id][not(ancestor::h:section)]', namespaces={"h": XHTML_NS}):
        section_id = section.get('id')

        # Get section title from first heading
        title_elem = next(iter(section.xpath('.//*[contains(concat(" ", @class, " "), " ltx_title ")]')), None)
        section_title = ""
        if title_elem is not None:
            # Extract text content, removing tags
            section_title = ''.join(title_elem.itertext()).strip()

        sections.append((section_id, section, section_title))

    return sections


# A section into plain semantic HTML: LaTeXML's inline CSS and own list labels go (see the stylesheet)
CLEAN_SECTION = etree.XSLT(etree.parse(str(Path(__file__).with_name("arxiv-to-xhtml.xsl"))))


def wrap_and_serialize_c14n(section: etree._Element) -> str:
    """Wrap section in XHTML div and serialize as canonical XML.

    Args:
        section: Section element to wrap

    Returns:
        C14N 2.0 serialized XHTML string (required for RDF XMLLiterals)
    """
    from copy import deepcopy
    import unicodedata

    # Create wrapper div with XHTML as default namespace (not prefixed)
    wrapper = etree.Element(f"{{{XHTML_NS}}}div", nsmap={None: XHTML_NS})

    # Deep copy the section and clean it up (arxiv-to-xhtml.xsl)
    wrapper.append(deepcopy(section))
    cleaned = CLEAN_SECTION(etree.ElementTree(wrapper)).getroot()

    # Use C14N 2.0 (required for RDF XMLLiterals)
    c14n_xml = etree.canonicalize(cleaned, with_comments=False)

    # Normalize Unicode to NFC form (canonical composition)
    c14n_xml = unicodedata.normalize('NFC', c14n_xml)

    return c14n_xml


class Settings(BaseSettings):
    """Settings read by Web-Algebra's HTTP client (cert_pem_path, cert_password, verify_ssl)."""
    model_config = SettingsConfigDict(env_file=".env", extra="allow")

    cert_pem_path: str | None = Field(default=None, description="Path to PEM file with certificate and private key")
    cert_password: str | None = Field(default=None, description="Password for the certificate's private key")
    verify_ssl: bool = Field(default=False, description="Verify the server certificate (off for self-signed dev stacks)")


def figure_urls(sections: list[tuple[str, etree._Element, str]], html_url: str) -> dict[str, str]:
    """Each distinct <img src> in the sections, resolved against the HTML's URL (data: URLs left out)."""
    urls = {}
    for _, section, _ in sections:
        for img in section.iterfind(f".//{{{XHTML_NS}}}img"):
            src = img.get("src")
            if src and not src.startswith("data:"):
                urls[src] = urllib.parse.urljoin(html_url, src)
    return urls


def upload_figures(add_file: AddFile, item_url: URIRef, figures: dict[str, str]) -> dict[str, str]:
    """Download each figure and upload it into the item. Returns absolute arxiv.org URL -> uploaded file URI;
    a figure that fails is left out, so it stays linked to arxiv.org."""
    uploaded = {}
    with tempfile.TemporaryDirectory(prefix="arxiv-figures-") as tmp:
        for i, url in enumerate(sorted(set(figures.values()))):
            name = posixpath.basename(urllib.parse.urlparse(url).path) or f"figure-{i}"
            local = os.path.join(tmp, f"{i}-{name}")
            try:
                req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
                with urllib.request.urlopen(req) as response, open(local, "wb") as f:
                    f.write(response.read())
                result = add_file.execute(item_url, Literal(local), Literal(name))
                uploaded[url] = str(result.bindings[0]["url"])
            except (WriteRefusedError, urllib.error.URLError, OSError, ValueError) as e:
                print(f"    Figure {name} not uploaded, linked to arxiv.org: {e}")
    return uploaded


def rewrite_figures(sections: list[tuple[str, etree._Element, str]], figures: dict[str, str],
                    uploaded: dict[str, str]) -> None:
    """Point each <img src> at its uploaded copy, or else at its absolute arxiv.org URL."""
    for _, section, _ in sections:
        for img in section.iterfind(f".//{{{XHTML_NS}}}img"):
            src = img.get("src")
            if src in figures:
                img.set("src", uploaded.get(figures[src], figures[src]))


def add_xhtml_section(add_xhtml_block: AddXHTMLBlock, item_url: URIRef, section_id: str,
                      section_elem: etree._Element, section_title: str) -> None:
    """Append one paper section to the item as an XHTML block."""
    xhtml_content = wrap_and_serialize_c14n(section_elem)

    # Workaround for RDFLib (still in 7.6): literal normalization round-trips XMLLiterals through
    # minidom.toxml(), which collapses <div></div> into <div/>. That is not C14N, and LinkedDataHub's
    # Jena refuses the literal. Switch normalization off for as long as the block is built and sent.
    rdflib.NORMALIZE_LITERALS = False
    try:
        add_xhtml_block.execute(
            url=item_url,
            value=Literal(xhtml_content, datatype=RDF.XMLLiteral),
            title=Literal(section_title, datatype=XSD.string) if section_title else None,
            fragment=Literal(section_id, datatype=XSD.string),
        )
    finally:
        rdflib.NORMALIZE_LITERALS = True


def allows_full_text(license_uri, allowed: tuple[str, ...]) -> bool:
    """Whether a paper's license is one of the allowed (prefixes of license URIs, or "any")."""
    if "any" in allowed:
        return True
    if not license_uri:
        return False
    uri = str(license_uri).replace("https://", "http://", 1)
    return any(uri.startswith(prefix.replace("https://", "http://", 1)) for prefix in allowed)


def license_label(license_uri: str) -> str:
    """"CC BY 4.0" for http://creativecommons.org/licenses/by/4.0/, "CC0 1.0" for .../publicdomain/zero/1.0/."""
    url = urllib.parse.urlparse(str(license_uri))
    parts = [p for p in url.path.split("/") if p]
    if url.hostname == "arxiv.org" and parts[:2] == ["licenses", "nonexclusive-distrib"]:
        return "arXiv non-exclusive distribution license"
    if url.hostname != "creativecommons.org":
        return str(license_uri)
    if len(parts) >= 3 and parts[0] == "licenses":
        return f"CC {parts[1].upper()} {parts[2]}"
    if len(parts) >= 3 and parts[:2] == ["publicdomain", "zero"]:
        return f"CC0 {parts[2]}"
    return str(license_uri)


def attribution_section(paper_graph: rdflib.Graph, paper: URIRef) -> etree._Element:
    """The attribution CC licenses require: title, authors, source, license, and that the text was changed."""
    E = lambda tag, *children, **attrs: _element(tag, children, attrs)
    title = str(paper_graph.value(paper, SCHEMA.headline) or paper_graph.value(paper, SCHEMA.name))
    credit = paper_graph.value(paper, SCHEMA.creditText)
    arxiv_id = str(paper_graph.value(paper, SCHEMA.identifier))
    source = str(paper_graph.value(paper, SCHEMA.url) or f"https://arxiv.org/abs/{arxiv_id}")
    license_uri = str(paper_graph.value(paper, SCHEMA.license))
    return E("section",
             E("p",
               E("em", title), f" by {credit}. " if credit else ". ",
               "Originally published on arXiv as ", E("a", f"arXiv:{arxiv_id}", href=source),
               " under the ", E("a", license_label(license_uri), href=license_uri), " license. ",
               "Converted from arXiv's HTML version: inline styles, list markup and figure locations were changed."),
             id="source")


def _element(tag: str, children, attrs: dict) -> etree._Element:
    el = etree.Element(f"{{{XHTML_NS}}}{tag}", nsmap={None: XHTML_NS}, attrib=attrs)
    for child in children:
        if isinstance(child, str):
            if len(el):
                el[-1].tail = (el[-1].tail or "") + child
            else:
                el.text = (el.text or "") + child
        else:
            el.append(child)
    return el


def push_paper(paper_graph: rdflib.Graph, container_url: URIRef, create_item: CreateItem,
               post: POST, add_xhtml_block: AddXHTMLBlock, add_file: AddFile,
               with_sections: bool, upload_images: bool,
               full_text_licenses: tuple[str, ...] = DEFAULT_FULL_TEXT_LICENSES) -> bool:
    """Create an item for one paper, POST its metadata, and append its HTML sections.

    Returns True if the paper was pushed, False if it was skipped.
    """
    paper_bnode = paper_graph.value(predicate=RDF.type, object=SCHEMA.ScholarlyArticle)
    if not paper_bnode:
        print("    Skipping graph without article")
        return False

    arxiv_id = paper_graph.value(paper_bnode, SCHEMA.identifier)
    title = paper_graph.value(paper_bnode, SCHEMA.headline) or paper_graph.value(paper_bnode, SCHEMA.name)
    if not arxiv_id or not title:
        print("    Skipping paper without ArXiv ID or title")
        return False

    print(f"\n{title}\n    ArXiv ID: {arxiv_id}")

    # The item is created only if absent (If-None-Match: *), with the paper as its foaf:primaryTopic <#this>.
    # A paper pushed by an earlier run is left as it is, so re-running a query never duplicates sections.
    try:
        result = create_item.execute(
            container_uri=container_url,
            title=Literal(str(title)),
            slug=Literal(str(arxiv_id)),
            primary_topic=Literal("#this"),
        )
    except WriteRefusedError as e:
        if e.status == HTTP_PRECONDITION_FAILED:
            print("    Already in LinkedDataHub, skipped")
        else:
            print(f"    Error creating item: {e}")
        return False

    item_url = URIRef(result.bindings[0]["url"])
    paper_node = URIRef(str(item_url) + "#this")
    print(f"    Created {item_url}")

    # Replace the paper's blank node with <item#this>
    for p, o in list(paper_graph.predicate_objects(paper_bnode)):
        paper_graph.remove((paper_bnode, p, o))
        paper_graph.add((paper_node, p, o))
    for s, p in list(paper_graph.subject_predicates(paper_bnode)):
        paper_graph.remove((s, p, paper_bnode))
        paper_graph.add((s, p, paper_node))

    try:
        status = post.execute(url=item_url, data=paper_graph).bindings[0]["status"]
        print(f"    Metadata: {len(paper_graph)} triples, POST {status}")
    except (WriteRefusedError, urllib.error.URLError) as e:
        print(f"    Error posting metadata: {e}")
        return True

    if not with_sections:
        return True

    license_uri = paper_graph.value(paper_node, SCHEMA.license)
    if not allows_full_text(license_uri, full_text_licenses):
        print(f"    Metadata only: {license_label(license_uri) if license_uri else 'no license'} "
              f"does not allow republishing the full text")
        return True

    fetched = fetch_arxiv_html(str(arxiv_id))
    if not fetched:
        print("    No HTML version on arxiv.org")
        return True
    html_content, html_url = fetched

    sections = extract_sections(html_content)

    # Figures are relative to the HTML's URL: upload them into the item, or link them to arxiv.org
    figures = figure_urls(sections, html_url)
    uploaded = upload_figures(add_file, item_url, figures) if figures and upload_images else {}
    rewrite_figures(sections, figures, uploaded)
    if figures:
        print(f"    Figures: {len(uploaded)}/{len(set(figures.values()))} uploaded")

    # the paper's metadata first, as an object block showing <item#this>: the same description a metadata-only item
    # shows, kept in sync with the data instead of written out again; then the attribution the license requires
    try:
        AddObjectBlock(settings=add_xhtml_block.settings).execute(item_url, paper_node,
                                                                   fragment=Literal("metadata", datatype=XSD.string))
        add_xhtml_section(add_xhtml_block, item_url, "source", attribution_section(paper_graph, paper_node),
                          "Source and license")
    except (WriteRefusedError, urllib.error.URLError) as e:
        print(f"    Error adding the metadata or attribution block, sections not added: {e}")
        return True

    added = 0
    for section_id, section_elem, section_title in sections:
        try:
            add_xhtml_section(add_xhtml_block, item_url, section_id, section_elem, section_title)
            added += 1
        except (WriteRefusedError, urllib.error.URLError, etree.LxmlError) as e:
            print(f"    Error adding section {section_id} ({section_title[:40]}): {e}")
    print(f"    Sections: {added}/{len(sections)} added")
    return True


@contextmanager
def pem_certificate(cert_file: str, password: str):
    """The certificate as a PEM file, as Web-Algebra's client reads it.

    A PEM file is used as it is. A PKCS12 keystore, the owner's keystore.p12 the ldh CLI reads, is converted
    to a temporary PEM file with the private key encrypted under the same password, readable by this user
    only, and removed afterwards.
    """
    if not cert_file.endswith((".p12", ".pfx")):
        yield cert_file
        return
    key, cert, chain = pkcs12.load_key_and_certificates(Path(cert_file).read_bytes(), password.encode())
    pem = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                            serialization.BestAvailableEncryption(password.encode()))
    for c in [cert, *chain]:
        pem += c.public_bytes(serialization.Encoding.PEM)
    with tempfile.TemporaryDirectory(prefix="papers-harvest-") as tmp:
        path = os.path.join(tmp, "cert.pem")
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, "wb") as f:
            f.write(pem)
        yield path


def connect_through(origin_url: str, proxy_url: str) -> None:
    """Connects every request for origin_url's host and port to proxy_url's instead.

    A deployment may accept client certificates on a listener of its own (LinkedDataHub's port 5443 behind a
    front server that asks browsers for none), while the documents keep their URLs on the default port. Only
    the TCP connection moves: the TLS server name, the Host header and every URL sent stay the origin's.
    """
    origin, proxy = urllib.parse.urlparse(origin_url), urllib.parse.urlparse(proxy_url)
    default_port = {"https": 443, "http": 80}
    source = (origin.hostname, origin.port or default_port[origin.scheme])
    target = (proxy.hostname, proxy.port or default_port[proxy.scheme])
    if source == target:
        return
    create_connection = socket.create_connection

    def redirected(address, *args, **kwargs):
        return create_connection(target if tuple(address[:2]) == source else address, *args, **kwargs)

    socket.create_connection = redirected


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Harvest papers from arXiv's OAI-PMH endpoint into a LinkedDataHub container")
    parser.add_argument("--container", required=True, help="LinkedDataHub container URL, e.g. https://papers.localhost/arxiv/")
    parser.add_argument("--set", dest="oai_set", required=True,
                        help="OAI-PMH set, e.g. cs:cs:DB, cs:cs:AI, cs")
    parser.add_argument("--keywords",
                        help="Comma-separated terms; keep papers whose title or abstract contains any")
    parser.add_argument("--include-revised", action="store_true",
                        help="Also keep older papers revised in the date range, not only new submissions")
    parser.add_argument("--cert", default=os.environ.get("LDH_CERT_FILE"),
                        help="The owner's WebID certificate: PKCS12 keystore or PEM file (default: $LDH_CERT_FILE)")
    parser.add_argument("--cert-password", default=os.environ.get("LDH_CERT_PASSWORD"),
                        help="Password of the keystore, or passphrase of the PEM key (default: $LDH_CERT_PASSWORD)")
    parser.add_argument("--proxy", default=os.environ.get("LDH_PROXY"),
                        help="Where the dataspace accepts a client certificate, when that is not the container's own "
                             "host and port, e.g. https://papers.linkeddatahub.com:5443/: requests for the container's "
                             "origin connect there, their URLs unchanged, as the ldh CLI's --proxy does "
                             "(default: $LDH_PROXY)")
    parser.add_argument("--verify-ssl", action="store_true",
                        help="Verify the server certificate (leave off for a self-signed dev stack)")
    parser.add_argument("--max-results", type=int, default=10, help="Maximum number of papers (default: 10)")
    parser.add_argument("--from-date", help="Papers submitted from this date (YYYY-MM-DD, YYYYMMDD, "
                                            "YYYY-MM-DD HH:MM or YYYYMMDDHHMM; the day counts; default: 7 days "
                                            "before --to-date)")
    parser.add_argument("--to-date", help="Papers submitted up to this date (same formats; default: today)")
    parser.add_argument("--full-text-licenses", default=",".join(DEFAULT_FULL_TEXT_LICENSES),
                        help="Comma-separated license URI prefixes under which a paper's sections and figures are pushed; "
                             "other papers get metadata only. Default: CC BY, CC BY-SA and CC0. 'any' pushes every "
                             "paper's full text, for a private instance")
    parser.add_argument("--no-sections", action="store_true",
                        help="Push metadata only, without the sections of the paper's HTML version")
    parser.add_argument("--no-images", action="store_true",
                        help="Link figures to arxiv.org instead of uploading them into LinkedDataHub")
    args = parser.parse_args()

    if not args.cert or not args.cert_password:
        parser.error("--cert and --cert-password are required (or $LDH_CERT_FILE and $LDH_CERT_PASSWORD)")
    return args


def main() -> int:
    args = parse_args()
    container_url = URIRef(args.container)
    if args.proxy:
        connect_through(args.container, args.proxy)

    try:
        from_date = parse_date_to_arxiv_format(args.from_date) if args.from_date else None
        to_date = parse_date_to_arxiv_format(args.to_date) if args.to_date else None
    except ValueError as e:
        print(f"Error parsing date: {e}", file=sys.stderr)
        return 1

    def iso_day(d: str) -> Literal:
        return Literal(f"{d[0:4]}-{d[4:6]}-{d[6:8]}")

    with pem_certificate(args.cert, args.cert_password) as cert_pem:
        settings = Settings(cert_pem_path=cert_pem, cert_password=args.cert_password, verify_ssl=args.verify_ssl)

        print(f"Harvesting ArXiv OAI-PMH set {args.oai_set}" + (f" for: {args.keywords}" if args.keywords else ""))
        papers = ArxivOAIFeed(settings=settings).execute(
            set_spec=Literal(args.oai_set),
            from_date=iso_day(from_date) if from_date else None,
            until_date=iso_day(to_date) if to_date else None,
            keywords=Literal(args.keywords) if args.keywords else None,
            max_results=Literal(args.max_results),
            new_only=Literal(not args.include_revised),
        )
        # every named graph is a paper; the default graph is empty
        paper_graphs = [g for g in papers.graphs() if g.identifier != DATASET_DEFAULT_GRAPH_ID]
        print(f"Found {len(paper_graphs)} papers, pushing to {container_url}")

        create_item = CreateItem(settings=settings)
        post = POST(settings=settings)
        add_xhtml_block = AddXHTMLBlock(settings=settings)
        add_file = AddFile(settings=settings)

        pushed = 0
        for paper_graph in tqdm(paper_graphs, desc="Papers", unit="paper"):
            if push_paper(paper_graph, container_url, create_item, post, add_xhtml_block, add_file,
                          not args.no_sections, not args.no_images,
                          tuple(p.strip() for p in args.full_text_licenses.split(",") if p.strip())):
                pushed += 1

    print(f"\nDone: pushed {pushed} of {len(paper_graphs)} papers.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
