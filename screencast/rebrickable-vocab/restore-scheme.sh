#!/bin/sh
# Restores the Play features scheme to its snapshot: the scheme document as it is, Vehicles as vehicles-before.nt,
# nothing else in the scheme, and no set classified under any of its concepts. A take creates concepts in the
# scheme (V2-V4) and classifies sets under one of them (V5, A1-A3), so this runs before a take and after it.
#
#   restore-scheme.sh          the snapshot: the scheme with Vehicles in it (V5 onwards runs on it)
#   restore-scheme.sh --empty  the snapshot, then Vehicles removed too: the scheme empty, as V2 opens on it
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; TMP="$(mktemp -d)"
cd /Users/martynas/WebRoot/linkeddatahub.com
export LDH_CERT_PASSWORD="$(cat secrets/owner_cert_password.txt)" LDH_CERT_FILE="$PWD/ssl/owner/keystore.p12"
SCHEME=https://rebrickable.localhost/taxonomies/play-features/
V="${SCHEME}vehicles/"
update() { docker compose exec -T fuseki wget -q -O - --header 'Content-Type: application/sparql-update' --post-file=/dev/stdin http://localhost:3030/rebrickable.end-user >/dev/null; }

# every link from a set to a concept of the scheme, wherever a take wrote it
echo 'DELETE { GRAPH ?g { ?s <http://purl.org/dc/terms/subject> ?c } } WHERE { GRAPH ?g { ?s <http://purl.org/dc/terms/subject> ?c } FILTER(strstarts(str(?c), "'"$SCHEME"'") && !strstarts(str(?g), "'"$SCHEME"'")) }' | update

# every document the take made in the scheme: all but the scheme's own, Vehicles included (it is put back below)
docker compose exec -T fuseki wget -q -O - --header 'Accept: text/csv' --post-data="query=$(printf 'SELECT DISTINCT ?g WHERE { GRAPH ?g { ?s ?p ?o } FILTER(strstarts(str(?g), "%s") && ?g != <%s>) }' "$SCHEME" "$SCHEME" | sed 's/ /%20/g; s/?/%3F/g; s/#/%23/g; s/&/%26/g; s/+/%2B/g')" http://localhost:3030/rebrickable.end-user 2>/dev/null | tail -n +2 | tr -d '\r' | while read -r g; do
    [ -n "$g" ] && ldh delete "$g" >/dev/null 2>&1 && echo "  deleted $g"
done

if [ "$1" != "--empty" ]; then
    # Vehicles as snapshotted (ldh put creates the document; containment is the server's to stamp)
    grep -v "dc/terms/modified\|dc/terms/created\|sioc/ns#has_container" "$HERE/vehicles-before.nt" | ldh put --content-type application/n-triples "$V" >/dev/null
    echo "  Vehicles restored"
fi
for v in varnish-frontend varnish-end-user varnish-admin; do docker compose exec -T "$v" varnishadm 'ban req.url ~ .' >/dev/null 2>&1; done
echo "Play features: $( [ "$1" = "--empty" ] && echo empty || echo snapshot )"
