#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="${ENV_FILE:-$ROOT_DIR/.env.arcade}"
TMP_ENV_FILE="$(mktemp)"
trap 'rm -f "$TMP_ENV_FILE"' EXIT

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
NEXT_PUBLIC_APP_NAME="${NEXT_PUBLIC_APP_NAME:-Next.js Stripe Sandbox}"

bash "$ROOT_DIR/scripts/arcade/check_env.sh"
bash "$ROOT_DIR/scripts/arcade/setup_arcade.sh"

{
  printf 'NEXT_PUBLIC_APP_NAME=%s\n' "$NEXT_PUBLIC_APP_NAME"
  if [[ -n "${NEXT_PUBLIC_APP_URL:-}" ]]; then
    printf 'NEXT_PUBLIC_APP_URL=%s\n' "$NEXT_PUBLIC_APP_URL"
  fi
  if [[ -n "${STRIPE_ONE_TIME_PRICE_ID:-}" ]]; then
    printf 'STRIPE_ONE_TIME_PRICE_ID=%s\n' "$STRIPE_ONE_TIME_PRICE_ID"
  fi
  if [[ -n "${STRIPE_SUBSCRIPTION_PRICE_ID:-}" ]]; then
    printf 'STRIPE_SUBSCRIPTION_PRICE_ID=%s\n' "$STRIPE_SUBSCRIPTION_PRICE_ID"
  fi
} > "$TMP_ENV_FILE"

SECRET_MAPPINGS=("STRIPE_SECRET_KEY=STRIPE_SECRET_KEY:latest")
if [[ -n "${STRIPE_WEBHOOK_SECRET:-}" ]]; then
  SECRET_MAPPINGS+=("STRIPE_WEBHOOK_SECRET=STRIPE_WEBHOOK_SECRET:latest")
fi
SECRET_FLAG="$(IFS=,; echo "${SECRET_MAPPINGS[*]}")"

echo "== Deploying to Cloud Run =="
gcloud run deploy "$SERVICE_NAME" \
  --source "$ROOT_DIR" \
  --project "$PROJECT_ID" \
  --region "$REGION" \
  --service-account "$RUNTIME_SERVICE_ACCOUNT_EMAIL" \
  --allow-unauthenticated \
  --cpu=1 \
  --memory=512Mi \
  --max-instances=1 \
  --min-instances=0 \
  --env-vars-file "$TMP_ENV_FILE" \
  --update-secrets "$SECRET_FLAG" \
  --quiet

SERVICE_URL="$(gcloud run services describe "$SERVICE_NAME" --project "$PROJECT_ID" --region "$REGION" --format='value(status.url)')"

echo
echo "Deploy complete."
echo "Service URL:  $SERVICE_URL"
echo "Billing URL:  $SERVICE_URL/dashboard/billing"
echo "Webhook URL:  $SERVICE_URL/api/webhooks/stripe"
echo "Health URL:   $SERVICE_URL/api/health"

echo
if [[ -z "${NEXT_PUBLIC_APP_URL:-}" ]]; then
  echo "NOTE: NEXT_PUBLIC_APP_URL was left empty. That is acceptable for this app on Cloud Run because it derives the host from request headers."
fi

if [[ -z "${STRIPE_WEBHOOK_SECRET:-}" ]]; then
  echo "NEXT STEP: create the Stripe webhook endpoint at:"
  echo "  $SERVICE_URL/api/webhooks/stripe"
  echo "Then add STRIPE_WEBHOOK_SECRET to .env.arcade and rerun:"
  echo "  bash scripts/arcade/deploy_arcade.sh"
fi