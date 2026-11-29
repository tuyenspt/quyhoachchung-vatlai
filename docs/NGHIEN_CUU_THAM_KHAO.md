# Nghiên cứu trang tham khảo bandosongochoi.hanoi.gov.vn

Khảo sát ngày 29/11/2026. Chỉ tham khảo **chức năng**; trang Vật Lại không sao chép giao diện, tên gọi hay thương hiệu của trang Hà Nội.

## Trang tham khảo là gì

`bandosongochoi.hanoi.gov.vn` là **"Bản đồ số xã Ngọc Hồi"** (thành phố Hà Nội), cổng bản đồ số do UBND xã Ngọc Hồi vận hành. Nội dung chính là bản đồ điểm về kinh tế – văn hóa của xã, không phải bản đồ sông Hồng.

## Chức năng quan sát được

| Nhóm | Chức năng trên trang Ngọc Hồi |
|---|---|
| Trang chủ | Giới thiệu, bộ đếm số lượng (doanh nghiệp, hộ kinh doanh, chợ, sản phẩm OCOP, di tích, làng nghề, điểm du lịch), danh sách nổi bật, bộ đếm lượt truy cập |
| Chuyên mục | Doanh nghiệp, Hộ kinh doanh, Quy hoạch, Di tích, Làng nghề – OCOP, Chợ quê, Du lịch (VR360) |
| Mỗi chuyên mục | Hai chế độ xem **Bản đồ số** và **Danh sách**, nút **Toàn màn hình**, bấm điểm để xem thông tin |
| Trang bản đồ `/ban-do` | Bản đồ toàn màn hình, lọc theo chuyên mục bằng tham số `?category=...`, bản đồ nền vệ tinh / địa hình, chỉ đường |
| Tài khoản | Đăng nhập, đăng ký (phục vụ cập nhật dữ liệu) |

Giới hạn khảo sát: mục "Quy hoạch" trên menu chưa có liên kết; các danh sách đang rỗng; máy chủ khảo sát không đọc được mã JavaScript nên chưa xác định thư viện bản đồ và tên lớp dữ liệu.

## Áp dụng cho trang Quy hoạch chung Vật Lại

| Ý tưởng từ trang tham khảo | Cách làm trên trang Vật Lại |
|---|---|
| Bộ đếm trên trang chủ | Ô số liệu: diện tích lập QH, dân số dự báo, số thôn, số ô quy hoạch, số công trình HTXH, số khu phát triển (đọc từ `data/meta.json`) |
| Chuyên mục + `?category=` | **Chuyên đề** bản đồ mở bằng `ban-do.html?cd=<mã>` (hiện trạng SDĐ, quy hoạch SDĐ, so sánh, khu phát triển, giao thông, HTXH, HTKT, thủy văn, thôn) |
| Bản đồ / Danh sách | Thẻ **Danh sách** liệt kê công trình HTXH, khu phát triển, nghĩa trang…, bấm để bay tới |
| Bấm điểm xem thông tin | Khung thông tin hiển thị bí danh tiếng Việt và nhãn miền giá trị của từng trường |
| Nền vệ tinh / đường phố | Chọn nền: Đường phố (OSM), Vệ tinh (Esri), Không nền |
| Toàn màn hình, định vị | Có sẵn (điều khiển MapLibre) |

Chức năng bổ sung riêng cho quy hoạch (trang tham khảo chưa có):

- Cây lớp theo ký hiệu bản vẽ QH-2.x, QH-4.x, QH-05; bật/tắt, chỉnh độ trong suốt.
- Chú giải tự sinh theo dữ liệu, kèm diện tích từng loại đất.
- **Tra cứu tại điểm**: bấm một vị trí, biết thôn, loại đất hiện trạng 2025, loại đất quy hoạch 2045, mã ô, khu phát triển và mục đích có thay đổi hay không.
- **So sánh hiện trạng – quy hoạch** bằng thanh trượt trên hai bản đồ đồng bộ.
- Lọc toàn bộ bản đồ theo thôn; tìm kiếm không dấu theo thôn, địa danh, công trình, mã ô.
- Đo chiều dài, diện tích; sao chép liên kết vị trí; in bản đồ.
- Bảng cân bằng sử dụng đất HT 2025 / QH 2045 và danh mục tải dữ liệu GeoJSON.

Có thể làm thêm ở giai đoạn sau: đăng nhập quản trị để cập nhật dữ liệu, ảnh 360°, góp ý của người dân trên bản đồ (cần máy chủ hoặc dịch vụ lưu trữ).
