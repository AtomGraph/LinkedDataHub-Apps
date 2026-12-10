# The Papers dataspace: research papers harvested from arXiv into its arxiv/ container.
#
#     make install                                   public ACL and the arxiv/ container (prompts, see lib/install.mk)
#     make harvest ARGS='--set cs:cs:DB --keywords "RDF, SPARQL"'
#                                                    harvest papers into it; export LDH_BASE, LDH_CERT_FILE and
#                                                    LDH_CERT_PASSWORD first (see harvest.sh)

CERT_PATH_DEFAULT = ../../LinkedDataHub/ssl/owner/keystore.p12

include ../lib/install.mk

.PHONY: harvest

harvest:
	./harvest.sh $(ARGS)
