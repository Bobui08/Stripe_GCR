---
name: markdown-tieng-viet
description: Soạn mới, dịch, và chỉnh sửa tài liệu Markdown `.md` bằng tiếng Việt có dấu, nhưng giữ nguyên các thuật ngữ gắn với code, feature, flow, UI label, API, và định danh kỹ thuật bằng tiếng Anh khi chúng liên quan trực tiếp tới implementation hoặc naming trong sản phẩm.
---

# Markdown tiếng Việt

Viết phần diễn giải của tài liệu Markdown bằng tiếng Việt có dấu, rõ ý, tự nhiên, và nhất quán.

## Quy tắc chính

- Dùng tiếng Việt cho tiêu đề, đoạn văn, danh sách, chú thích, mô tả, ghi chú, và phần giải thích.
- Không viết toàn bộ tài liệu bằng tiếng Anh nếu nội dung đó có thể diễn đạt tự nhiên bằng tiếng Việt.
- Giữ nguyên mã nguồn, khối lệnh, tên hàm, tên biến, tên API, đường dẫn file, tên package, biến môi trường, giá trị enum, và khóa JSON khi chúng là định danh kỹ thuật.
- Giữ nguyên tên sản phẩm hoặc tên riêng như `Stripe`, `GitHub`, `Next.js`, `Checkout Session`, `Payment Intent` khi việc dịch làm sai nghĩa hoặc gây khó hiểu.
- Giữ nguyên thuật ngữ feature hoặc UI label khi nó bám trực tiếp vào sản phẩm, logic code, log, analytics, schema, hoặc thiết kế tính năng. Ví dụ: `one-time payment`, `subscription`, `billing`, `workbench`, `start subscription`.
- Khi một thuật ngữ tiếng Anh là tên flow hoặc tên tính năng, ưu tiên giữ nguyên bằng tiếng Anh và đặt trong backtick.
- Tránh dịch các cụm làm thay đổi tên gọi thật của flow, button, feature, event, hoặc screen trong sản phẩm.

## Cách viết tài liệu `.md`

- Ưu tiên câu ngắn, trực tiếp, dễ quét.
- Dùng tiêu đề tiếng Việt có dấu cho toàn bộ cấu trúc tài liệu, trừ khi tiêu đề chính là tên feature hoặc tên tài liệu cần giữ nguyên.
- Khi dịch từ tài liệu tiếng Anh, chuyển phần diễn giải sang tiếng Việt nhưng giữ nguyên các thuật ngữ gắn với implementation.
- Khi mô tả luồng xử lý hoặc kế hoạch triển khai, dùng từ ngữ hành động rõ ràng như `Mục tiêu`, `Hiện trạng`, `Thiết kế đề xuất`, `Các bước triển khai`, `Rủi ro`, `Kế hoạch kiểm thử`.

## Ngoại lệ được phép giữ nguyên

- Khối mã fenced code block.
- Lệnh terminal và câu lệnh shell.
- Tên file, tên thư mục, đường dẫn, URL.
- Tên biến môi trường như `STRIPE_SECRET_KEY`.
- Kiểu dữ liệu, enum, tên trường API, payload JSON, hoặc schema cần khớp chính xác với mã nguồn.
- Tên flow, button, feature, component, page, event, hoặc product surface có liên hệ trực tiếp với code.

## Tự kiểm tra trước khi hoàn tất

- Kiểm tra xem phần diễn giải chung đã là tiếng Việt có dấu chưa.
- Kiểm tra xem thuật ngữ code và feature có bị dịch quá tay hay không.
- Kiểm tra xem tên flow, label, event, hoặc screen có còn khớp với cách gọi trong code và UI hay không.
- Nếu tài liệu có ví dụ mã, chỉ dịch phần mô tả xung quanh, không sửa nội dung mã trừ khi người dùng yêu cầu.