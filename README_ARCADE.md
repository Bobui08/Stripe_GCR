# Triển khai nhanh trên Google Cloud Arcade / Skills Boost

Repo này đã có `Dockerfile`, nên cách thực dụng nhất cho môi trường lab ngắn hạn là dùng `gcloud run deploy --source .` để Google tự build và deploy.

## Mục tiêu

- ít thao tác tay
- ít bước tương tác
- mỗi lab mới chỉ cần điền lại vài biến rồi chạy script
- secret và service account được tạo lại nhanh cho project tạm thời

## File chính

- `scripts/arcade/check_env.sh`: kiểm tra nhanh biến cần thiết trước khi deploy
- `scripts/arcade/setup_arcade.sh`: enable API, tạo runtime service account, tạo hoặc cập nhật secret
- `scripts/arcade/deploy_arcade.sh`: chạy preflight, setup rồi deploy Cloud Run
- `scripts/arcade/bootstrap_arcade.sh`: entrypoint ngắn nhất cho lab mới
- `.env.arcade.example`: mẫu cấu hình cho môi trường Arcade
- `.gcloudignore`: giảm context upload khi `gcloud run deploy --source .`

## Biến cần chuẩn bị

### Bắt buộc

- `STRIPE_SECRET_KEY`
- `STRIPE_ONE_TIME_PRICE_ID`
- `STRIPE_SUBSCRIPTION_PRICE_ID`

### Secret

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`

### Tùy chọn

- `PROJECT_ID`
- `REGION`
- `SERVICE_NAME`
- `RUNTIME_SERVICE_ACCOUNT_NAME`
- `NEXT_PUBLIC_APP_NAME`
- `NEXT_PUBLIC_APP_URL`
- `STRIPE_WEBHOOK_SECRET` ở lần deploy đầu tiên

`PROJECT_ID` có thể để trống nếu bạn đã `gcloud config set project` đúng project lab hiện tại.

## Cách chạy nhanh cho mỗi lab mới

### Bước 1. Tạo file env riêng cho lab

```bash
cp .env.arcade.example .env.arcade
```

Điền các placeholder trong `.env.arcade`:

- `STRIPE_SECRET_KEY=sk_test_xxx`
- `STRIPE_ONE_TIME_PRICE_ID=price_xxx`
- `STRIPE_SUBSCRIPTION_PRICE_ID=price_xxx`
- `NEXT_PUBLIC_APP_NAME='Next.js Stripe Sandbox'`
- tùy chọn: `PROJECT_ID`, `REGION`, `SERVICE_NAME`

### Bước 2. Deploy nhanh

```bash
bash scripts/arcade/bootstrap_arcade.sh
```

Script sẽ tự làm các việc sau:

- set project và region cho `gcloud`
- enable các API cần thiết
- tạo runtime service account nếu chưa có
- cấp quyền đọc secret cho runtime service account
- tạo hoặc cập nhật secret trong `Secret Manager`
- deploy app lên `Cloud Run`
- in ra `Service URL`, `Billing URL`, `Webhook URL`

### Bước 3. Gắn Stripe webhook

Sau khi có `Service URL`, tạo webhook endpoint trên Stripe:

```text
https://YOUR_SERVICE_URL/api/webhooks/stripe
```

Event nên subscribe tối thiểu:

- `checkout.session.completed`
- `payment_intent.succeeded`
- `invoice.paid`
- `customer.subscription.created`

Lấy `Webhook Signing Secret`, cập nhật lại `.env.arcade`:

```dotenv
STRIPE_WEBHOOK_SECRET=whsec_xxx
```

Rồi deploy lại:

```bash
bash scripts/arcade/deploy_arcade.sh
```

## Lệnh hữu ích

### Kiểm tra biến trước khi deploy

```bash
bash scripts/arcade/check_env.sh
```

### Chỉ setup project

```bash
bash scripts/arcade/setup_arcade.sh
```

### Chỉ deploy lại service

```bash
bash scripts/arcade/deploy_arcade.sh
```

## Cách nhớ ngắn

`project mới -> copy .env.arcade -> chạy bootstrap -> lấy Service URL -> tạo Stripe webhook -> thêm STRIPE_WEBHOOK_SECRET -> deploy lại`

## Ghi chú

- Flow này tối ưu cho `Google Cloud Arcade / Skills Boost`, không cố thiết kế nặng theo production.
- `gcloud run deploy --source .` sẽ dùng `Cloud Build` và lưu image vào `Artifact Registry`.
- App này có thể tự suy ra host từ request header, nên `NEXT_PUBLIC_APP_URL` có thể để trống trong bước test nhanh trên `Cloud Run`.