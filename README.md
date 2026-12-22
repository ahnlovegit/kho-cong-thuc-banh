# Kho công thức bánh

Trang web để nhập, sửa và xuất công thức làm bánh. Dán cả công thức vào, trang tự tách thành tên, nguyên liệu và các bước.

## Các tệp

| Tệp | Dùng để |
|---|---|
| `index.html` | Bố cục và giao diện |
| `parse.js` | Tách chữ dán vào thành các ô |
| `app.js` | Biểu mẫu, danh sách, lưu, ảnh, nhập và xuất |

## Dữ liệu nằm ở đâu

Công thức được lưu trong kho dữ liệu của trang khi mở trong Claude, **không** nằm trong repo này. Mở trang ở nơi khác thì xem được biểu mẫu nhưng chưa lưu được.

## Dùng công thức cho website

Bấm “Xuất dữ liệu”, chọn “Món sẵn sàng” để tải `recipes.json`. Mỗi món gồm:

| Trường | Ý nghĩa |
|---|---|
| `slug` | Tên trên địa chỉ web, ví dụ `banh-mi` |
| `name`, `category`, `difficulty`, `total_time`, `oven_temp` | Thông tin chung (nhiệt độ theo °C) |
| `yield_amount`, `yield_unit` | Ra được bao nhiêu, ví dụ 2 ổ |
| `ingredients` | Danh sách: `n` tên, `a` lượng, `u` đơn vị, `note` ghi chú, `flour` là bột (tính 100% trong Baker’s %) |
| `steps`, `tips` | Mỗi dòng một ý. `## ` là tiêu đề, `! ` là lưu ý |
| `photos` | Ảnh kèm sẵn trong tệp, ảnh đầu là ảnh bìa |
| `status` | `ready` (sẵn sàng) hoặc `draft` (nháp) |
