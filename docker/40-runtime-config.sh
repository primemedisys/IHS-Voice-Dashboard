#!/bin/sh
# Generates /config.js from environment variables every time the container starts,
# so one image can be used for staging and production.
set -eu

esc() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'; }

cat > /usr/share/nginx/html/config.js <<CONF
window.__CONFIG__ = {
  API_BASE: "$(esc "${API_BASE:-}")",
  SAME_ORIGIN_HOSTS: "$(esc "${SAME_ORIGIN_HOSTS:-}")",
  REFRESH_MS: ${REFRESH_MS:-20000}
};
CONF
echo "runtime config written: API_BASE='${API_BASE:-}'"
