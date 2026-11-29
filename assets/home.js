/* Trang chủ: số liệu nhanh, chuyên đề, bảng cân bằng đất, danh sách thôn, danh mục dữ liệu */
(async function () {
  const C = window.QHC;
  const so = (v, d = 2) => (v == null ? "–" : Number(v).toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const meta = await fetch(C.DATA + "meta.json").then((r) => r.json());
  const da = meta.doAn;
  document.getElementById("tenDoAn").textContent = da.tenDoAn;
  document.getElementById("moTa").textContent =
    `Phạm vi lập quy hoạch ${so(da.dienTichLapQH)} ha, dân số dự báo khoảng ${so(da.danSoDuBao, 0)} người, tỷ lệ ${da.tyLe}. ${da.ghiChu}. Tra cứu hiện trạng và định hướng trên bản đồ theo từng thôn.`;

  const L = meta.lop;
  const dem = (id) => (L[id] ? L[id].soDoiTuong : 0);
  const o = [
    [so(da.dienTichLapQH), "ha diện tích lập quy hoạch"],
    [so(da.danSoDuBao, 0), "người dân số dự báo 2045"],
    [dem("NEN_RanhGioiThon"), "thôn"],
    [dem("QH05_KhuDatQuyHoach").toLocaleString("vi-VN"), "ô đất quy hoạch"],
    [dem("QH23_CongTrinhHTXH"), "công trình hạ tầng xã hội"],
    [dem("QH05_KhuPhatTrien"), "khu phát triển, dự trữ"],
  ];
  document.getElementById("soLieu").innerHTML = o.map(([b, s]) => `<div class="o-so"><b>${b}</b><span>${s}</span></div>`).join("");

  document.getElementById("chuyenDe").innerHTML = C.CHUYEN_DE.map(
    (c) => `<a class="the-cd" href="ban-do.html?cd=${c.id}"><span class="bieu">${c.icon}</span><b>${c.ten}</b><span>${c.moTa}</span></a>`
  ).join("");

  // Bảng cân bằng đất
  const max = Math.max(...meta.canBangDat.map((r) => Math.max(r.ht2025 || 0, r.qh2045 || 0)));
  const tong = meta.tongDienTich;
  let h = `<tr><th>STT</th><th>Loại đất</th><th>Mã</th><th class="so">Hiện trạng 2025 (ha)</th><th class="so">%</th><th class="so">Quy hoạch 2045 (ha)</th><th class="so">%</th><th style="width:140px">So sánh</th></tr>`;
  for (const r of meta.canBangDat) {
    const cap1 = !r.stt.includes(".");
    h += `<tr class="${cap1 ? "cap1" : ""}"><td>${r.stt}</td><td>${r.ten}</td><td><small>${r.maLoaiDat}</small></td>
      <td class="so">${so(r.ht2025)}</td><td class="so">${r.ht2025 ? so((r.ht2025 / tong) * 100, 1) : "–"}</td>
      <td class="so">${so(r.qh2045)}</td><td class="so">${r.qh2045 ? so((r.qh2045 / tong) * 100, 1) : "–"}</td>
      <td><div class="thanh" style="width:${((r.ht2025 || 0) / max) * 100}%"></div><div class="thanh qh" style="width:${((r.qh2045 || 0) / max) * 100}%;margin-top:2px"></div></td></tr>`;
  }
  h += `<tr class="cap1"><td></td><td>Tổng diện tích tự nhiên</td><td></td><td class="so">${so(tong)}</td><td class="so">100</td><td class="so">${so(tong)}</td><td class="so">100</td><td><small>xanh: HT, cam: QH</small></td></tr>`;
  document.getElementById("bangCBD").innerHTML = h;

  // Thôn: lấy diện tích từ lớp ranh giới thôn
  const thon = await fetch(C.DATA + "NEN_RanhGioiThon.geojson").then((r) => r.json());
  const rows = thon.features.map((f) => f.properties).sort((a, b) => (a.maThon || "").localeCompare(b.maThon || ""));
  document.getElementById("bangThon").innerHTML =
    `<tr><th>Mã</th><th>Tên thôn</th><th class="so">Diện tích (ha)</th><th class="so">Dân số</th><th></th></tr>` +
    rows.map((p) => `<tr><td>${p.maThon || ""}</td><td>${p.tenThon || "(chưa có tên)"}</td><td class="so">${so(p.dienTich)}</td>
      <td class="so">${p.danSo ? so(p.danSo, 0) : "–"}</td><td><a href="ban-do.html?cd=quy-hoach-sdd&thon=${p.maThon}">Xem bản đồ</a></td></tr>`).join("");

  // Danh mục dữ liệu
  const ten = Object.fromEntries(C.LOP.map((l) => [l.id, l]));
  document.getElementById("bangLop").innerHTML =
    `<tr><th>Lớp</th><th>Bản vẽ</th><th>Hình học</th><th class="so">Số đối tượng</th><th class="so">Dung lượng</th><th>Tải</th></tr>` +
    Object.entries(L).map(([id, v]) => `<tr><td>${ten[id] ? ten[id].ten : id}<br><small>${id}</small></td><td>${ten[id] && ten[id].ban_ve || "NEN"}</td>
      <td>${v.hinhHoc}</td><td class="so">${v.soDoiTuong.toLocaleString("vi-VN")}</td><td class="so">${so(v.kichThuocKB / 1024, 2)} MB</td>
      <td><a href="${C.DATA}${id}.geojson" download>GeoJSON</a></td></tr>`).join("");

  // Bản đồ nhỏ: ranh xã + thôn
  const map = new maplibregl.Map({
    container: "banDoNho",
    style: { version: 8, sources: { osm: { type: "raster", tiles: C.NEN[0].tiles, tileSize: 256, attribution: C.NEN[0].attribution } },
      layers: [{ id: "osm", type: "raster", source: "osm" }] },
    bounds: L.NEN_RanhGioiXa.bbox, fitBoundsOptions: { padding: 16 }, attributionControl: { compact: true },
  });
  map.on("load", () => {
    map.addSource("thon", { type: "geojson", data: thon });
    map.addLayer({ id: "thon-f", type: "fill", source: "thon", paint: { "fill-color": "#0b6e4f", "fill-opacity": 0.12 } });
    map.addLayer({ id: "thon-l", type: "line", source: "thon", paint: { "line-color": "#0b6e4f", "line-width": 1 } });
    map.on("click", "thon-f", (e) => { location.href = `ban-do.html?cd=quy-hoach-sdd&thon=${e.features[0].properties.maThon}`; });
    map.on("mouseenter", "thon-f", () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", "thon-f", () => (map.getCanvas().style.cursor = ""));
  });
})();
