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
RUNTIME_SERVICE_ACCOUNT_EMAIL="${RUNTIME_SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
ARCADE_USE_SECRET_MANAGER="${ARCADE_USE_SECRET_MANAGER:-false}"

if [[ -z "$PROJECT_ID" ]]; then
  echo "ERROR: PROJECT_ID is missing and no active gcloud project was found." >&2
  exit 1
fi

ensure_secret() {
  local name="$1"
  local value="${!name:-}"

  if [[ -z "$value" ]]; then
    echo "- skip secret $name (empty)"
    return 0
  fi

  local tmpfile
  tmpfile="$(mktemp)"
  trap 'rm -f "$tmpfile"' RETURN
  printf '%s' "$value" > "$tmpfile"

  if gcloud secrets describe "$name" --project "$PROJECT_ID" >/dev/null 2>&1; then
    gcloud secrets versions add "$name" \
      --data-file="$tmpfile" \
      --project "$PROJECT_ID" \
      --quiet >/dev/null
    echo "- updated secret $name"
  else
    gcloud secrets create "$name" \
      --replication-policy=automatic \
      --data-file="$tmpfile" \
      --project "$PROJECT_ID" \
      --quiet >/dev/null
    echo "- created secret $name"
  fi

  rm -f "$tmpfile"
  trap - RETURN
}

echo "== Setup Arcade project =="
gcloud config set project "$PROJECT_ID" --quiet >/dev/null
gcloud config set run/region "$REGION" --quiet >/dev/null

echo "Enabling required APIs..."
APIS=(
  run.googleapis.com
  cloudbuild.googleapis.com
  artifactregistry.googleapis.com
  logging.googleapis.com
)

if [[ "$ARCADE_USE_SECRET_MANAGER" == "true" ]]; then
  APIS+=(
    secretmanager.googleapis.com
    iam.googleapis.com
  )
fi

gcloud services enable "${APIS[@]}" --project "$PROJECT_ID" --quiet

if [[ "$ARCADE_USE_SECRET_MANAGER" != "true" ]]; then
  echo "Arcade env mode is active. Skipping Secret Manager, custom runtime service account, and IAM policy changes."
  echo
  printf 'Project: %s\nRegion: %s\nService: %s\nDeploy mode: %s\n' \
    "$PROJECT_ID" "$REGION" "$SERVICE_NAME" "env-vars"
  exit 0
fi

if ! gcloud iam service-accounts describe "$RUNTIME_SERVICE_ACCOUNT_EMAIL" --project "$PROJECT_ID" >/dev/null 2>&1; then
  echo "Creating runtime service account $RUNTIME_SERVICE_ACCOUNT_NAME..."
  gcloud iam service-accounts create "$RUNTIME_SERVICE_ACCOUNT_NAME" \
    --display-name="Arcade Cloud Run runtime" \
    --project "$PROJECT_ID" \
    --quiet >/dev/null
else
  echo "Runtime service account already exists: $RUNTIME_SERVICE_ACCOUNT_EMAIL"
fi

echo "Granting Secret Manager access to runtime service account..."
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:$RUNTIME_SERVICE_ACCOUNT_EMAIL" \
  --role="roles/secretmanager.secretAccessor" \
  --quiet >/dev/null

echo "Creating/updating secrets from $ENV_FILE..."
ensure_secret STRIPE_SECRET_KEY
ensure_secret STRIPE_WEBHOOK_SECRET

echo
printf 'Project: %s\nRegion: %s\nService: %s\nRuntime SA: %s\nDeploy mode: %s\n' \
  "$PROJECT_ID" "$REGION" "$SERVICE_NAME" "$RUNTIME_SERVICE_ACCOUNT_EMAIL" "secret-manager"