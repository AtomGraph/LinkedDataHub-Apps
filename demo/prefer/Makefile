CERT_PATH_DEFAULT = ../../../LinkedDataHub/ssl/owner/keystore.p12

include ../../lib/install.mk

# The PREFER release the dataspace is built on. GitHub serves release assets as
# application/octet-stream, which no Linked Data client reads as RDF, so the release is vendored as
# the ontology/ document and the ontology import reads it from there.
PREFER_VERSION = 2026-08-24
PREFER_BASE_URL = https://github.com/Multiomics-Analytics-Group/prefer_ontology/releases/download/v$(PREFER_VERSION)/prefer-base.owl

.PHONY: vendor

vendor:
	curl -sSfL "$(PREFER_BASE_URL)" | riot --syntax=rdfxml --base="http://purl.obolibrary.org/obo/prefer/prefer-base.owl" --output=turtle - > ontology/prefer-base.ttl.tmp
	cat ontology/header.ttl ontology/prefer-base.ttl.tmp > ontology.ttl
	rm ontology/prefer-base.ttl.tmp
