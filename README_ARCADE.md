# Triển khai nhanh trên Google Cloud Arcade / Skills Boost

Repo này đã có `Dockerfile`, nên cách thực dụng nhất cho môi trường lab ngắn hạn là dùng `gcloud run deploy --source .` để Google tự build và deploy.

## Mục tiêu

- ít thao tác tay
- ít bước tương tác
- mỗi lab mới chỉ cần điền lại vài biến rồi chạy script
- tránh bị kẹt bởi quyền IAM bị giới hạn trong Qwiklabs

## File chính

- `scripts/arcade/check_env.sh`: kiểm tra nhanh biến cần thiết trước khi deploy
- `scripts/arcade/setup_arcade.sh`: enable API và chuẩn bị project cho flow Arcade
- `scripts/arcade/deploy_arcade.sh`: chạy preflight, setup rồi deploy Cloud Run
- `scripts/arcade/bootstrap_arcade.sh`: entrypoint ngắn nhất cho lab mới
- `.env.arcade.example`: mẫu cấu hình cho môi trường Arcade
- `.gcloudignore`: giảm context upload khi `gcloud run deploy --source .`

## Chế độ mặc định cho Arcade

Mặc định script sẽ dùng `ARCADE_USE_SECRET_MANAGER=false`.

Điều đó có nghĩa là:

- `STRIPE_SECRET_KEY` và `STRIPE_WEBHOOK_SECRET` sẽ được inject trực tiếp vào `Cloud Run` bằng env vars
- script không cần gọi `gcloud projects add-iam-policy-binding`
- phù hợp hơn với tài khoản `Qwiklabs` thường bị chặn sửa IAM policy cấp project

Chỉ bật `ARCADE_USE_SECRET_MANAGER=true` khi lab của bạn thực sự cho phép sửa IAM policy và dùng `Secret Manager`.

## Cách chạy nhanh cho mỗi lab mới

```bash
cp .env.arcade.example .env.arcade
bash scripts/arcade/bootstrap_arcade.sh
```

Nếu sau đó bạn thêm `STRIPE_WEBHOOK_SECRET`, chỉ cần chạy lại:

```bash
bash scripts/arcade/deploy_arcade.sh
```