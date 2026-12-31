#!/usr/bin/env bash
# Installs the Papers dataspace onto a LinkedDataHub instance with the ldh CLI: makes it public and creates
# the arxiv/ container (arxiv.ttl) that harvest.sh fills with papers from arXiv.
#
# Reads LDH_BASE, LDH_CERT_FILE, LDH_CERT_PASSWORD and optionally LDH_PROXY; `make install` prompts for them.
# Re-running converges: make-public writes the same grants again, and the container is written again.
set -euo pipefail

app_dir="$(cd "$(dirname "$0")" && pwd)"
. "$app_dir/../lib/ldh-app.sh"
ldh_app_require_env

ldh_app_step "Creating authorization to make the app public"
ldh admin make-public

ldh_app_step "Writing the ArXiv container"
# PUT, so a re-run brings an installed container's view up to date; the papers in it are documents of their own
ldh put "${LDH_BASE}arxiv/" "$app_dir/arxiv.ttl"
