# Kế hoạch Dual Checkout

## Mục tiêu

Hỗ trợ đồng thời 2 luồng Stripe Checkout trong cùng một ứng dụng với 2 hành động tách biệt rõ ràng:

- `one-time payment`
- `subscription`

Mã nguồn hiện tại đã dùng `Checkout Session`, đây là hướng đúng. Phần cần thay đổi nằm ở trải nghiệm sử dụng và độ rõ ràng của cấu hình: thay vì chỉ có 1 nút chung và 1 biến `STRIPE_PRICE_ID`, ứng dụng nên hiển thị 2 nhánh rõ ràng và xác thực đúng loại Stripe Price cho từng nhánh.

## Hiện trạng

Luồng hiện tại đang xoay quanh một `priceId` duy nhất:

- Biến môi trường đang dùng `STRIPE_PRICE_ID`
- UI hiện có 1 nút checkout
- Phía server lấy Stripe Price và tự suy ra:
  - `one_time` -> `mode: 'payment'`
  - `recurring` -> `mode: 'subscription'`

Các file liên quan:

- `src/server/env/env.ts`
- `.env.example`
- `src/features/billing/components/checkout-card.tsx`
- `src/features/billing/components/checkout-workbench.tsx`
- `src/features/billing/schemas/create-checkout-session.schema.ts`
- `src/features/billing/server/billing.service.ts`
- `src/features/billing/actions/create-checkout-session.action.ts`
- `src/features/billing/types/billing-debug.ts`
- `src/app/api/stripe/checkout/route.ts`
- `docs/run-local.md`
- `docs/stripe-cloud-run.md`

## Trải nghiệm mục tiêu

Ở màn hình `billing`, hiển thị 2 hành động riêng thay vì 1 hành động chung:

- `one-time payment`
- `start subscription`

Hành vi mong muốn:

- Mỗi nút đều gọi cùng một API checkout nội bộ.
- Request phải gửi kèm loại checkout đã chọn, ví dụ:
  - `checkoutKind: 'one_time'`
  - `checkoutKind: 'subscription'`
- Server tự ánh xạ sang Stripe Price tương ứng đã cấu hình cho loại đó.
- Server kiểm tra đúng loại Stripe Price trước khi tạo session.
- UI cần hiển thị luồng nào đã được chọn và Price ID nào đang được sử dụng.

## Thiết kế đề xuất

### 1. Tách biến môi trường theo đúng mục đích nghiệp vụ

Thay biến Stripe Price chung hiện tại bằng 2 biến môi trường tường minh:

- `STRIPE_ONE_TIME_PRICE_ID`
- `STRIPE_SUBSCRIPTION_PRICE_ID`

Lý do:

- `Price` là thành phần quyết định đây là thanh toán một lần hay thanh toán định kỳ trên Stripe.
- Dùng 2 biến riêng giúp loại bỏ sự mơ hồ.
- UI có thể bật hoặc tắt từng nút một cách độc lập.

Chiến lược chuyển tiếp tùy chọn:

- Tạm thời giữ `STRIPE_PRICE_ID` để tương thích ngược.
- Ưu tiên 2 biến mới trong toàn bộ luồng UI và API.
- Xóa biến cũ sau khi luồng 2 nút đã ổn định.

Các file cần cập nhật:

- `.env.example`
- `src/server/env/env.ts`
- `docs/run-local.md`
- `docs/stripe-cloud-run.md`

### 2. Làm cho API thể hiện rõ loại checkout

Cập nhật schema request để phía frontend nói rõ ý định ngay từ đầu.

Ví dụ cấu trúc request:

```json
{
  "checkoutKind": "one_time",
  "quantity": 1
}
```

hoặc

```json
{
  "checkoutKind": "subscription",
  "quantity": 1
}
```

Không nên phụ thuộc vào việc frontend gửi `priceId` tùy ý cho luồng chính. Server nên toàn quyền ánh xạ:

