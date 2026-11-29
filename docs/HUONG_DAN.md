# Các bước xây dựng và cập nhật trang

## Bước 1. Chuẩn bị CSDL quy hoạch

CSDL `QHC_VatLai_2026.gdb` (VN-2000, KTT 105°) dựng từ bản vẽ DWG theo thiết kế CSDL QHC cấp xã. Kiểm tra trước khi xuất: ranh xã, 16 thôn, mã loại đất, mã thôn trên từng đối tượng.

## Bước 2. Cài công cụ

```bash
sudo apt-get install gdal-bin python3-gdal     # Ubuntu/Debian
# hoặc: conda install -c conda-forge gdal
```

Trên Windows có thể dùng OSGeo4W Shell hoặc QGIS (đi kèm GDAL và Python).

## Bước 3. Xuất GeoJSON WGS84

```bash
python3 scripts/xuat_geojson.py /duong/dan/QHC_VatLai_2026.gdb data/
```

Script đọc mọi lớp có dữ liệu, chuyển VN-2000 → WGS84 bằng 7 tham số của QĐ 05/2007/QĐ-BTNMT, đơn giản hóa 0,5 m, ghi `data/<Lop>.geojson` và `data/meta.json`. Kiểm tra nhanh: mở một file GeoJSON trong QGIS, đặt cạnh ảnh vệ tinh để xem lệch (thường dưới 1–2 m).

## Bước 4. Cấu hình hiển thị

Sửa `assets/config.js`:

- `LOP`: thêm/bớt lớp, đặt nhóm (nền, hiện trạng, quy hoạch), kiểu (fill/line/circle/label), trường tô màu, trường nhãn.
- `MAU_LOAI_DAT`, `MAU_KHU`, `MAU_DUONG`: bảng màu theo mã.
- `CHUYEN_DE`: bộ lớp bật sẵn cho từng chuyên đề, mở bằng `ban-do.html?cd=<id>`.
- `NEN`: bản đồ nền.

## Bước 5. Chạy thử trên máy

```bash
python3 -m http.server 8080
# mở http://localhost:8080/
```

Phải chạy qua máy chủ HTTP (không mở trực tiếp file) vì trang tải GeoJSON bằng `fetch`.

## Bước 6. Đưa lên GitHub và xuất bản

```bash
git add -A
git commit -m "Cập nhật dữ liệu QHC"
git push
```

Lần đầu: vào **Settings → Pages → Build and deployment → Source: GitHub Actions**. Workflow `.github/workflows/pages.yml` tự xuất bản mỗi lần đẩy lên nhánh `main`. Địa chỉ trang: `https://tuyenspt.github.io/quyhoachchung-vatlai/`.

## Bước 7. Cập nhật khi có quyết định phê duyệt

1. Cập nhật `.gdb` (mã ĐVHC xã thật thay `00000`, số quyết định, bổ sung các bản vẽ chuyên đề còn thiếu).
2. Sửa `VATLAI_DOAN`, `VATLAI_CAN_BANG_DAT` trong `scripts/schema_qhc_xa.py` nếu số liệu thay đổi.
3. Chạy lại Bước 3, kiểm tra Bước 5, đẩy lên (Bước 6).
4. Bỏ dòng cảnh báo "dữ liệu dự thảo" trong `index.html` và `ban-do.html` khi dữ liệu đã chính thức.

## Cấu trúc mã nguồn

```
index.html             trang chủ: giới thiệu, số liệu, chuyên đề, cân bằng đất, thôn, tải dữ liệu
ban-do.html            trang bản đồ
assets/config.js       cấu hình lớp, màu, chuyên đề, bản đồ nền
assets/app.js          logic bản đồ (MapLibre GL JS)
assets/home.js         logic trang chủ
assets/style.css       giao diện (có chế độ tối, giao diện điện thoại, in)
assets/vendor/         MapLibre GL JS 4.7.1 (đóng kèm, không phụ thuộc CDN)
data/                  GeoJSON + meta.json (sinh bởi script)
scripts/xuat_geojson.py, scripts/schema_qhc_xa.py
docs/                  tài liệu
```
