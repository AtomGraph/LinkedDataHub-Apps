#!/usr/bin/env bash
# Harvests papers from arXiv's OAI-PMH endpoint into the dataspace's arxiv/ container (harvest/harvest.py).
# Arguments go to the harvester, e.g.
#
#     ./harvest.sh --set cs:cs:DB --keywords "RDF, SPARQL, knowledge graph" --from-date 2026-11-01
#
# Reads LDH_BASE, LDH_CERT_FILE (the owner's PKCS12 keystore, or a PEM file), LDH_CERT_PASSWORD and optionally
# LDH_PROXY (where the dataspace accepts a client certificate, e.g. https://papers.linkeddatahub.com:5443/), as
# install.sh does. Needs uv (https://docs.astral.sh/uv/), which installs the harvester's Python dependencies
# on first run. A paper already in the container is skipped, so re-running a harvest converges.
set -euo pipefail

app_dir="$(cd "$(dirname "$0")" && pwd)"
command -v uv >/dev/null || { echo "uv not found on PATH: https://docs.astral.sh/uv/" >&2; exit 1; }
harvest() { exec uv run --quiet --project "$app_dir/harvest" python "$app_dir/harvest/harvest.py" "$@"; }

case " $* " in *" -h "*|*" --help "*) harvest --help ;; esac

: "${LDH_BASE:?Base URI of the dataspace, e.g. https://papers.localhost/}"
: "${LDH_CERT_FILE:?PKCS12 keystore or PEM file of the owner}"
: "${LDH_CERT_PASSWORD:?Password of the certificate}"

LDH_CERT_FILE=$(realpath "$LDH_CERT_FILE")
export LDH_CERT_FILE

harvest --container "${LDH_BASE%/}/arxiv/" "$@"
