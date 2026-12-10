#!/bin/sh
# restores the Vehicles document to its snapshot: drops whatever a take added to it (chat, block, statements)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; TMP="$(mktemp -d)"
cd /Users/martynas/WebRoot/linkeddatahub.com
export LDH_CERT_PASSWORD="$(cat secrets/owner_cert_password.txt)" LDH_CERT_FILE="$PWD/ssl/owner/keystore.p12"
V=https://rebrickable.localhost/taxonomies/play-features/vehicles/
ldh get --accept application/n-triples "$V" | grep -v "dc/terms/modified" | sort > $TMP/v-now.nt
grep -v "dc/terms/modified" $HERE/vehicles-before.nt | sort > $TMP/v-before.nt
comm -13 $TMP/v-before.nt $TMP/v-now.nt > $TMP/v-extra.nt
if [ -s $TMP/v-extra.nt ]; then { echo "DELETE DATA {"; cat $TMP/v-extra.nt; echo "}"; } | ldh patch "$V" >/dev/null; fi
# links to Vehicles written into any other graph (a set's own document)
echo 'DELETE { GRAPH ?g { ?s <http://purl.org/dc/terms/subject> <'"$V"'#this> } } WHERE { GRAPH ?g { ?s <http://purl.org/dc/terms/subject> <'"$V"'#this> } FILTER(?g != <'"$V"'>) }' | docker compose exec -T fuseki wget -q -O - --header 'Content-Type: application/sparql-update' --post-file=/dev/stdin http://localhost:3030/rebrickable.end-user >/dev/null
docker compose exec -T varnish-end-user varnishadm 'ban req.url ~ .' >/dev/null 2>&1
ldh get --accept application/n-triples "$V" | grep -v "dc/terms/modified" | sort | diff -q - $TMP/v-before.nt >/dev/null && echo "Vehicles restored" || echo "Vehicles differs from snapshot"
