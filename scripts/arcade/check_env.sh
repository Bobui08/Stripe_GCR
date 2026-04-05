#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="${ENV_FILE:-$ROOT_DIR/.env.arcade}"

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

PROJECT_ID="${PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
REGION="${REGION:-us-central1}"
SERVICE_NAME="${SERVICE_NAME:-stripe-sandbox}"
RUNTIME_SERVICE_ACCOUNT_NAME="${RUNTIME_SERVICE_ACCOUNT_NAME:-arcade-runner}"
NEXT_PUBLIC_APP_NAME="${NEXT_PUBLIC_APP_NAME:-Next.js Stripe Sandbox}"
ARCADE_USE_SECRET_MANAGER="${ARCADE_USE_SECRET_MANAGER:-false}"

status_line() {
  local label="$1"
  local value="$2"
  printf '%-30s %s\n' "$label" "$value"
}

print_state() {
  local key="$1"
  local value="${!key:-}"
  if [[ -n "$value" ]]; then
    status_line "$key" "OK"
  else
    status_line "$key" "MISSING"
  fi
}

echo "== Arcade deploy preflight =="
status_line "ENV file" "$ENV_FILE"
status_line "PROJECT_ID" "${PROJECT_ID:-MISSING}"
status_line "REGION" "$REGION"
status_line "SERVICE_NAME" "$SERVICE_NAME"
status_line "RUNTIME_SERVICE_ACCOUNT_NAME" "$RUNTIME_SERVICE_ACCOUNT_NAME"
status_line "ARCADE_USE_SECRET_MANAGER" "$ARCADE_USE_SECRET_MANAGER"
status_line "NEXT_PUBLIC_APP_NAME" "$NEXT_PUBLIC_APP_NAME"
print_state STRIPE_SECRET_KEY
print_state STRIPE_ONE_TIME_PRICE_ID
print_state STRIPE_SUBSCRIPTION_PRICE_ID
print_state STRIPE_WEBHOOK_SECRET

echo
if [[ -z "$PROJECT_ID" ]]; then
  echo "ERROR: PROJECT_ID is missing and no active gcloud project was found." >&2
  exit 1
fi

if [[ -z "${STRIPE_SECRET_KEY:-}" ]]; then
  echo "ERROR: STRIPE_SECRET_KEY is required for a useful Stripe deploy." >&2
  exit 1
fi

if [[ -z "${STRIPE_ONE_TIME_PRICE_ID:-}" && -z "${STRIPE_SUBSCRIPTION_PRICE_ID:-}" ]]; then
  echo "ERROR: set at least one of STRIPE_ONE_TIME_PRICE_ID or STRIPE_SUBSCRIPTION_PRICE_ID." >&2
  exit 1
fi

if [[ -z "${STRIPE_WEBHOOK_SECRET:-}" ]]; then
  echo "WARN: STRIPE_WEBHOOK_SECRET is empty. First deploy is still allowed, but webhook verification will stay disabled until you add it and redeploy."
fi

echo "Preflight passed."