- `one_time` -> `STRIPE_ONE_TIME_PRICE_ID`
- `subscription` -> `STRIPE_SUBSCRIPTION_PRICE_ID`

Lý do:

- Tránh dùng nhầm hoặc trộn sai Stripe Price.
- Giữ luật nghiệp vụ ở phía server.
- Giúp log dễ đọc và dễ lần vết hơn.

Các file cần cập nhật:

- `src/features/billing/schemas/create-checkout-session.schema.ts`
- `src/app/api/stripe/checkout/route.ts`
- `src/features/billing/actions/create-checkout-session.action.ts`

### 3. Kiểm tra loại Price ở phía server

Giữ bước hiện tại là `stripe.prices.retrieve(priceId)`, nhưng đổi luật kiểm tra như sau:

- Nếu checkout kind là `one_time`, Stripe Price lấy về bắt buộc phải là `one_time`
- Nếu checkout kind là `subscription`, Stripe Price lấy về bắt buộc phải là `recurring`

Nếu Price được cấu hình không khớp với loại mong đợi, trả về lỗi rõ ràng thay vì âm thầm chạy tiếp.

Ví dụ các trường hợp cấu hình sai:

- Nút `one-time payment` đang dùng recurring price
- Nút `start subscription` đang dùng one-time price

Đây là bước quan trọng nhất để UI 2 nút thực sự đáng tin cậy.

Các file cần cập nhật:

- `src/features/billing/server/billing.service.ts`

### 4. Giữ một API endpoint nhưng bổ sung metadata cho response

Route hiện tại `/api/stripe/checkout` có thể giữ nguyên.

Nên mở rộng response thành công và dữ liệu debug với các trường như:

- `checkoutKind`
- `resolvedPriceId`
- `priceType`
- `mode`

Việc này sẽ giúp `Checkout Workbench` dễ đọc hơn nhiều khi chuyển qua lại giữa 2 luồng.

Các file cần cập nhật:

- `src/features/billing/types/billing-debug.ts`
- `src/server/stripe/debug-store.ts`
- `src/app/api/stripe/checkout/route.ts`
- `src/features/billing/server/billing.service.ts`

### 5. Cập nhật UI `billing` để hiển thị 2 hành động riêng

`Checkout Workbench` hiện tại đang dùng:

- một nút
- một Price ID được hiển thị
- một phần xem trước request chung

Cần đổi thành:

- thẻ hoặc cụm nút cho `one-time payment`
- thẻ hoặc cụm nút cho `subscription`
- trạng thái cấu hình riêng cho từng luồng
- phần xem trước request riêng cho từng luồng

Hành vi UI đề xuất:

- Hiển thị 2 nút cạnh nhau trên desktop và xếp dọc trên mobile
- Gắn nhãn rõ ràng:
  - `one-time payment`
  - `start subscription`
- Nếu thiếu một biến môi trường thì chỉ vô hiệu hóa nút tương ứng
- Hiển thị Price ID đã ánh xạ cho từng luồng
- Hiển thị luồng đang chọn trong phần tóm tắt response API gần nhất

Các file cần cập nhật:

- `src/features/billing/components/checkout-card.tsx`
- `src/features/billing/components/checkout-workbench.tsx`

### 6. Tăng khả năng quan sát webhook cho luồng `subscription`

Phần xử lý webhook hiện tại đã ghi nhận:

- `checkout.session.completed`
- `payment_intent.succeeded`

Đối với nút `subscription`, nên ghi thêm ít nhất một sự kiện riêng của billing để dễ debug, ví dụ:

- `invoice.paid`
- hoặc `customer.subscription.created`

Phần này chưa bắt buộc cho bước tách nút ban đầu, nhưng sẽ làm luồng `subscription` dễ theo dõi hơn trong timeline của dashboard.

Các file cần cập nhật:

- `src/app/api/webhooks/stripe/route.ts`
- `src/features/billing/server/billing.service.ts`

## Mô hình dữ liệu đề xuất

