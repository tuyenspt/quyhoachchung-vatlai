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
- Kế thừa từ trang "Kiểm tra CSDL quy hoạch": nền Google Maps / Google vệ tinh (có và không nhãn) / OpenStreetMap / ảnh Esri / không nền;
  ký hiệu điểm vẽ sẵn (vòng nét đứt, màu theo tính kế thừa: đỏ giữ nguyên, đỏ + xanh nâng cấp, xanh xây mới) cho công trình HTXH và trạm điện;
  nút **Aa Tên** bật/tắt tên đối tượng; nhãn Quần đảo Hoàng Sa, Trường Sa (Việt Nam) khi thu nhỏ; cây lớp có ô mẫu, số điểm/đường/vùng,
  nút phóng tới lớp và ô lọc lớp; khung thông tin cố định bên phải kèm toạ độ VN-2000 và WGS84 của điểm bấm; toạ độ VN-2000 theo con trỏ.

> Nền Google dùng ô bản đồ trực tiếp như trang Kiểm tra CSDL. Điều khoản Google Maps Platform không cho phép cách này trên trang công khai;
> muốn dùng chính thức cần khoá API (Map Tiles API). Xoá 3 dòng `gmap`, `ghyb`, `gsat` trong `assets/config.js` để tắt.
- Nền 3D: nút **⛰ 3D** bật địa hình 3D (nghiêng 60°, bóng đổ địa hình, bầu trời), giữ chuột phải hoặc Ctrl + kéo để xoay;
  mở thẳng bằng `ban-do.html?3d=1`. Địa hình lấy từ Mapzen Terrain Tiles (dữ liệu mở trên AWS), hệ số phóng đại ở `DIA_HINH.phongDai`.
- Lấy từ 3d.aiseess.com (tham chiếu trực tiếp, không lưu trong repo): nền **Nền địa lý (3d.aiseess.com)** trong danh sách bản đồ nền,
  và lớp ảnh **Quy hoạch chung Hà Nội 2030** trong nhóm "Lớp tham khảo trực tuyến" (`?tk=tk-qhhn2030`). Sửa trong `NEN` và `THAM_KHAO` của `assets/config.js`.

> Trang 3d.aiseess.com không công bố điều khoản sử dụng. Mô hình nhà 3D (3D Tiles) của trang chỉ phủ nội thành Hà Nội, không tới Vật Lại;
> địa hình của trang dùng Cesium World Terrain qua khoá Cesium ion riêng nên không dùng lại.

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
