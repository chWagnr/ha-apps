# hadolint ignore=DL3006
ARG PAPRA_IMAGE=ghcr.io/papra-hq/papra:26.8.0-root
FROM ${PAPRA_IMAGE}

LABEL org.opencontainers.image.title="Papra" \
  org.opencontainers.image.description="Minimal document management platform" \
  org.opencontainers.image.source="https://github.com/chWagnr/ha-apps" \
  org.opencontainers.image.licenses="MIT"

# Install bashio
ARG BASHIO_VERSION=v0.20.0
RUN apt-get update \
  && apt-get install -y --no-install-recommends bash curl jq ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && curl -fsSL -o /tmp/bashio.tar.gz \
  "https://github.com/hassio-addons/bashio/archive/refs/tags/${BASHIO_VERSION}.tar.gz" \
  && mkdir -p /usr/lib/bashio \
  && tar -xzf /tmp/bashio.tar.gz --strip-components=2 -C /usr/lib/bashio bashio-${BASHIO_VERSION#v}/lib \
  && test -f /usr/lib/bashio/bashio \
  && ln -s /usr/lib/bashio/bashio /usr/bin/bashio \
  && rm /tmp/bashio.tar.gz

# Copy run script and log formatter
COPY run.sh papra-log.mjs /
RUN chmod a+x /run.sh

CMD ["/run.sh"]
