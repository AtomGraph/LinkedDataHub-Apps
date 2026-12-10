#!/bin/sh
# Puts the Play features scheme where V2 leaves it, for a take that starts after V2: the snapshot
# (restore-scheme.sh) plus what V2 writes on camera, Vehicles' Danish label and the two other top
# concepts, Buildings and Creatures. A shot cut in after V2 (V3, V4, V5 onwards) then shows the scheme
# V2 made, three concepts in its view and both labels on Vehicles, not the snapshot's one concept.
set -e
cd /Users/martynas/WebRoot/linkeddatahub.com
export LDH_CERT_PASSWORD="$(cat secrets/owner_cert_password.txt)" LDH_CERT_FILE="$PWD/ssl/owner/keystore.p12"
SCHEME=https://rebrickable.localhost/taxonomies/play-features/
AGENT=https://admin.localhost/acl/agents/7d5c04b6-b194-4915-aa5d-caa0419c9433/#this

printf 'INSERT DATA { <%svehicles/#this> <http://www.w3.org/2004/02/skos/core#prefLabel> "Køretøjer"@da }' "$SCHEME" | ldh patch "${SCHEME}vehicles/" >/dev/null
echo "  Vehicles: Danish label"

for name in Buildings Creatures; do
    slug=$(printf '%s' "$name" | tr '[:upper:]' '[:lower:]')
    doc="${SCHEME}${slug}/"
    printf '<%s#this> <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <http://www.w3.org/2004/02/skos/core#Concept> .
<%s#this> <http://www.w3.org/2004/02/skos/core#inScheme> <%s#this> .
<%s#this> <http://www.w3.org/2004/02/skos/core#topConceptOf> <%s#this> .
<%s#this> <http://www.w3.org/2004/02/skos/core#prefLabel> "%s"@en .
<%s> <http://www.w3.org/1999/02/22-rdf-syntax-ns#type> <https://w3id.org/atomgraph/linkeddatahub/document-hierarchy#Item> .
<%s> <http://purl.org/dc/terms/title> "%s" .
<%s> <http://xmlns.com/foaf/0.1/primaryTopic> <%s#this> .
<%s> <http://www.w3.org/ns/auth/acl#owner> <%s> .
<%s> <http://purl.org/dc/terms/creator> <%s> .
' "$doc" "$doc" "$SCHEME" "$doc" "$SCHEME" "$doc" "$name" "$doc" "$doc" "$name" "$doc" "$doc" "$doc" "$AGENT" "$doc" "$AGENT" \
      | ldh put --content-type application/n-triples "$doc" >/dev/null
    echo "  $name created"
done
for v in varnish-frontend varnish-end-user varnish-admin; do docker compose exec -T "$v" varnishadm 'ban req.url ~ .' >/dev/null 2>&1; done
echo "Play features: after V2"
