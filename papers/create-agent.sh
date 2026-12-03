#!/usr/bin/env bash
# Creates the harvester's own agent, so a scheduled harvest needs no owner's certificate: a new WebID keystore,
# the agent and its public key in the admin app (acl/agents/, acl/public-keys/, as LinkedDataHub provisions its
# owner), and an authorization to read, append and write arxiv/ and the papers in it, nothing else. Run it once
# per dataspace, as the owner, the way install.sh is run:
#
#     LDH_BASE=https://papers.linkeddatahub.com/ LDH_CERT_FILE=…/owner/keystore.p12 LDH_CERT_PASSWORD=… \
#     AGENT_CERT_PASSWORD=… ./create-agent.sh harvester.p12
#
# AGENT_CERT_PASSWORD becomes the new keystore's password (asked for when unset); the keystore is written to the path given, which
# must not exist. Then copy it to the server and point harvest-on-server.sh's LDH_CERT_FILE at it. Revoking the
# agent is deleting its documents (or just the authorization) in the admin app.
#
# Needs the ldh CLI, and keytool and openssl, which come with the JDK it runs on.
set -euo pipefail

app_dir="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=../lib/ldh-app.sh
source "$app_dir/../lib/ldh-app.sh"
ldh_app_require_env

keystore="${1:?usage: $0 <keystore.p12 to create>}"
if [ -z "${AGENT_CERT_PASSWORD:-}" ] && [ -t 0 ]; then   # asked for, as make asks for the owner's
    read -r -s -p "New keystore's password: " AGENT_CERT_PASSWORD; echo
    read -r -s -p "Repeat it: " repeated; echo
    [ "$AGENT_CERT_PASSWORD" = "$repeated" ] || { echo "The passwords differ" >&2; exit 1; }
fi
: "${AGENT_CERT_PASSWORD:?Password of the new keystore}"
export AGENT_CERT_PASSWORD
mkdir -p "$(dirname "$keystore")"
name="${AGENT_NAME:-Papers harvester}"
[ ! -e "$keystore" ] || { echo "$keystore exists - not overwriting it" >&2; exit 1; }
command -v keytool >/dev/null || { echo "keytool not found on PATH (it comes with the JDK)" >&2; exit 1; }

base="${LDH_BASE%/}/"
admin_base=$(printf '%s' "$base" | sed -E 's|^(https?://)|\1admin.|')   # https://x/ -> https://admin.x/
agent_doc="${admin_base}acl/agents/$(uuidgen | tr '[:upper:]' '[:lower:]')/"
key_doc="${admin_base}acl/public-keys/$(uuidgen | tr '[:upper:]' '[:lower:]')/"
webid="${agent_doc}#this"

ldh_app_step "Generating the keystore $keystore for $webid"
keytool -genkeypair -alias harvester -keyalg RSA -keysize 2048 -storetype PKCS12 -validity 3650 \
    -keystore "$keystore" -storepass:env AGENT_CERT_PASSWORD -keypass:env AGENT_CERT_PASSWORD \
    -dname "CN=$name" -ext "SAN=uri:$webid" 2>/dev/null
chmod 600 "$keystore"
modulus=$(keytool -exportcert -rfc -alias harvester -keystore "$keystore" -storepass:env AGENT_CERT_PASSWORD 2>/dev/null \
    | openssl x509 -noout -modulus | sed 's/^Modulus=//' | tr '[:upper:]' '[:lower:]')

ldh_app_step "Creating the agent $webid"
ldh put --create-only -t text/turtle "$key_doc" <<EOF
@prefix dh:   <https://w3id.org/atomgraph/linkeddatahub/document-hierarchy#> .
@prefix sioc: <http://rdfs.org/sioc/ns#> .
@prefix foaf: <http://xmlns.com/foaf/0.1/> .
@prefix dct:  <http://purl.org/dc/terms/> .
@prefix cert: <http://www.w3.org/ns/auth/cert#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix xsd:  <http://www.w3.org/2001/XMLSchema#> .

<> a dh:Item ; sioc:has_container <../> ; dct:title "$name" ; foaf:primaryTopic <#this> .
<#this> a cert:PublicKey ; rdfs:label "$name" ; cert:modulus "$modulus"^^xsd:hexBinary ; cert:exponent 65537 .
EOF
ldh put --create-only -t text/turtle "$agent_doc" <<EOF
@prefix dh:   <https://w3id.org/atomgraph/linkeddatahub/document-hierarchy#> .
@prefix sioc: <http://rdfs.org/sioc/ns#> .
@prefix foaf: <http://xmlns.com/foaf/0.1/> .
@prefix dct:  <http://purl.org/dc/terms/> .
@prefix cert: <http://www.w3.org/ns/auth/cert#> .

<> a dh:Item ; sioc:has_container <../> ; dct:title "$name" ; foaf:primaryTopic <#this> .
<#this> a foaf:Agent ; foaf:name "$name" ; cert:key <${key_doc}#this> .
EOF

# LinkedDataHub verifies a client certificate by dereferencing its WebID like any client would, so the agent and
# its key must be public, as the owner's are (platform/root-owner-authorization.trig.template)
ldh_app_step "Making its WebID and key public"
ldh admin create authorization --label "$name: public WebID" \
    --agent-class http://xmlns.com/foaf/0.1/Agent --agent-class http://www.w3.org/ns/auth/acl#AuthenticatedAgent \
    --read --to "$agent_doc" --to "$key_doc"

ldh_app_step "Authorizing it to read, append and write ${base}arxiv/"
ldh admin create authorization --label "$name: arxiv/" \
    --comment "The scheduled harvest (papers/harvest-on-server.sh) creates papers in arxiv/" \
    --agent "$webid" --read --append --write --to "${base}arxiv/" --default "${base}arxiv/"

printf "\nThe harvester's WebID: %s\nIts keystore: %s\n" "$webid" "$keystore"
