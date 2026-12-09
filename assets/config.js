/* Cấu hình trang Bản đồ số QHC xã Vật Lại.
 * Sửa file này để thêm lớp, đổi màu, đổi chuyên đề mà không phải sửa app.js.
 * Mỗi lớp trỏ tới một file data/<file>.geojson do scripts/xuat_geojson.py sinh ra.
 */
window.QHC = (function () {
  // Bảng màu loại đất (tạm theo thói quen thể hiện bản đồ QH; chỉnh theo chú giải bản vẽ chính thức)
  const MAU_LOAI_DAT = {
    LUA: "#f6f0a6", HNK: "#fff7c9", LCN: "#e8d27a", RSX: "#9fd38c", RPH: "#6fbf73", RDD: "#3f9b4f",
    NTS: "#9bd7f0", NKH: "#d9e9a8", CNT: "#c9d98a",
    ONT: "#f7b2a8", TSC: "#e8463c", DYT: "#e8463c", DGD: "#f08a5d", DVH: "#d9534f", DCH: "#e06a4c", DBV: "#e06a4c",
    DTT: "#5cb85c", DKV: "#7fcf6f", DDD: "#b5651d", TON: "#a0522d", TIN: "#a0522d",
    SKK: "#b48ad6", SKN: "#b48ad6", SKC: "#c7a3e0", SKS: "#9e7fbf",
    DKH: "#f0a35d", DXH: "#f0a35d", DNG: "#f0a35d", TMD: "#ff8fb1", DSK: "#f4a582",
    DGT: "#e0e0e0", DRA: "#8d8d8d", NTD: "#7a8b6f", DNL: "#ffcc33", DCT: "#77aadd", DPC: "#99aabb",
    DMT: "#8fbc8f", DKT: "#99aabb", SCT: "#b0b0b0", DTL: "#6fa8dc", PNK: "#cccccc",
    CQP: "#6b8e23", CAN: "#556b2f", MNC: "#7cc4e8", SON: "#68b5e0", CSD: "#ffffff",
  };
  const MAU_KHU = {
    DTR: "#ffd966", DCM: "#f4a6a6", NDST: "#93c47d", CCN: "#b48ad6", VLXD: "#a5a5a5",
    TTX: "#e06666", DCNT: "#f7b2a8", TMDV: "#ff8fb1", NNCNC: "#b6d7a8", SXNN: "#d9ead3",
    DLST: "#6aa84f", BT: "#b5651d", CX: "#7fcf6f", ANQP: "#6b8e23", GMTT: "#999999", CVNT: "#7a8b6f", CVDS: "#c27ba0",
  };
  const MAU_DUONG = { QL: "#d7301f", DT: "#fc8d59", DLX: "#fdae61", DX: "#f6c344", DTH: "#9e9e9e", DND: "#8bc34a",
    DCD: "#795548", DBT: "#bdbdbd", DS: "#333333", DTND: "#2196f3" };
  const RONG_DUONG = { QL: 4, DT: 3.2, DLX: 2.6, DX: 2, DTH: 1.2, DND: 1, DCD: 1.2, DBT: 1, DS: 2, DTND: 2 };
  const MAU_HTXH = { TS: "#c62828", GD_MN: "#fb8c00", GD_TH: "#f57c00", GD_THCS: "#ef6c00", GD_THPT: "#e65100",
    GD_K: "#ffb74d", YT: "#d81b60", VH: "#8e24aa", TDTT: "#43a047", CHO: "#6d4c41", TMDV: "#ec407a",
    TON: "#5d4037", TIN: "#795548", DT: "#4e342e", XH: "#00897b" };

  // Nhóm lớp hiển thị trong cây lớp (theo bản đồ của hồ sơ QHC)
  const NHOM = [
    { id: "nen", ten: "Dữ liệu nền" },
    { id: "ht", ten: "Hiện trạng (năm 2025)" },
    { id: "qh", ten: "Quy hoạch (đến năm 2045)" },
  ];

  /* kieu: fill | line | circle | icon | label
   * icon: ký hiệu vẽ sẵn trong assets/kyhieu.js; kyHieu = trường mã loại công trình, keThua = trường phanLoaiKeThua
   *       (bỏ trống thì coi là hiện trạng, tô đỏ)
   * theo: tên trường để tô màu theo giá trị (bảng màu ở mau), domain: miền giá trị để ra nhãn chú giải
   * nhan: trường hiển thị chữ trên bản đồ */
  const LOP = [
    { id: "NEN_RanhGioiXa", nhom: "nen", ten: "Ranh giới xã", kieu: "line", mauCo: "#c2185b", rong: 3, dash: [3, 1.5], hien: true },
    { id: "NEN_RanhGioiThon", nhom: "nen", ten: "Ranh giới thôn", kieu: "line", mauCo: "#6a1b9a", rong: 1.4, dash: [2, 2], nhan: "tenThon", hien: true },
    { id: "NEN_DiaDanh", nhom: "nen", ten: "Địa danh", kieu: "label", nhan: "ten", theo: "loaiDiaDanh", minzoom: 13 },

    { id: "QH22_SuDungDat", nhom: "ht", ten: "Sử dụng đất hiện trạng", ban_ve: "QH-2.2", kieu: "fill", theo: "maLoaiDat", domain: "DM_LoaiDat", mau: MAU_LOAI_DAT },
    { id: "QH22_KhuDanCu", nhom: "ht", ten: "Khu dân cư hiện trạng", ban_ve: "QH-2.2", kieu: "fill", mauCo: "#f7b2a8", vien: "#c0504d" },
    { id: "QH21_ThuyVanVung", nhom: "ht", ten: "Sông, hồ, ao", ban_ve: "QH-2.1", kieu: "fill", mauCo: "#68b5e0", vien: "#3d85c6" },
    { id: "QH21_ThuyVanTuyen", nhom: "ht", ten: "Kênh, mương", ban_ve: "QH-2.1", kieu: "line", mauCo: "#3d85c6", rong: 1 },
    { id: "QH24_GiaoThongTuyen", nhom: "ht", ten: "Giao thông hiện trạng", ban_ve: "QH-2.4", kieu: "line", theo: "capDuong", domain: "DM_CapDuong", mau: MAU_DUONG, rongTheo: RONG_DUONG },
    { id: "QH24_DienTuyen", nhom: "ht", ten: "Đường dây điện", ban_ve: "QH-2.4", kieu: "line", mauCo: "#e53935", rong: 1.5, dash: [4, 2] },
    { id: "QH24_DienCongTrinh", nhom: "ht", ten: "Trạm biến áp", ban_ve: "QH-2.4", kieu: "icon", kyHieu: "loaiCongTrinh", domain: "DM_LoaiCTDien", nhan: "ten" },
    { id: "QH24_DeKe", nhom: "ht", ten: "Đê, kè", ban_ve: "QH-2.4", kieu: "line", mauCo: "#5d4037", rong: 3 },
    { id: "QH24_CTRNghiaTrang", nhom: "ht", ten: "Nghĩa trang hiện trạng", ban_ve: "QH-2.4", kieu: "fill", mauCo: "#7a8b6f", vien: "#4e5b45" },
    { id: "QH23_CongTrinhHTXH", nhom: "ht", ten: "Công trình hạ tầng xã hội", ban_ve: "QH-2.3", kieu: "icon", kyHieu: "loaiCongTrinh", domain: "DM_LoaiCongTrinhHTXH", nhan: "ten" },

    { id: "QH05_KhuDatQuyHoach", nhom: "qh", ten: "Sử dụng đất quy hoạch 2045", ban_ve: "QH-05", kieu: "fill", theo: "maLoaiDat", domain: "DM_LoaiDat", mau: MAU_LOAI_DAT },
    { id: "QH05_KhuPhatTrien", nhom: "qh", ten: "Khu phát triển, dự trữ", ban_ve: "QH-05", kieu: "fill", theo: "loaiKhu", domain: "DM_PhanKhuChucNang", mau: MAU_KHU, trongSuot: 0.45, vien: "#7f6000" },
    { id: "QH42_GiaoThongTuyen", nhom: "qh", ten: "Giao thông quy hoạch", ban_ve: "QH-4.2", kieu: "line", theo: "capDuong", domain: "DM_CapDuong", mau: MAU_DUONG, rongTheo: RONG_DUONG },
    { id: "QH46_NghiaTrang", nhom: "qh", ten: "Nghĩa trang quy hoạch", ban_ve: "QH-4.6", kieu: "fill", mauCo: "#7a8b6f", vien: "#2e3b25" },
    { id: "QH03_CongTrinhHTXH", nhom: "qh", ten: "Công trình HTXH quy hoạch", ban_ve: "QH-03", kieu: "icon", kyHieu: "loaiCongTrinh", domain: "DM_LoaiCongTrinhHTXH", keThua: "phanLoaiKeThua", nhan: "ten" },
  ];

  // Chuyên đề: bộ lớp bật sẵn, mở bằng ban-do.html?cd=<id>
  const CHUYEN_DE = [
    { id: "hien-trang-sdd", ten: "Hiện trạng sử dụng đất", moTa: "Khoanh đất hiện trạng năm 2025 theo loại đất", icon: "🗺️",
      lop: ["NEN_RanhGioiXa", "NEN_RanhGioiThon", "QH22_SuDungDat"] },
    { id: "quy-hoach-sdd", ten: "Quy hoạch sử dụng đất 2045", moTa: "Các ô quy hoạch theo loại đất đến năm 2045", icon: "📐",
      lop: ["NEN_RanhGioiXa", "NEN_RanhGioiThon", "QH05_KhuDatQuyHoach"] },
    { id: "so-sanh", ten: "So sánh hiện trạng và quy hoạch", moTa: "Kéo thanh trượt để so hai bản đồ", icon: "↔️",
      lop: ["NEN_RanhGioiXa", "QH22_SuDungDat"], soSanh: true },
    { id: "khu-phat-trien", ten: "Khu phát triển, dự trữ", moTa: "Khu dân cư mới, cụm công nghiệp, nghỉ dưỡng sinh thái, dự trữ", icon: "🏗️",
      lop: ["NEN_RanhGioiXa", "NEN_RanhGioiThon", "QH05_KhuPhatTrien"] },
    { id: "giao-thong", ten: "Giao thông", moTa: "Mạng đường hiện trạng và định hướng", icon: "🛣️",
      lop: ["NEN_RanhGioiXa", "QH24_GiaoThongTuyen", "QH42_GiaoThongTuyen"] },
    { id: "ha-tang-xa-hoi", ten: "Hạ tầng xã hội", moTa: "Trường học, nhà văn hóa, y tế, chợ, đình chùa", icon: "🏫",
      lop: ["NEN_RanhGioiXa", "NEN_RanhGioiThon", "QH23_CongTrinhHTXH", "QH03_CongTrinhHTXH"], danhSach: "QH23_CongTrinhHTXH" },
    { id: "ha-tang-ky-thuat", ten: "Hạ tầng kỹ thuật", moTa: "Điện, đê kè, thủy lợi, nghĩa trang", icon: "⚡",
      lop: ["NEN_RanhGioiXa", "QH24_DienTuyen", "QH24_DienCongTrinh", "QH24_DeKe", "QH21_ThuyVanTuyen", "QH24_CTRNghiaTrang", "QH46_NghiaTrang"] },
    { id: "thuy-van", ten: "Sông, hồ, kênh mương", moTa: "Mặt nước và tuyến thủy văn", icon: "💧",
      lop: ["NEN_RanhGioiXa", "QH21_ThuyVanVung", "QH21_ThuyVanTuyen"] },
    { id: "thon", ten: "Thôn và địa danh", moTa: "Ranh giới 16 thôn và tên xứ đồng", icon: "🏘️",
      lop: ["NEN_RanhGioiXa", "NEN_RanhGioiThon", "NEN_DiaDanh"] },
  ];

  // Bản đồ nền
  // Google: dùng ô bản đồ trực tiếp như trang Kiểm tra CSDL; điều khoản Google Maps Platform không cho phép
  // cách này trên trang công khai, muốn dùng chính thức cần khoá API (Map Tiles API). Xoá 3 dòng google* để tắt.
  const G = (lyrs) => ["0", "1", "2", "3"].map((s) => `https://mt${s}.google.com/vt/lyrs=${lyrs}&hl=vi&x={x}&y={y}&z={z}`);
  const NEN = [
    { id: "osm", ten: "OpenStreetMap", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], max: 19,
      attribution: "© OpenStreetMap contributors" },
    { id: "gmap", ten: "Google Maps", tiles: G("m"), max: 20, attribution: "© Google" },
    { id: "ghyb", ten: "Google vệ tinh + nhãn", tiles: G("y"), max: 20, attribution: "© Google" },
    { id: "gsat", ten: "Google vệ tinh", tiles: G("s"), max: 20, attribution: "© Google" },
    { id: "vetinh", ten: "Ảnh vệ tinh Esri", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], max: 19,
      attribution: "Ảnh © Esri, Maxar, Earthstar Geographics" },
    { id: "aiseess-dialy", ten: "Nền địa lý (3d.aiseess.com)", tiles: ["https://3d.aiseess.com/3dmap/assets/sample-data/vietnam-terrain/{z}/{x}/{y}.png"], max: 12,
      attribution: "Nền địa lý: 3d.aiseess.com" },
    { id: "trong", ten: "Không nền", tiles: null },
  ];

  // Lớp ảnh tham khảo trực tuyến (tham chiếu thẳng tới máy chủ nguồn, không lưu trong repo).
  // Hiện trong cây lớp, nhóm "Lớp tham khảo trực tuyến". bounds: vùng phủ [tây, nam, đông, bắc].
  const THAM_KHAO = [
    { id: "tk-qhhn2030", ten: "Quy hoạch chung Hà Nội 2030 (ảnh)", nguon: "3d.aiseess.com",
      tiles: ["https://3d.aiseess.com/3dmap/assets/sample-data/quy-hoach-hn/{z}/{x}/{y}.png"], max: 18,
      bounds: [105.2753, 20.5376, 106.0469, 21.4019], mo: 0.7, attribution: "QHC Hà Nội 2030: 3d.aiseess.com" },
  ];

  // Địa hình 3D (nút "⛰ 3D"): mô hình số độ cao dạng ô ảnh Terrarium, dữ liệu mở trên AWS (Mapzen Terrain Tiles).
  // Trang 3d.aiseess.com dùng Cesium World Terrain qua khoá Cesium ion của họ nên không dùng lại được.
  const DIA_HINH = {
    tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"], encoding: "terrarium", max: 15,
    phongDai: 1.5, // hệ số phóng đại độ cao
    attribution: "Địa hình: Mapzen Terrain Tiles (AWS Open Data; SRTM, NASA)",
  };

  // Trường ẩn trong khung thông tin
  const AN_TRUONG = ["maBanVe", "phanLoai", "qhDau", "qhCuoi", "nguon"];

  // Nhãn chủ quyền hiện khi thu nhỏ bản đồ (kế thừa trang Kiểm tra CSDL)
  const CHU_QUYEN = [
    { ten: "QUẦN ĐẢO HOÀNG SA\n(VIỆT NAM)", toaDo: [112.0, 16.45] },
    { ten: "QUẦN ĐẢO TRƯỜNG SA\n(VIỆT NAM)", toaDo: [114.2, 10.2] },
  ];

  return { MAU_LOAI_DAT, LOP, NHOM, CHUYEN_DE, NEN, THAM_KHAO, DIA_HINH, AN_TRUONG, CHU_QUYEN, DATA: "data/" };
})();