Enum nội bộ gợi ý:

```ts
type CheckoutKind = 'one_time' | 'subscription';
```

Ánh xạ ở phía server gợi ý:

```ts
const stripePriceByKind = {
  one_time: env.STRIPE_ONE_TIME_PRICE_ID,
  subscription: env.STRIPE_SUBSCRIPTION_PRICE_ID,
};
```

Hành vi mong muốn sau khi ánh xạ:

- `one_time` -> kỳ vọng Stripe `price.type === 'one_time'` -> tạo `Checkout Session` với `mode: 'payment'`
- `subscription` -> kỳ vọng Stripe `price.type === 'recurring'` -> tạo `Checkout Session` với `mode: 'subscription'`

## Các bước triển khai

1. Thêm 2 biến môi trường mới và nối chúng vào phần parse env.
2. Cập nhật tài liệu và `.env.example`.
3. Mở rộng schema request checkout với `checkoutKind`.
4. Refactor checkout service để server tự ánh xạ Price theo từng loại.
5. Thêm kiểm tra chặt chẽ giữa loại được yêu cầu và Stripe `price.type`.
6. Mở rộng payload debug để nhìn thấy luồng đã chọn.
7. Tách UI thử nghiệm thành 2 hành động tường minh.
8. Thêm ít nhất một sự kiện webhook riêng cho luồng `subscription` vào timeline debug.
9. Tự kiểm thử thủ công cả hai luồng trong Stripe Sandbox.

## Kế hoạch kiểm thử thủ công

### Luồng `one-time payment`

- Gán `STRIPE_ONE_TIME_PRICE_ID` bằng một Stripe Price loại `one_time`
- Bấm `one-time payment`
- Xác nhận response API hiển thị:
  - `checkoutKind: one_time`
  - `priceType: one_time`
  - `mode: payment`
- Hoàn tất Checkout
- Xác nhận webhook và trang quay về đều thể hiện luồng thanh toán thành công

### Luồng `subscription`

- Gán `STRIPE_SUBSCRIPTION_PRICE_ID` bằng một Stripe Price loại `recurring`
- Bấm `start subscription`
- Xác nhận response API hiển thị:
  - `checkoutKind: subscription`
  - `priceType: recurring`
  - `mode: subscription`
- Hoàn tất Checkout
- Xác nhận timeline webhook có sự kiện hoàn tất checkout và ít nhất một sự kiện billing liên quan đến `subscription`

### Kiểm thử cấu hình sai

- Gán `STRIPE_ONE_TIME_PRICE_ID` bằng một Stripe Price loại `recurring` và xác nhận API từ chối
- Gán `STRIPE_SUBSCRIPTION_PRICE_ID` bằng một Stripe Price loại `one_time` và xác nhận API từ chối
- Xóa một biến môi trường và xác nhận chỉ nút tương ứng bị vô hiệu hóa

## Rủi ro

- Nếu ứng dụng vẫn tiếp tục chấp nhận `priceId` tùy ý từ trình duyệt, luồng 2 nút vẫn có thể bị vượt qua ngoài ý muốn.
- Luồng `subscription` có thể trông như đã “thành công” ở cấp độ Checkout dù ứng dụng chưa có khả năng quan sát webhook billing đủ tốt.
- Nếu tái sử dụng nguyên dạng dữ liệu debug hiện tại mà không có `checkoutKind`, UI sẽ khó hiểu hơn khi tồn tại đồng thời 2 luồng.

## Khuyến nghị

Nên triển khai phiên bản 2 nút với cơ chế để server tự ánh xạ Price và kiểm tra chặt loại Price.

Cách này mang lại:

- trải nghiệm rõ ràng hơn
- chọn đúng `mode` của Stripe
- cấu hình an toàn hơn
- debug dễ hơn

Đây là hướng tốt hơn về lâu dài so với việc giữ một nút chung và buộc người dùng phải nhớ xem Stripe Price nào đang nằm trong env ở thời điểm hiện tại.