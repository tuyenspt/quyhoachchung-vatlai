# Cấu trúc dữ liệu GIS cho trang web

## Nguyên tắc

1. **Nguồn gốc duy nhất là CSDL `.gdb`** theo thiết kế CSDL QHC cấp xã (15 Feature Dataset ứng với các bản vẽ QH-01…QH-05, hệ VN-2000 KTT 105°, k = 0,9999). Trang web không sửa dữ liệu, chỉ đọc bản xuất.
2. **Bản xuất cho web** là GeoJSON WGS84 (EPSG:4326), mỗi lớp một file, tọa độ 6 chữ số thập phân (≈ 0,1 m), hình học đơn giản hóa 0,5 m. Giữ nguyên tên lớp và tên trường của `.gdb` để đối chiếu.
3. **Siêu dữ liệu** gom vào `data/meta.json`: thông tin đồ án, bảng cân bằng đất, miền giá trị (mã → nhãn), bí danh trường, số đối tượng, khung bao, dung lượng.
4. **Cấu hình hiển thị** (màu, nhóm lớp, chuyên đề) nằm ở `assets/config.js`, tách khỏi dữ liệu.

## Thư mục

```
data/
  meta.json                     siêu dữ liệu, miền giá trị, cân bằng đất
  NEN_RanhGioiXa.geojson        ranh giới xã (1)
  NEN_RanhGioiThon.geojson      ranh giới 16 thôn
  NEN_PhamViLapQuyHoach.geojson phạm vi lập quy hoạch
  NEN_DiaDanh.geojson           435 địa danh, xứ đồng
  QH21_ThuyVanVung / Tuyen      sông, hồ / kênh mương (QH-2.1)
  QH22_SuDungDat.geojson        3.044 khoanh đất hiện trạng (QH-2.2)
  QH22_KhuDanCu.geojson         539 khu dân cư hiện trạng
  QH23_CongTrinhHTXH.geojson    75 công trình hạ tầng xã hội (QH-2.3)
  QH24_*                        giao thông, điện, đê kè, nghĩa trang hiện trạng (QH-2.4)
  QH03_CongTrinhHTXH.geojson    công trình HTXH định hướng (QH-03)
  QH42_GiaoThongTuyen.geojson   1.522 tuyến giao thông quy hoạch (QH-4.2)
  QH46_NghiaTrang.geojson       nghĩa trang quy hoạch (QH-4.6)
  QH05_KhuDatQuyHoach.geojson   2.940 ô đất quy hoạch 2045 (QH-05)
  QH05_KhuPhatTrien.geojson     105 khu phát triển, dự trữ
```

Lớp rỗng trong `.gdb` (QH-01, QH-4.1, 4.3, 4.4, 4.5, 4.7 …) không được xuất; khi bổ sung dữ liệu, chạy lại script là lớp tự xuất hiện trong `meta.json`, chỉ cần thêm một dòng cấu hình trong `assets/config.js`.

## Trường chung của mọi lớp

| Trường | Ý nghĩa |
|---|---|
| `maDoiTuong` | Mã 18 ký tự: `X` + mã ĐVHC xã (đang tạm `00000`) + lĩnh vực + H/Q + mã lớp + STT. Dùng làm khóa đối tượng trên web (`promoteId`). |
| `maBanVe` | Ký hiệu bản vẽ (miền `DM_BanVe`) |
| `phanLoai` | H = hiện trạng, Q = quy hoạch |
| `maThon` | Mã thôn T01…T16, dùng cho bộ lọc theo thôn |
| `dienTich` / `chieuDai` | ha / m, tính từ hình học hệ VN-2000 |
| `nguon`, `ghiChu` | Lớp CAD gốc và ghi chú chất lượng |

Lớp quy hoạch có thêm `phanLoaiKeThua`, `giaiDoan`, `qhDau`, `qhCuoi`. Ô quy hoạch (`QH05_KhuDatQuyHoach`) có `maO`, `maLoaiDat`, `maLoaiDatHT`, `matDoXayDung`, `tangCaoMax`, `heSoSDD`, `danSoDuKien` (các chỉ tiêu hiện để trống, chờ bản vẽ).

## Miền giá trị dùng trên web

Được xuất từ `scripts/schema_qhc_xa.py` vào `meta.json > domains`: `DM_LoaiDat` (47 loại đất), `DM_NhomDat`, `DM_CapDuong`, `DM_LoaiCongTrinhHTXH`, `DM_PhanKhuChucNang`, `DM_LoaiThuyVan`, `DM_CapDienAp`, `DM_KeThua`, `DM_GiaiDoan`… Web dùng chúng cho chú giải, khung thông tin và tìm kiếm.

## Khi dữ liệu lớn hơn

GeoJSON hiện khoảng 12 MB (nén gzip trên GitHub Pages còn khoảng 2–3 MB) và chỉ tải khi bật lớp. Nếu thêm nhiều lớp hoặc cả bản đồ địa chính, nên chuyển sang **PMTiles** (vector tile một file, vẫn host tĩnh):

```bash
tippecanoe -o data/qhc_vatlai.pmtiles -zg --drop-densest-as-needed \
  -L QH22_SuDungDat:data/QH22_SuDungDat.geojson -L QH05_KhuDatQuyHoach:data/QH05_KhuDatQuyHoach.geojson ...
```

rồi khai báo nguồn `pmtiles://` bằng thư viện `pmtiles` cho MapLibre. Phương án có máy chủ (GeoServer/PostGIS, WMS/WFS) chỉ cần khi phải cập nhật trực tuyến hoặc phân quyền.

## Hạn chế của dữ liệu hiện tại

- Mã ĐVHC xã còn tạm `00000`; số liệu là **dự thảo**.
- Đất ở trên CAD là cả khu dân cư nên lớn hơn số của quyết định; phần trống trong ranh được gán đất giao thông.
- Cấp đường của lớp tim đường đang gán tạm "Đường trục xã".
- Màu loại đất trong `config.js` là màu tạm, cần chỉnh theo chú giải bản vẽ chính thức.
