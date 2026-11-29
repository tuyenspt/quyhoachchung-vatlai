# Quy hoạch chung xã Vật Lại – Bản đồ số

Trang web tĩnh tra cứu **Quy hoạch chung xã Vật Lại, thành phố Hà Nội đến năm 2045**: hiện trạng và quy hoạch sử dụng đất, khu phát triển, giao thông, hạ tầng xã hội, hạ tầng kỹ thuật, theo từng thôn.

> ⚠️ Dữ liệu **dự thảo**, dựng từ bản vẽ CAD, chưa phải hồ sơ được phê duyệt. Mã ĐVHC xã đang để tạm `00000`.

**Xem trang:** https://tuyenspt.github.io/quyhoachchung-vatlai/

## Chức năng

- Trang chủ: số liệu nhanh, thẻ chuyên đề, bảng cân bằng sử dụng đất HT 2025 / QH 2045, danh sách 16 thôn, tải dữ liệu GeoJSON.
- Bản đồ: chuyên đề (`ban-do.html?cd=...`), cây lớp theo bản vẽ QH-2.x / QH-4.x / QH-05, độ trong suốt, chú giải tự sinh, bản đồ nền đường phố / vệ tinh.
- Bấm đối tượng xem thuộc tính (tên trường và mã đã dịch sang tiếng Việt).
- **Tra cứu tại điểm**: thôn, loại đất hiện trạng, loại đất quy hoạch, mã ô, khu phát triển.
- **So sánh** hiện trạng – quy hoạch bằng thanh trượt.
- Lọc theo thôn, tìm kiếm không dấu (thôn, địa danh, công trình, mã ô), danh sách công trình.
- Đo dài, đo diện tích, định vị, toàn màn hình, sao chép liên kết, in.

## Công nghệ

HTML/CSS/JS thuần + [MapLibre GL JS](https://maplibre.org/) 4.7.1 (đóng kèm trong `assets/vendor`). Dữ liệu GeoJSON WGS84 xuất từ `.gdb` bằng GDAL. Host bằng GitHub Pages, không cần máy chủ.

## Tài liệu

- [docs/HUONG_DAN.md](docs/HUONG_DAN.md) – các bước xây dựng, chạy thử, xuất bản, cập nhật
- [docs/CAU_TRUC_DU_LIEU.md](docs/CAU_TRUC_DU_LIEU.md) – cấu trúc dữ liệu GIS gợi ý cho trang
- [docs/NGHIEN_CUU_THAM_KHAO.md](docs/NGHIEN_CUU_THAM_KHAO.md) – chức năng trang tham khảo và cách áp dụng

## Chạy trên máy

```bash
python3 -m http.server 8080   # mở http://localhost:8080/
```

## Giấy phép

Mã nguồn: chưa chọn giấy phép (chủ repo quyết định). MapLibre GL JS: BSD-3-Clause (xem `assets/vendor/maplibre-gl-4.7.1/LICENSE.txt`). Bản đồ nền © OpenStreetMap contributors, ảnh vệ tinh © Esri.
