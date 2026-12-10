# The harvester as an image, for running it on a server that has Docker and nothing else: harvest-on-server.sh
# builds it from this directory and runs it from a systemd timer (install-harvest-timer.sh).
#
#     docker build -t papers-harvest papers/harvest
#     docker run --rm -e LDH_CERT_PASSWORD -e LDH_CERT_FILE=/run/secrets/cert.p12 \
#         -v "$PWD/keystore.p12:/run/secrets/cert.p12:ro" papers-harvest \
#         --container https://papers.linkeddatahub.com/arxiv/ --set cs:cs:DB --verify-ssl
FROM ghcr.io/astral-sh/uv:0.9.7-python3.12-bookworm-slim

WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never

# the dependencies first, in their own layer: rebuilt only when the lock changes
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

COPY harvest.py arxiv_oai.py arxiv-to-xhtml.xsl ./

# root, so it can read a certificate only root may read (mode 600 on the host); harvest-on-server.sh runs it
# with a read-only file system, a tmpfs /tmp for the temporary PEM, and no capabilities
ENV PATH="/app/.venv/bin:$PATH"
ENTRYPOINT ["python", "harvest.py"]
