#!/usr/bin/env bash
# The scheduled harvest, run on a server from a systemd timer (install-harvest-timer.sh): harvests the latest
# papers into the dataspace's arxiv/ container with the harvester's image (harvest/Dockerfile), so the server
# needs Docker and a checkout of this repository, nothing else.
#
# Run from a DEDICATED clone of LinkedDataHub-Apps, not one you work in: each run
#   1. waits for $HARVEST_LOCK if set (e.g. a lock that heavy jobs on the same server share);
#   2. moves the clone to origin/$HARVEST_BRANCH (default master; HARVEST_UPDATE=0 keeps the checked-out code)
#      and builds the image (a cache hit unless harvest/ changed);
#   3. runs the harvester in it: read-only, no capabilities, the certificate mounted read-only.
#
# Harvesting is idempotent: a paper already in the container is skipped. The harvester's default window is the
# last 7 days, so a daily run that missed a day or two catches up by itself.
#
# Usage: papers/harvest-on-server.sh [extra harvester arguments, e.g. --max-results 5 for a trial run]
# Config: $HARVEST_CONF (default /etc/papers-harvest.env, mode 600, it holds a password):
#   LDH_BASE=https://papers.linkeddatahub.com/
#   LDH_CERT_FILE=/etc/papers-harvest/harvester.p12   the harvester agent's keystore (create-agent.sh), or a PEM
#   LDH_CERT_PASSWORD=…
#   LDH_PROXY=https://papers.linkeddatahub.com:5443/  optional: where the dataspace accepts a client certificate,
#                                                     when not on LDH_BASE's own port (as the ldh CLI's --proxy)
#   HARVEST_ARGS='--set cs:cs:DB --keywords "RDF, SPARQL, knowledge graph" --max-results 50 --verify-ssl'
#                                                     shell words, as on a command line
#   DOCKER_RUN_ARGS='--add-host=…'                    optional, extra `docker run` options
# Logs: journalctl -u papers-harvest
set -euo pipefail

cd "$(dirname "$0")/.."
CONF="${HARVEST_CONF:-/etc/papers-harvest.env}"
IMAGE=papers-harvest:local

log() { echo "$(date -u '+%F %T') $*"; }
die() { log "ERROR: $*" >&2; exit 1; }

[ -f "$CONF" ] || die "no $CONF (LDH_BASE=…, LDH_CERT_FILE=…, LDH_CERT_PASSWORD=…, HARVEST_ARGS=…)"
set -a; . "$CONF"; set +a
: "${LDH_BASE:?$CONF has no LDH_BASE}"
: "${LDH_CERT_FILE:?$CONF has no LDH_CERT_FILE}"
: "${LDH_CERT_PASSWORD:?$CONF has no LDH_CERT_PASSWORD}"
: "${HARVEST_ARGS:?$CONF has no HARVEST_ARGS (at least --set)}"
[ -r "$LDH_CERT_FILE" ] || die "cannot read $LDH_CERT_FILE"

# 1. one heavy job at a time, if the server has others
if [ -n "${HARVEST_LOCK:-}" ]; then
    exec 8> "$HARVEST_LOCK"
    flock -w $((6 * 3600)) 8 || die "waited 6 h for $HARVEST_LOCK"
fi

# 2. the code and the image
if [ "${HARVEST_UPDATE:-1}" = 1 ]; then
    git fetch -q origin "${HARVEST_BRANCH:-master}"
    git checkout -q --detach FETCH_HEAD
fi
log "code: $(git log -1 --format='%h %s')"
docker build -q -t "$IMAGE" papers/harvest >/dev/null

# 3. the harvest. The arguments are shell words (quoted keywords), and $CONF is root's alone (mode 600)
eval "args=($HARVEST_ARGS)"
eval "docker_args=(${DOCKER_RUN_ARGS:-})"
cert="/run/secrets/$(basename "$LDH_CERT_FILE")"   # the extension tells the harvester PKCS12 from PEM
log "harvesting into ${LDH_BASE%/}/arxiv/: ${args[*]} $*"
# the password goes in through the environment (-e NAME), never on a command line
docker run --rm --name papers-harvest \
    --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges \
    -v "$(realpath "$LDH_CERT_FILE"):$cert:ro" \
    -e LDH_CERT_FILE="$cert" -e LDH_CERT_PASSWORD -e LDH_PROXY \
    "${docker_args[@]}" \
    "$IMAGE" --container "${LDH_BASE%/}/arxiv/" "${args[@]}" "$@"
log "harvest done"
