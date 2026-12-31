# Changelog

## [Unreleased]

## [0.2.2] - 2026-12-31

### Changes
- Update cryptography and SSE dependencies for Nextcloud MCP (#87) ([5f01045](https://github.com/chWagnr/ha-apps/commit/5f0104516e43e0899247459f1235c90b0efb441b))

## [0.2.1] - 2026-12-30

### Changes
- feat: update add-on versions and improve Dockerfile configurations for CertFlow, Nextcloud MCP, Papra, and Tandoor MCP ([44c6e0d](https://github.com/chWagnr/ha-apps/commit/44c6e0d459e04b56dce20752e249d41dc3c47cc1))
- chore(deps): update dependency annotated-doc to v0.0.7 ([35d352a](https://github.com/chWagnr/ha-apps/commit/35d352ab2f81c0eaf268feb6b4ec05155bdd6f52))
- chore(deps): update dependency charset-normalizer to v3.5.3 ([0fc4c05](https://github.com/chWagnr/ha-apps/commit/0fc4c05ca3d72c4c18f9a298c765f7f8e73fce24))
- Add optional Home Assistant OAuth sign-in for Tandoor and Nextcloud MCP ([5944a39](https://github.com/chWagnr/ha-apps/commit/5944a397ca4e78151c40b83abc6d5792ef08655f))
- feat: Update repository URLs to point to "ha-apps" and improve documentation clarity ([73e656f](https://github.com/chWagnr/ha-apps/commit/73e656fdbcd9b0d6dc4718dc8a3a6fb4c5a245a0))

## [0.1.1] - 2026-11-22

### Changes
- feat: Update repository URLs to point to "ha-apps" and improve documentation clarity ([73e656f](https://github.com/chWagnr/ha-apps/commit/73e656fdbcd9b0d6dc4718dc8a3a6fb4c5a245a0))
- feat: Update version to 0.1.1 in Dockerfile and config.yaml, add unreleased section in CHANGELOG ([94cdd4b](https://github.com/chWagnr/ha-apps/commit/94cdd4bcb0cd11637518c431b116218589636c0e))
- feat: Enhance logging for Nextcloud MCP connection and setup processes ([8d3e7db](https://github.com/chWagnr/ha-apps/commit/8d3e7db96a123cab16c273ca99c09a1c8a7104d1))

## [0.1.0] - 2026-11-16

- Package nc-mcp-server 0.9.0 directly with its existing Nextcloud and Cospend tools.
- Add private Nextcloud credentials, Ingress connection testing and independent MCP Bearer authentication.
- Default to read permission, disable API retries and prepare amd64/aarch64 builds.
