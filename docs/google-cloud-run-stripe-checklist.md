# Checklist triển khai Stripe với Google Cloud Run trong Arcade

File này là bản ghi nhớ ngắn để bạn re-bootstrap thật nhanh mỗi khi có lab mới trong `Google Cloud Arcade / Skills Boost`.

Chuỗi cần nhớ:

`Project -> APIs -> Service Account -> Secrets -> Deploy -> Webhook -> Test`

## 1. Hiểu mục tiêu của flow này

Mỗi lần `Start Lab` bạn sẽ có:

- account tạm thời mới
- project mới
- service và secret cũ bị mất

Vì vậy mục tiêu không phải là tối ưu theo production phức tạp, mà là:

- setup lại thật nhanh
- ít click trên Console
- chạy lại được nhiều lần
- ưu tiên `gcloud` và script

## 2. Thứ cần có trước khi deploy

### Stripe

- [ ] `STRIPE_SECRET_KEY`
- [ ] `STRIPE_ONE_TIME_PRICE_ID`
- [ ] `STRIPE_SUBSCRIPTION_PRICE_ID`
- [ ] `STRIPE_WEBHOOK_SECRET` nếu đã tạo webhook trước đó

### Google Cloud

- [ ] đã vào đúng lab
- [ ] đã có `gcloud`
- [ ] đã login bằng account lab
- [ ] `gcloud config get-value project` trả ra đúng project lab hiện tại

## 3. API cần enable cho project lab mới

Script đã tự enable các API này, nhưng bạn nên nhớ chúng để hiểu hệ thống:

- [ ] `run.googleapis.com`
- [ ] `cloudbuild.googleapis.com`
- [ ] `artifactregistry.googleapis.com`
- [ ] `secretmanager.googleapis.com`
- [ ] `logging.googleapis.com`
- [ ] `iam.googleapis.com`

Cách nhớ:

- `Cloud Run` chạy app
- `Cloud Build` build từ source
- `Artifact Registry` giữ image
- `Secret Manager` giữ secret
- `Logging` để coi log
- `IAM` để tạo service account và cấp quyền

## 4. Runtime service account cần gì

Script sẽ tạo runtime service account riêng cho Cloud Run, mặc định là `arcade-runner`.

Quyền chính cần có:

- [ ] `roles/secretmanager.secretAccessor`

Mục đích:

- service trên `Cloud Run` đọc được `STRIPE_SECRET_KEY`
- service đọc được `STRIPE_WEBHOOK_SECRET` sau khi bạn thêm webhook

## 5. File và script đã có trong repo

- [ ] `.env.arcade.example`
- [ ] `.gcloudignore`
- [ ] `scripts/arcade/check_env.sh`
- [ ] `scripts/arcade/setup_arcade.sh`
- [ ] `scripts/arcade/deploy_arcade.sh`
- [ ] `scripts/arcade/bootstrap_arcade.sh`
- [ ] `README_ARCADE.md`

## 6. Quy trình nhanh cho mỗi lab mới

### Bước 1. Tạo file env cho lab hiện tại

```bash
cp .env.arcade.example .env.arcade
```

Điền tối thiểu:

```dotenv
PROJECT_ID=
REGION=us-central1
SERVICE_NAME=stripe-sandbox
RUNTIME_SERVICE_ACCOUNT_NAME=arcade-runner
NEXT_PUBLIC_APP_NAME='Next.js Stripe Sandbox'
NEXT_PUBLIC_APP_URL=
STRIPE_ONE_TIME_PRICE_ID=price_xxx
STRIPE_SUBSCRIPTION_PRICE_ID=price_xxx
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=
```

Ghi nhớ:

- `PROJECT_ID` có thể để trống nếu `gcloud` đã trỏ đúng project
- `NEXT_PUBLIC_APP_URL` có thể để trống ở bước test nhanh
- `STRIPE_WEBHOOK_SECRET` có thể để trống ở lần deploy đầu

### Bước 2. Chạy một lệnh để bootstrap nhanh

```bash
bash scripts/arcade/bootstrap_arcade.sh
```

Script này sẽ tự:

- [ ] kiểm tra env
- [ ] enable API
- [ ] tạo runtime service account
- [ ] cấp quyền đọc secret
- [ ] tạo hoặc cập nhật secret
- [ ] deploy `Cloud Run`
- [ ] in ra `Service URL`

### Bước 3. Tạo Stripe webhook sau khi đã có URL

Lấy URL script in ra rồi tạo endpoint:

```text
https://YOUR_SERVICE_URL/api/webhooks/stripe
```

Event nên chọn:

- [ ] `checkout.session.completed`
- [ ] `payment_intent.succeeded`
- [ ] `invoice.paid`
- [ ] `customer.subscription.created`

Sau đó copy `Webhook Signing Secret` vào `.env.arcade`:

```dotenv
STRIPE_WEBHOOK_SECRET=whsec_xxx
```

Rồi deploy lại:

```bash
bash scripts/arcade/deploy_arcade.sh
```

## 7. Sau deploy cần kiểm tra gì

### Trên app

- [ ] mở `/dashboard/billing`
- [ ] test `one-time payment`
- [ ] test `subscription`
- [ ] xem `checkoutKind`, `mode`, `priceType`, `resolvedPriceId`

### Trên Stripe Dashboard

- [ ] xem `Logs`
- [ ] xem `Events`
- [ ] xem `Payments`
- [ ] xem `Subscriptions`

### Trên Cloud Run

- [ ] xem `Cloud Run logs`
- [ ] xác nhận request vào app thành công
- [ ] xác nhận webhook vào `/api/webhooks/stripe`

## 8. Cách hiểu nhanh để nhớ lâu

Nếu chỉ nhớ vài ý cốt lõi, hãy nhớ:

- `Price ID` quyết định flow `one-time payment` hay `subscription`
- `STRIPE_SECRET_KEY` cho app gọi Stripe API
- `STRIPE_WEBHOOK_SECRET` cho app verify webhook từ Stripe
- `Cloud Run` chạy app public
- `Secret Manager` giữ secret cho service
- webhook là cầu nối để Stripe báo kết quả thật về app

## 9. Checklist siêu ngắn cho lab mới

- [ ] vào lab mới
- [ ] copy `.env.arcade.example` thành `.env.arcade`
- [ ] điền `STRIPE_SECRET_KEY` và 2 `Price ID`
- [ ] chạy `bash scripts/arcade/bootstrap_arcade.sh`
- [ ] lấy `Service URL`
- [ ] tạo Stripe webhook tới `/api/webhooks/stripe`
- [ ] điền `STRIPE_WEBHOOK_SECRET`
- [ ] chạy lại `bash scripts/arcade/deploy_arcade.sh`
- [ ] test cả `one-time payment` và `subscription`