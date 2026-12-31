#!/usr/bin/env bash
# Installs the app onto a LinkedDataHub instance with the ldh CLI: makes it public, installs the
# namespace ontology, pushes the document tree (the vendored PREFER release among it, as ontology/),
# imports PREFER from that document into the admin application with its class constructors derived,
# and imports it into the namespace so the forms and views use it.
#
# Reads LDH_BASE, LDH_CERT_FILE, LDH_CERT_PASSWORD and optionally LDH_PROXY; `make install` prompts
# for them. Re-running converges: the PREFER document is PUT empty before each import, and the other
# documents are PUT too.
set -euo pipefail

app_dir="$(cd "$(dirname "$0")" && pwd)"
. "$app_dir/../../lib/ldh-app.sh"
ldh_app_require_env

# the ontology import needs the URI of the admin document it writes, so read the admin base the
# dataspace advertises
admin_base=$(ldh get --head --accept text/turtle "$LDH_BASE" | tr ',' '\n' \
    | sed -n 's|.*<\([^>]*\)>; rel="https://w3id.org/atomgraph/linkeddatahub/dataspaces#admin".*|\1|p')
: "${admin_base:?The dataspace advertises no admin application}"
prefer_doc="${admin_base}ontologies/prefer/"

ldh_app_step "Creating authorization to make the app public"
ldh admin make-public

ldh_app_step "Installing the namespace ontology"
ldh_app_import_ns "$app_dir/admin/model"

ldh_app_step "Pushing documents and files"
ldh push --dir "$app_dir" "$LDH_BASE"

ldh_app_step "Importing PREFER with its class constructors"
ldh put "$prefer_doc" "$app_dir/admin/ontologies/prefer.ttl"
ldh admin import ontology --source "${LDH_BASE}ontology/" --graph "$prefer_doc"

ldh_app_step "Importing PREFER into the namespace"
ldh admin add ontology-import --import "http://purl.obolibrary.org/obo/prefer/prefer-base.owl" "${admin_base}ontologies/namespace/"
ldh admin clear ontology --ontology "${LDH_BASE}ns#"
