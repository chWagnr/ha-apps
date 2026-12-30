FROM python:3.14-slim-bookworm

LABEL org.opencontainers.image.title="CertFlow" \
  org.opencontainers.image.description="ACME DNS-01 certificate exporter for Home Assistant OS" \
  org.opencontainers.image.source="https://github.com/chWagnr/ha-apps" \
  org.opencontainers.image.licenses="MIT"

SHELL ["/bin/bash", "-o", "pipefail", "-c"]

COPY requirements.txt /tmp/requirements.txt

ARG BASHIO_VERSION=v0.20.0
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    bash \
    ca-certificates \
    coreutils \
    curl \
    jq \
    openssl \
    tar \
  && pip install --no-cache-dir -r /tmp/requirements.txt \
  && curl -fsSL -o /tmp/bashio.tar.gz \
    "https://github.com/hassio-addons/bashio/archive/refs/tags/${BASHIO_VERSION}.tar.gz" \
  && mkdir -p /usr/lib/bashio \
  && tar -xzf /tmp/bashio.tar.gz --strip-components=2 -C /usr/lib/bashio bashio-${BASHIO_VERSION#v}/lib \
  && test -f /usr/lib/bashio/bashio \
  && ln -s /usr/lib/bashio/bashio /usr/bin/bashio \
  && rm -rf /var/lib/apt/lists/* /tmp/bashio.tar.gz

COPY run.sh /
RUN chmod a+x /run.sh

CMD ["/run.sh"]
