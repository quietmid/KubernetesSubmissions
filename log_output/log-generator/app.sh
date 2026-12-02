#!/bin/sh
set -eu

: "${LOG_FILE:?LOG_FILE must be set}"
: "${LOG_INTERVAL_SECONDS:?LOG_INTERVAL_SECONDS must be set}"

mkdir -p "$(dirname "$LOG_FILE")"
: >> "$LOG_FILE"

RANDOM_ID="$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')"

while :; do
	TIMESTAMP="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
	printf '%s: %s\n' "$TIMESTAMP" "$RANDOM_ID" >> "$LOG_FILE"
	sleep "$LOG_INTERVAL_SECONDS"
done