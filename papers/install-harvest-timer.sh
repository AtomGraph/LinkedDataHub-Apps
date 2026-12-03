#!/usr/bin/env bash
# Installs the systemd timer that runs harvest-on-server.sh on this server: daily at 05:17 UTC (Persistent, so a
# run missed while the server was down happens at boot). Run once, as root, from the harvest's own clone:
#
#     git clone https://github.com/AtomGraph/LinkedDataHub-Apps.git /srv/papers-harvest
#     install -d -m 700 /etc/papers-harvest                    # then copy the harvester's keystore there
#     install -m 600 /dev/null /etc/papers-harvest.env         # then add LDH_BASE=…, LDH_CERT_FILE=…,
#                                                              # LDH_CERT_PASSWORD=… and HARVEST_ARGS=…
#     sudo /srv/papers-harvest/papers/install-harvest-timer.sh
#
# Use the harvester agent's keystore (create-agent.sh), not the owner's: it may only write to arxiv/.
# Then: `systemctl list-timers papers-harvest`, `journalctl -u papers-harvest` for the log,
# `systemctl start papers-harvest` to run one now. Re-running replaces the units.
set -euo pipefail

dir="$(cd "$(dirname "$0")/.." && pwd)"
conf="${HARVEST_CONF:-/etc/papers-harvest.env}"
[ "$(id -u)" = 0 ] || { echo "ERROR: run as root (systemd units)" >&2; exit 1; }
[ -f "$conf" ] || { echo "ERROR: no $conf - create it (mode 600) with LDH_BASE, LDH_CERT_FILE, LDH_CERT_PASSWORD and HARVEST_ARGS" >&2; exit 1; }
[ "$(stat -c %a "$conf")" = 600 ] || { echo "ERROR: $conf must be mode 600 (it holds a password)" >&2; exit 1; }
for var in LDH_BASE LDH_CERT_FILE LDH_CERT_PASSWORD HARVEST_ARGS; do
    grep -q "^$var=." "$conf" || { echo "ERROR: $conf has no $var" >&2; exit 1; }
done

docker build -q -t papers-harvest:local "$dir/papers/harvest" >/dev/null
echo "built papers-harvest:local"

cat > /etc/systemd/system/papers-harvest.service <<EOF
[Unit]
Description=Papers: harvest arXiv into the dataspace
After=docker.service network-online.target
Requires=docker.service
Wants=network-online.target

[Service]
Type=oneshot
WorkingDirectory=$dir
Environment=HARVEST_CONF=$conf
ExecStart=$dir/papers/harvest-on-server.sh
TimeoutStartSec=6h
Nice=10
EOF

cat > /etc/systemd/system/papers-harvest.timer <<EOF
[Unit]
Description=Papers: daily arXiv harvest

[Timer]
OnCalendar=*-*-* 05:17:00 UTC
Persistent=true

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable --now papers-harvest.timer
systemctl list-timers papers-harvest --no-pager
