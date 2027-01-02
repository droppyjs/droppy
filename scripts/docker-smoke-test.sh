#!/bin/bash
# Starts a droppy image and checks it actually serves the app.
# Usage: scripts/docker-smoke-test.sh <image>
set -euo pipefail

image="${1:?Usage: $0 <image>}"
container="$(docker run -d -p 127.0.0.1::8989 "${image}")"
trap 'docker rm -fv "${container}" >/dev/null' EXIT

fail() {
  echo "Smoke test failed: $1" >&2
  docker logs "${container}" >&2
  exit 1
}

address="$(docker port "${container}" 8989/tcp | head -n 1)" || fail "container exited"

for _ in $(seq 60); do
  if curl -fsS -o /dev/null "http://${address}/" 2>/dev/null; then
    for file in client.js style.css lib/cm.js lib/pdf.mjs lib/pdf.worker.mjs; do
      curl -fsS -o /dev/null "http://${address}/!/res/${file}" || fail "could not load ${file}"
    done
    echo "Smoke test passed"
    exit 0
  fi
  [ "$(docker inspect -f '{{.State.Running}}' "${container}")" = "true" ] || fail "container exited"
  sleep 1
done

fail "no response after 60 seconds"
