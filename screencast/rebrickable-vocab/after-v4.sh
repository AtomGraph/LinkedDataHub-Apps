#!/bin/sh
# Puts the Play features scheme where V4 leaves it: after-v2.sh's state plus Motorized, a narrower concept
# under Vehicles. For a shot cut in after V4 (the closing shot of part 1, Z1, which shows the scheme's page
# and its download menu): run restore-scheme.sh, then after-v2.sh, then this.
set -e
cd /Users/martynas/WebRoot/linkeddatahub.com
export LDH_CERT_PASSWORD="$(cat secrets/owner_cert_password.txt)" LDH_CERT_FILE="$PWD/ssl/owner/keystore.p12"
SCHEME=https://rebrickable.localhost/taxonomies/play-features/
AGENT=https://admin.localhost/acl/agents/7d5c04b6-b194-4915-aa5d-caa0419c9433/#this
doc="${SCHEME}motorized/"

printf '<%s#this> <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <http://www.w3.org/2004/02/skos/core#Concept> .
<%s#this> <http://www.w3.org/2004/02/skos/core#inScheme> <%s#this> .
<%s#this> <http://www.w3.org/2004/02/skos/core#broader> <%svehicles/#this> .
<%s#this> <http://www.w3.org/2004/02/skos/core#prefLabel> "Motorized"@en .
<%s> <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <https://w3id.org/atomgraph/linkeddatahub/document-hierarchy#Item> .
<%s> <http://purl.org/dc/terms/title> "Motorized" .
<%s> <http://xmlns.com/foaf/0.1/primaryTopic> <%s#this> .
<%s> <http://www.w3.org/ns/auth/acl#owner> <%s> .
<%s> <http://purl.org/dc/terms/creator> <%s> .
' "$doc" "$doc" "$SCHEME" "$doc" "$SCHEME" "$doc" "$doc" "$doc" "$doc" "$doc" "$doc" "$AGENT" "$doc" "$AGENT" \
  | ldh put --content-type application/n-triples "$doc" >/dev/null
echo "  Motorized created under Vehicles"
for v in varnish-frontend varnish-end-user varnish-admin; do docker compose exec -T "$v" varnishadm 'ban req.url ~ .' >/dev/null 2>&1; done
echo "Play features: after V4"
