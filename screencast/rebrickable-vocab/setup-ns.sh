#!/usr/bin/env bash
# Installs the screencast's namespace ontology into the local Rebrickable dataspace: linkeddatahub.com's
# rebrickable/app/ns.ttl with two changes the take needs, made in a copy, never in that repo.
#
# 1. dct:subject ranges over any skos:Concept (labelled "Subject"), not only themes, so a set can be
#    classified under the take's own vocabulary and every concept's page lists its sets.
# 2. :Set gets a constructor offering dct:subject, so the set's edit form can add one: the form's property
#    picker lists the properties of the class's constructor, and :Set has none.
#
# `make -C rebrickable install dev` in linkeddatahub.com puts the deployed ontology back.
#
# Usage: setup-ns.sh [LINKEDDATAHUB_COM_DIR]
set -euo pipefail

site="$(cd "${1:-../../../linkeddatahub.com}" && pwd)"
base="https://rebrickable.localhost/"
ldh="${LDH:-$(cd "$site/../LinkedDataHub" && pwd)/cli/bin/ldh}"

ns=$(mktemp)
trap 'rm -f "$ns"' EXIT

python3 - "$site/rebrickable/app/ns.ttl" "$ns" <<'EOF'
import sys
s = open(sys.argv[1]).read()
old = '''dct:subject a owl:ObjectProperty ;
    rdfs:label "Theme"@en ;
    rdfs:range :Theme ;'''
assert old in s, "dct:subject declaration changed in ns.ttl"
s = s.replace(old, '''dct:subject a owl:ObjectProperty ;
    rdfs:label "Subject"@en ;
    rdfs:range skos:Concept ;''')
s += '''
:Set spin:constructor :SetConstructor .

:SetConstructor a ldh:Constructor ;
    rdfs:label "Set constructor" ;
    dct:title "Set constructor" ;
    sp:text """
        PREFIX dct:  <http://purl.org/dc/terms/>
        PREFIX skos: <http://www.w3.org/2004/02/skos/core#>

        CONSTRUCT {
            $this dct:subject [ a skos:Concept ] .
        }
        WHERE {}""" ;
    rdfs:isDefinedBy : .
'''
open(sys.argv[2], 'w').write(s.replace('<ns#>', '<' + 'https://rebrickable.localhost/' + 'ns#>'))
EOF

"$ldh" admin import ontology \
    -c "$site/ssl/owner/keystore.p12" \
    -p "$(cat "$site/secrets/owner_cert_password.txt")" \
    -t text/turtle \
    --file "$ns" \
    "$base"
