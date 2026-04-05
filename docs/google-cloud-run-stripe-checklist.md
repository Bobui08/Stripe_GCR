# Checklist triển khai Stripe với Google Cloud Run trong Arcade

## Rule ngắn gọn

Trong `Qwiklabs`, mặc định hãy để:

```dotenv
ARCADE_USE_SECRET_MANAGER=false
```

Lý do:

- nhiều lab account không được phép chạy `gcloud projects add-iam-policy-binding`
- nếu cố dùng `Secret Manager` + custom runtime service account, script dễ bị dừng ở bước cấp quyền IAM
- với môi trường test nhanh, inject trực tiếp env vars vào `Cloud Run` là thực dụng nhất

## Flow nên nhớ

1. sửa `.env.arcade`
2. chạy `bash scripts/arcade/bootstrap_arcade.sh`
3. lấy `Webhook URL`
4. tạo webhook trên Stripe
5. điền `STRIPE_WEBHOOK_SECRET`
6. chạy lại `bash scripts/arcade/deploy_arcade.sh`

## Khi nào mới bật Secret Manager

Chỉ dùng:

```dotenv
ARCADE_USE_SECRET_MANAGER=true
```

khi account lab của bạn có quyền sửa IAM policy project.