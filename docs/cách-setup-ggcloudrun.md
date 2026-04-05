Mình hiểu `GCR` ở đây là `Google Cloud Run`. Nếu mục tiêu là nhớ lâu để sau này áp vào system thật, mình gợi ý nhớ theo chuỗi này:

`Project -> APIs -> IAM -> Secrets -> Deploy -> Stripe webhook -> Test`

**Plan trọng tâm**
1. Tạo tài khoản Google Cloud và bật billing.
   - Tạo 1 project riêng cho sandbox, ví dụ `stripe-cloudrun-sandbox`.
   - Không nên test trên project prod.

2. Cài `gcloud CLI` và đăng nhập.
   - Chạy `gcloud init`
   - Chọn đúng project
   - Chọn region bạn sẽ deploy, ví dụ `asia-southeast1`

3. Enable các API cần thiết.
   - `Cloud Run Admin API`
   - `Cloud Build API`
   - `Artifact Registry API`
   - `Secret Manager API`
   - `Cloud Logging API`
   - Lệnh nhớ nhanh:
```bash
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  logging.googleapis.com
```

4. Chuẩn bị IAM theo hướng dễ quản lý.
   - Tạo 1 runtime service account riêng cho Cloud Run, ví dụ `cloudrun-stripe-runtime`
   - Runtime service account này nên có tối thiểu:
     - `Secret Manager Secret Accessor`
   - User deploy nên có:
     - `Cloud Run Admin`
     - `Cloud Run Source Developer`
     - `Service Account User`
   - Ý chính: app chạy bằng một service account riêng, không dùng default service account nếu làm system thật.

5. Chuẩn bị secrets và env vars.
   - Secrets nên đưa vào `Secret Manager`:
     - `STRIPE_SECRET_KEY`
     - `STRIPE_WEBHOOK_SECRET`
   - Env vars thường:
     - `NEXT_PUBLIC_APP_URL`
     - `STRIPE_ONE_TIME_PRICE_ID`
     - `STRIPE_SUBSCRIPTION_PRICE_ID`
   - Ghi nhớ:
     - `secret key`, `webhook secret` là bí mật
     - `price id` không quá nhạy cảm, có thể để env thường

6. Deploy app lên Cloud Run.
   - Repo này đã có `Dockerfile`, nên Cloud Run source deploy/build được khá thuận lợi
   - Nếu deploy từ source:
     - Cloud Build sẽ build image
     - Artifact Registry sẽ giữ image
   - Với bước test, để service `allow unauthenticated`
   - Sau khi deploy, lấy `service URL`

7. Gắn Stripe vào Cloud Run URL.
   - Tạo webhook endpoint trên Stripe test mode:
     - `https://YOUR_CLOUD_RUN_URL/api/webhooks/stripe`
   - Subscribe ít nhất các event:
     - `checkout.session.completed`
     - `payment_intent.succeeded`
     - `invoice.paid`
     - `customer.subscription.created`
   - Copy webhook signing secret mới về `STRIPE_WEBHOOK_SECRET`

8. Cập nhật `NEXT_PUBLIC_APP_URL` đúng bằng URL Cloud Run rồi redeploy.
   - Vì success/cancel URL của Stripe cần quay về đúng domain đang chạy thật

9. Test end-to-end.
   - Mở `/dashboard/billing`
   - Test `one-time payment`
   - Test `subscription`
   - Xem 2 nơi:
     - Cloud Run logs: request app nhận được, webhook vào app
     - Stripe Workbench/Logs + Events: request `checkout.sessions.create`, event webhook

**Để hiểu và nhớ lâu**
- Google Cloud Run lo `chạy app`
- Cloud Build lo `build image`
- Artifact Registry lo `giữ image`
- Secret Manager lo `giữ secret`
- Stripe lo `payment/subscription`
- Webhook là cầu nối để Stripe báo kết quả thật về app

**Khi lên system thật, nhớ thêm 4 thứ**
- Tách hẳn `test project` và `prod project`
- Dùng custom domain
- Dùng service account riêng, quyền tối thiểu
- Theo dõi logs + secret rotation

**Docs chính thức**
- Cloud Run deploy from source: https://cloud.google.com/run/docs/deploying-source-code
- Cloud Run + service identity: https://docs.cloud.google.com/run/docs/configuring/services/service-identity
- Cloud Run + secrets: https://cloud.google.com/run/docs/configuring/services/secrets
- Stripe CLI: https://docs.stripe.com/stripe-cli/install
- Stripe Dashboard / Workbench: https://docs.stripe.com/development/dashboard/request-logs
- Stripe webhook endpoints: https://docs.stripe.com/api/webhook_endpoints
