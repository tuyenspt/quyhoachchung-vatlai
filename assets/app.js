/* Bản đồ số QHC xã Vật Lại – MapLibre GL JS, không cần máy chủ GIS.
 * Chức năng: chuyên đề, cây lớp (bật/tắt, độ trong suốt), bản đồ nền, chú giải tự sinh,
 * khung thông tin đối tượng, tra cứu loại đất HT/QH tại điểm, tìm kiếm, lọc theo thôn,
 * danh sách công trình, đo dài/diện tích, so sánh HT–QH bằng thanh trượt, chia sẻ liên kết, in.
 */
(async function () {
  const C = window.QHC;
  const $ = (id) => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  const meta = await fetch(C.DATA + "meta.json").then((r) => r.json());
  const LOP = Object.fromEntries(C.LOP.filter((l) => meta.lop[l.id]).map((l) => [l.id, l]));
  const THU_TU = C.LOP.map((l) => l.id).filter((id) => LOP[id]);
  const cache = {};
  const trangThai = { hien: new Set(), mo: {}, thon: qs.get("thon") || "", cheDo: null, cd: qs.get("cd") || "", nhan: qs.get("nhan") !== "0" };
  const KH = window.KYHIEU;

  // ---------- tiện ích ----------
  const so = (v, d = 2) => Number(v).toLocaleString("vi-VN", { maximumFractionDigits: d });
  const nhanMien = (dom, v) => (dom && meta.domains[dom] && meta.domains[dom].values[String(v)]) || v;
  const boDau = (s) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  const taiDuLieu = (id) => (cache[id] ||= fetch(C.DATA + id + ".geojson").then((r) => r.json()));
  function duyetToaDo(g, fn) {
    const t = g.type, c = g.coordinates;
    if (t === "Point") fn(c);
    else if (t === "LineString" || t === "MultiPoint") c.forEach(fn);
    else if (t === "Polygon" || t === "MultiLineString") c.forEach((r) => r.forEach(fn));
    else if (t === "MultiPolygon") c.forEach((p) => p.forEach((r) => r.forEach(fn)));
  }
  function khungBao(g) {
    const b = [180, 90, -180, -90];
    duyetToaDo(g, ([x, y]) => { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); });
    return b;
  }
  function trongVong(pt, ring) {
    let ok = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) ok = !ok;
    }
    return ok;
  }
  function trongDaGiac(pt, g) {
    const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
    return polys.some((p) => trongVong(pt, p[0]) && !p.slice(1).some((h) => trongVong(pt, h)));
  }
  const R = 6378137, rad = (d) => (d * Math.PI) / 180;
  function khoangCach(a, b) {
    const dLat = rad(b[1] - a[1]), dLon = rad(b[0] - a[0]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function dienTich(ring) {
    let s = 0;
    for (let i = 0; i < ring.length; i++) {
      const p1 = ring[i], p2 = ring[(i + 1) % ring.length];
      s += rad(p2[0] - p1[0]) * (2 + Math.sin(rad(p1[1])) + Math.sin(rad(p2[1])));
    }
    return Math.abs((s * R * R) / 2);
  }
  const bieuThucMau = (l) => {
    if (!l.theo) return l.mauCo || "#888";
    const e = ["match", ["get", l.theo]];
    for (const [k, v] of Object.entries(l.mau || {})) e.push(k, v);
    e.push(l.mauCo || "#bbbbbb");
    return e;
  };

  // ---------- bản đồ ----------
  const nenSources = {}, nenLayers = [];
  for (const n of C.NEN) {
    if (!n.tiles) continue;
    nenSources["nen-" + n.id] = { type: "raster", tiles: n.tiles, tileSize: 256, maxzoom: n.max, attribution: n.attribution };
    nenLayers.push({ id: "nen-" + n.id, type: "raster", source: "nen-" + n.id, layout: { visibility: "none" } });
  }
  // lớp ảnh tham khảo trực tuyến + địa hình (nguồn DEM riêng cho địa hình 3D và cho lớp bóng đổ)
  for (const t of C.THAM_KHAO || []) {
    nenSources[t.id] = { type: "raster", tiles: t.tiles, tileSize: 256, maxzoom: t.max, bounds: t.bounds, attribution: t.attribution };
    nenLayers.push({ id: t.id, type: "raster", source: t.id, layout: { visibility: "none" }, paint: { "raster-opacity": t.mo ?? 1 } });
  }
  const DH = C.DIA_HINH;
  if (DH) {
    const dem = { type: "raster-dem", tiles: DH.tiles, encoding: DH.encoding, tileSize: 256, maxzoom: DH.max };
    nenSources.dem = { ...dem, attribution: DH.attribution };
    nenSources["dem-bong"] = dem;
    nenLayers.push({ id: "bong-dia-hinh", type: "hillshade", source: "dem-bong", layout: { visibility: "none" },
      paint: { "hillshade-exaggeration": 0.35, "hillshade-shadow-color": "#3d3d3d" } });
  }
  const kieuNen = () => ({
    version: 8,
    glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
    sources: { ...nenSources },
    layers: [{ id: "nen-mau", type: "background", paint: { "background-color": "#f2efe9" } }, ...nenLayers.map((x) => ({ ...x, layout: { ...x.layout }, ...(x.paint ? { paint: { ...x.paint } } : {}) })),
      { id: "moc-nhan", type: "background", paint: { "background-opacity": 0 } }],
  });
  const bbox = meta.lop.NEN_RanhGioiXa.bbox;
  const map = new maplibregl.Map({ container: "map", style: kieuNen(), bounds: bbox, fitBoundsOptions: { padding: 40 }, hash: "map", maxZoom: 20, maxPitch: 80, attributionControl: { compact: true } });
  map.addControl(new maplibregl.NavigationControl(), "top-right");
  map.addControl(new maplibregl.FullscreenControl({ container: $("khung") }), "top-right");
  map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true } }), "top-right");
  map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");
  await new Promise((r) => map.on("load", r));

  // ký hiệu điểm + nhãn chủ quyền, gọi cho cả bản đồ chính và bản đồ so sánh
  function caiDat(m) {
    for (const l of C.LOP) if (l.kieu === "icon") KH.dangKy(m, Object.keys(meta.domains[l.domain]?.values || {}));
    m.addSource("chu-quyen", { type: "geojson", data: { type: "FeatureCollection", features: C.CHU_QUYEN.map((x) => ({ type: "Feature", geometry: { type: "Point", coordinates: x.toaDo }, properties: { ten: x.ten } })) } });
    m.addLayer({ id: "chu-quyen", type: "symbol", source: "chu-quyen", maxzoom: 9, layout: { "text-field": ["get", "ten"], "text-font": ["Open Sans Semibold"],
      "text-size": 12, "text-allow-overlap": true, "text-letter-spacing": 0.05 }, paint: { "text-color": "#0d47a1", "text-halo-color": "#e3f2fd", "text-halo-width": 2 } });
  }
  caiDat(map);

  function datNen(m, id) {
    for (const n of C.NEN) if (n.tiles) m.setLayoutProperty("nen-" + n.id, "visibility", n.id === id ? "visible" : "none");
  }
  $("chonNen").innerHTML = C.NEN.map((n) => `<option value="${n.id}">${n.ten}</option>`).join("");
  $("chonNen").value = qs.get("nen") || "osm";
  datNen(map, $("chonNen").value);
  $("chonNen").onchange = () => { datNen(map, $("chonNen").value); if (mapB) datNen(mapB, $("chonNen").value); };

  // các phần (layer MapLibre) của một lớp
  function cacPhan(l) {
    const p = [];
    if (l.kieu === "fill") p.push(l.id + "-f", l.id + "-v");
    if (l.kieu === "line") p.push(l.id + "-l");
    if (l.kieu === "circle") p.push(l.id + "-c");
    if (l.kieu === "icon") p.push(l.id + "-i");
    if (l.nhan) p.push(l.id + "-n");
    return p;
  }
  function locThon(l) {
    return trangThai.thon && l.id !== "NEN_RanhGioiXa" ? ["==", ["get", "maThon"], trangThai.thon] : null;
  }
  async function themLop(m, id) {
    const l = LOP[id];
    if (m.getSource(id)) return;
    const data = await taiDuLieu(id);
    if (m.getSource(id)) return;
    m.addSource(id, { type: "geojson", data, promoteId: "maDoiTuong" });
    const truoc = "moc-nhan";
    const op = (trangThai.mo[id] ?? 1);
    if (l.kieu === "fill") {
      m.addLayer({ id: id + "-f", type: "fill", source: id, paint: { "fill-color": bieuThucMau(l), "fill-opacity": (l.trongSuot ?? 0.85) * op } }, truoc);
      m.addLayer({ id: id + "-v", type: "line", source: id, minzoom: l.vien ? 0 : 14, paint: { "line-color": l.vien || "rgba(80,80,80,.5)", "line-width": l.vien ? 1 : 0.4, "line-opacity": op } }, truoc);
    } else if (l.kieu === "line") {
      const w = l.rongTheo ? ["match", ["get", l.theo], ...Object.entries(l.rongTheo).flat(), 1] : l.rong || 1;
      const paint = { "line-color": bieuThucMau(l), "line-width": ["interpolate", ["linear"], ["zoom"], 11, ["*", 0.6, w], 16, ["*", 2.2, w]], "line-opacity": op };
      if (l.dash) paint["line-dasharray"] = l.dash;
      m.addLayer({ id: id + "-l", type: "line", source: id, layout: { "line-cap": "round", "line-join": "round" }, paint }, truoc);
    } else if (l.kieu === "circle") {
      m.addLayer({ id: id + "-c", type: "circle", source: id, paint: { "circle-color": bieuThucMau(l), "circle-radius": l.r || 5, "circle-stroke-color": "#fff", "circle-stroke-width": 1.5, "circle-opacity": op } }, truoc);
    } else if (l.kieu === "icon") {
      const tt = l.keThua ? ["to-string", ["coalesce", ["get", l.keThua], "ht"]] : "ht";
      const loai = ["match", ["get", l.kyHieu], Object.keys(meta.domains[l.domain]?.values || {}), ["get", l.kyHieu], "khac"];
      m.addLayer({ id: id + "-i", type: "symbol", source: id, layout: { "icon-image": ["concat", "kh-", loai, "-", tt],
        "icon-size": ["interpolate", ["linear"], ["zoom"], 11, 0.55, 15, 0.85, 18, 1.1], "icon-allow-overlap": true, "icon-ignore-placement": true },
        paint: { "icon-opacity": op } });
    }
    if (l.nhan) {
      const bk = l.kieu === "icon";
      m.addLayer({ id: id + "-n", type: "symbol", source: id, minzoom: l.minzoom || (l.kieu === "circle" || bk ? 14 : 11),
        layout: { "text-field": ["get", l.nhan], "text-font": ["Open Sans Semibold"], "text-size": l.kieu === "label" ? 11 : 12,
          visibility: trangThai.nhan ? "visible" : "none",
          "symbol-placement": "point", "text-offset": l.kieu === "circle" ? [0, 1.1] : bk ? [1.4, 0] : [0, 0],
          "text-anchor": l.kieu === "circle" ? "top" : bk ? "left" : "center", "text-justify": bk ? "left" : "center",
          "text-max-width": 8, "text-allow-overlap": false },
        paint: { "text-color": l.id === "NEN_RanhGioiThon" ? "#4a148c" : "#333", "text-halo-color": "#fff", "text-halo-width": 1.4, "text-opacity": op } });
    }
    apDungLoc(m, id);
  }
  function apDungLoc(m, id) {
    const f = locThon(LOP[id]);
    for (const p of cacPhan(LOP[id])) if (m.getLayer(p)) m.setFilter(p, f);
  }
  async function datHien(id, on) {
    on ? trangThai.hien.add(id) : trangThai.hien.delete(id);
    if (on) await themLop(map, id);
    for (const p of cacPhan(LOP[id])) if (map.getLayer(p)) map.setLayoutProperty(p, "visibility", on && (trangThai.nhan || !p.endsWith("-n") || LOP[id].kieu === "label") ? "visible" : "none");
    const cb = document.querySelector(`input[data-lop="${id}"]`);
    if (cb) cb.checked = on;
    veChuGiai();
  }
  function datTrongSuot(id, v) {
    trangThai.mo[id] = v;
    const l = LOP[id];
    for (const p of cacPhan(l)) {
      if (!map.getLayer(p)) continue;
      const t = map.getLayer(p).type;
      const prop = { fill: "fill-opacity", line: "line-opacity", circle: "circle-opacity", symbol: p.endsWith("-i") ? "icon-opacity" : "text-opacity" }[t];
      map.setPaintProperty(p, prop, t === "fill" ? (l.trongSuot ?? 0.85) * v : v);
    }
  }

  // ---------- cây lớp ----------
  // ô mẫu của lớp: ký hiệu điểm, nét tuyến hoặc màu vùng
  function oMau(l) {
    if (l.kieu === "icon") return `<img class="sw" alt="" src="${KH.anh(Object.keys(meta.domains[l.domain]?.values || {})[0] || "khac", l.keThua ? "3" : "ht")}">`;
    const mau = l.mauCo || Object.values(l.mau || {})[0] || "#888";
    if (l.kieu === "line") return `<i class="sw tuyen" style="border-top:3px ${l.dash ? "dashed" : "solid"} ${mau}"></i>`;
    if (l.kieu === "circle") return `<i class="sw diem" style="background:${mau}"></i>`;
    if (l.kieu === "label") return `<i class="sw chu">Aa</i>`;
    return `<i class="sw" style="background:${l.theo ? `linear-gradient(135deg,${Object.values(l.mau).slice(0, 4).join(",")})` : mau};border-color:${l.vien || "rgba(0,0,0,.3)"}"></i>`;
  }
  const DV = (h) => (/Point/.test(h) ? "điểm" : /Line/.test(h) ? "đường" : "vùng");
  $("cayLop").innerHTML = C.NHOM.map((n) => {
    const ds = THU_TU.filter((id) => LOP[id].nhom === n.id);
    return `<div class="nhom-lop"><h4>${n.ten} <small>(${ds.length})</small></h4>` + ds.map((id) => {
      const l = LOP[id], m = meta.lop[id];
      return `<div class="dong-lop" data-ten="${boDau(l.ten + " " + id + " " + (l.ban_ve || ""))}"><input type="checkbox" id="cb-${id}" data-lop="${id}">${oMau(l)}
        <label for="cb-${id}" title="${id}">${l.ten} <small>${l.ban_ve || ""}</small><br><span class="tai">${m.soDoiTuong.toLocaleString("vi-VN")} ${DV(m.hinhHoc)} · ${m.kichThuocKB < 100 ? so(m.kichThuocKB, 0) + " KB" : so(m.kichThuocKB / 1024, 1) + " MB"}</span></label>
        <input type="range" min="0" max="1" step="0.1" value="1" data-mo="${id}" title="Độ trong suốt">
        <button class="phong" data-phong="${id}" title="Phóng tới lớp">⤢</button></div>`;
    }).join("") + "</div>";
  }).join("");
  // nhóm lớp tham khảo trực tuyến (ảnh raster từ máy chủ ngoài)
  if ((C.THAM_KHAO || []).length) $("cayLop").insertAdjacentHTML("beforeend", `<div class="nhom-lop"><h4>Lớp tham khảo trực tuyến <small>(${C.THAM_KHAO.length})</small></h4>` +
    C.THAM_KHAO.map((t) => `<div class="dong-lop" data-ten="${boDau(t.ten + " " + t.nguon)}"><input type="checkbox" id="cb-${t.id}" data-tk="${t.id}"><i class="sw" style="background:linear-gradient(135deg,#f7b2a8,#fff7c9,#9fd38c,#9bd7f0)"></i>
      <label for="cb-${t.id}">${t.ten}<br><span class="tai">Nguồn: ${t.nguon}</span></label>
      <input type="range" min="0" max="1" step="0.1" value="${t.mo ?? 1}" data-motk="${t.id}" title="Độ trong suốt">
      <button class="phong" data-phongtk="${t.id}" title="Phóng tới xã">⤢</button></div>`).join("") + "</div>");
  function datThamKhao(id, on) {
    for (const m of [map, mapB].filter(Boolean)) if (m.getLayer(id)) m.setLayoutProperty(id, "visibility", on ? "visible" : "none");
    $("cb-" + id).checked = on;
    const u = new URL(location), ds = new Set((u.searchParams.get("tk") || "").split(",").filter(Boolean));
    on ? ds.add(id) : ds.delete(id);
    ds.size ? u.searchParams.set("tk", [...ds].join(",")) : u.searchParams.delete("tk"); history.replaceState(null, "", u);
  }
  $("cayLop").addEventListener("change", (e) => { if (e.target.dataset.lop) datHien(e.target.dataset.lop, e.target.checked); if (e.target.dataset.tk) datThamKhao(e.target.dataset.tk, e.target.checked); });
  $("cayLop").addEventListener("input", (e) => { const id = e.target.dataset.motk; if (id) for (const m of [map, mapB].filter(Boolean)) if (m.getLayer(id)) m.setPaintProperty(id, "raster-opacity", +e.target.value); });
  $("cayLop").addEventListener("click", (e) => { if (e.target.dataset.phongtk) { if (!$("cb-" + e.target.dataset.phongtk).checked) datThamKhao(e.target.dataset.phongtk, true); map.fitBounds(bbox, { padding: 40 }); } });
  $("cayLop").addEventListener("click", async (e) => {
    const id = e.target.dataset.phong; if (!id) return;
    if (!trangThai.hien.has(id)) await datHien(id, true);
    map.fitBounds(meta.lop[id].bbox, { padding: 40, maxZoom: 17 });
  });
  $("locLop").addEventListener("input", () => {
    const q = boDau($("locLop").value.trim());
    document.querySelectorAll("#cayLop .dong-lop").forEach((d) => (d.style.display = !q || d.dataset.ten.includes(q) ? "" : "none"));
    document.querySelectorAll("#cayLop .nhom-lop").forEach((g) => (g.style.display = [...g.querySelectorAll(".dong-lop")].some((d) => d.style.display !== "none") ? "" : "none"));
  });
  $("cayLop").addEventListener("input", (e) => { if (e.target.dataset.mo) datTrongSuot(e.target.dataset.mo, +e.target.value); });

  // ---------- chú giải ----------
  async function veChuGiai() {
    let h = "";
    for (const id of THU_TU) {
      if (!trangThai.hien.has(id)) continue;
      const l = LOP[id];
      const kieuO = l.kieu === "line" ? "tuyen" : l.kieu === "circle" ? "diem" : "";
      h += `<h5>${l.ten}</h5>`;
      if (l.kieu === "label") { h += `<div class="cg"><span>Chữ trên bản đồ</span></div>`; continue; }
      if (l.kieu === "icon") {
        const data = await taiDuLieu(id), dem = {};
        for (const f of data.features) { const v = f.properties[l.kyHieu]; dem[v] = (dem[v] || 0) + 1; }
        const tt = l.keThua ? "3" : "ht";
        Object.entries(dem).sort((a, b) => b[1] - a[1]).forEach(([v, n]) => {
          h += `<div class="cg"><img class="kh" alt="" src="${KH.anh(v, tt)}">${nhanMien(l.domain, v)} <small>${n}</small></div>`;
        });
        if (l.keThua) h += `<div class="cg cg-kt">${["1", "2", "3"].map((k) => `<span><img class="kh nho" alt="" src="${KH.anh("khac", k)}">${KH.TRANG_THAI[k].ten}</span>`).join("")}</div>`;
        continue;
      }
      if (!l.theo) { h += `<div class="cg"><i class="${kieuO}" style="background:${l.mauCo}"></i>${l.ten}</div>`; continue; }
      const data = await taiDuLieu(id);
      const dem = {};
      for (const f of data.features) { const v = f.properties[l.theo]; dem[v] = (dem[v] || 0) + (f.properties.dienTich || 1); }
      Object.entries(dem).sort((a, b) => b[1] - a[1]).forEach(([v, n]) => {
        const dv = l.kieu === "fill" && data.features[0].properties.dienTich != null ? ` <small>${so(n, 1)} ha</small>` : "";
        h += `<div class="cg"><i class="${kieuO}" style="background:${(l.mau || {})[v] || "#bbb"}"></i>${v} – ${nhanMien(l.domain, v)}${dv}</div>`;
      });
    }
    $("tab-cg").innerHTML = h || "<p>Chưa bật lớp nào.</p>";
  }

  // ---------- chuyên đề ----------
  $("chonCD").innerHTML = `<option value="">Chọn chuyên đề…</option>` + C.CHUYEN_DE.map((c) => `<option value="${c.id}">${c.icon} ${c.ten}</option>`).join("");
  async function moChuyenDe(cdId) {
    const cd = C.CHUYEN_DE.find((c) => c.id === cdId);
    if (!cd) return;
    $("chonCD").value = cdId;
    for (const id of [...trangThai.hien]) if (!cd.lop.includes(id)) await datHien(id, false);
    for (const id of cd.lop) if (LOP[id]) await datHien(id, true);
    if (cd.soSanh && !soSanhBat) batSoSanh();
    if (cd.danhSach) { $("chonDS").value = cd.danhSach; veDanhSach(); }
    const u = new URL(location); u.searchParams.set("cd", cdId); history.replaceState(null, "", u);
  }
  $("chonCD").onchange = () => moChuyenDe($("chonCD").value);

  // ---------- lọc theo thôn ----------
  const thonData = await taiDuLieu("NEN_RanhGioiThon");
  const dsThon = thonData.features.map((f) => f.properties).sort((a, b) => a.maThon.localeCompare(b.maThon));
  $("chonThon").innerHTML += dsThon.map((p) => `<option value="${p.maThon}">${p.maThon} – ${p.tenThon || "(chưa có tên)"}</option>`).join("");
  map.addSource("hl", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({ id: "hl-l", type: "line", source: "hl", paint: { "line-color": "#00e5ff", "line-width": 3.5 } });
  map.addLayer({ id: "hl-c", type: "circle", source: "hl", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-radius": 10, "circle-color": "rgba(0,229,255,.3)", "circle-stroke-color": "#00b8d4", "circle-stroke-width": 2 } });
  function toSang(f) { map.getSource("hl").setData({ type: "FeatureCollection", features: f ? [f] : [] }); }
  function bayToi(f) { const b = khungBao(f.geometry); if (b[0] === b[2]) map.flyTo({ center: [b[0], b[1]], zoom: 17 }); else map.fitBounds(b, { padding: 60, maxZoom: 18 }); toSang(f); }
  function datThon(ma) {
    trangThai.thon = ma;
    $("chonThon").value = ma;
    for (const id of Object.keys(LOP)) if (map.getSource(id)) apDungLoc(map, id);
    const f = thonData.features.find((x) => x.properties.maThon === ma);
    if (f) bayToi(f); else { toSang(null); map.fitBounds(bbox, { padding: 40 }); }
    const u = new URL(location); ma ? u.searchParams.set("thon", ma) : u.searchParams.delete("thon"); history.replaceState(null, "", u);
  }
  $("chonThon").onchange = () => datThon($("chonThon").value);

  // ---------- khung thông tin ----------
  function bangThuocTinh(id, p) {
    const tr = meta.lop[id].truong;
    let h = "<table>";
    for (const [k, v] of Object.entries(p)) {
      if (v == null || v === "" || C.AN_TRUONG.includes(k) || !tr[k]) continue;
      let gt = tr[k].domain ? `${v} – ${nhanMien(tr[k].domain, v)}` : typeof v === "number" ? (/^nam/.test(k) ? v : so(v, 4)) : v;
      if (k === "maThon") { const t = dsThon.find((x) => x.maThon === v); if (t && t.tenThon) gt = `${v} – ${t.tenThon}`; }
      h += `<tr><td>${tr[k].alias}</td><td>${gt}</td></tr>`;
    }
    return h + "</table>";
  }
  // Khung thông tin đặt cố định bên phải bản đồ (kế thừa trang Kiểm tra CSDL), giữ giao diện kiểu Popup
  const popup = {
    ll: null,
    setLngLat(ll) { this.ll = ll; return this; },
    setHTML(h) {
      const ll = this.ll, td = ll ? `<div class="kt-toado"><b>Vị trí bấm</b><br>VN-2000: ${window.VN2000.chuoi(ll.lng, ll.lat)}<br>WGS84: ${ll.lat.toFixed(6)}, ${ll.lng.toFixed(6)} ·
        <a href="https://www.google.com/maps?q=${ll.lat.toFixed(6)},${ll.lng.toFixed(6)}" target="_blank" rel="noopener">Google Maps</a></div>` : "";
      $("khungTT").innerHTML = `<button class="dong" id="dongTT" title="Đóng">×</button>${h}${td}`;
      $("dongTT").onclick = () => this.remove();
      return this;
    },
    addTo() { $("khungTT").classList.add("mo"); return this; },
    remove() { $("khungTT").classList.remove("mo"); toSang(null); return this; },
  };
  map.on("click", async (e) => {
    if (trangThai.cheDo === "dai" || trangThai.cheDo === "dt") return;
    if (trangThai.cheDo === "tracuu") return traCuuTaiDiem(e.lngLat);
    const ids = [...trangThai.hien].flatMap((id) => cacPhan(LOP[id]).filter((p) => !p.endsWith("-n") && !p.endsWith("-v") && map.getLayer(p)));
    const fs = map.queryRenderedFeatures(e.point, { layers: ids });
    if (!fs.length) { popup.remove(); return; }
    fs.sort((a, b) => (a.layer.type === "symbol" ? -1 : 0) - (b.layer.type === "symbol" ? -1 : 0));
    const theoLop = {};
    for (const f of fs) { const id = f.layer.source; (theoLop[id] ||= []).length < 2 && theoLop[id].push(f); }
    let h = '<div class="tt">';
    for (const id of THU_TU.slice().reverse()) {
      if (!theoLop[id]) continue;
      for (const f of theoLop[id]) h += `<h4>${LOP[id].ten}</h4>${bangThuocTinh(id, f.properties)}<hr>`;
    }
    popup.setLngLat(e.lngLat).setHTML(h + "</div>").addTo(map);
    toSang({ type: "Feature", geometry: fs[0].geometry, properties: {} });
  });
  map.on("mousemove", (e) => {
    if (trangThai.cheDo) { map.getCanvas().style.cursor = "crosshair"; return; }
    const ids = [...trangThai.hien].flatMap((id) => cacPhan(LOP[id]).filter((p) => map.getLayer(p) && !p.endsWith("-n")));
    map.getCanvas().style.cursor = map.queryRenderedFeatures(e.point, { layers: ids }).length ? "pointer" : "";
  });

  // ---------- tra cứu loại đất tại điểm (không cần bật lớp) ----------
  async function traCuuTaiDiem(ll) {
    const pt = [ll.lng, ll.lat];
    popup.setLngLat(ll).setHTML('<div class="tt">Đang tra cứu…</div>').addTo(map);
    const [ht, qh, kpt] = await Promise.all(["QH22_SuDungDat", "QH05_KhuDatQuyHoach", "QH05_KhuPhatTrien"].map(taiDuLieu));
    const tim = (d) => d.features.find((f) => trongDaGiac(pt, f.geometry));
    const thon = tim(thonData), a = tim(ht), b = tim(qh), k = tim(kpt);
    const dong = (t, f, field, dom) => `<tr><td>${t}</td><td>${f ? `<b>${f.properties[field]}</b> – ${nhanMien(dom, f.properties[field])}` : "–"}</td></tr>`;
    let h = `<div class="tt"><h4>Tra cứu tại ${ll.lat.toFixed(6)}, ${ll.lng.toFixed(6)}</h4><table>`;
    h += `<tr><td>Thôn</td><td>${thon ? `${thon.properties.maThon} – ${thon.properties.tenThon || "(chưa có tên)"}` : "Ngoài ranh các thôn"}</td></tr>`;
    h += dong("Loại đất hiện trạng 2025", a, "maLoaiDat", "DM_LoaiDat");
    h += dong("Loại đất quy hoạch 2045", b, "maLoaiDat", "DM_LoaiDat");
    if (b) h += `<tr><td>Mã ô quy hoạch</td><td>${b.properties.maO}</td></tr><tr><td>Diện tích ô</td><td>${so(b.properties.dienTich, 4)} ha</td></tr>`;
    if (k) h += dong("Khu phát triển", k, "loaiKhu", "DM_PhanKhuChucNang");
    if (a && b) h += `<tr><td>Thay đổi</td><td>${a.properties.maLoaiDat === b.properties.maLoaiDat ? "Giữ nguyên mục đích" : `Chuyển ${a.properties.maLoaiDat} → ${b.properties.maLoaiDat}`}</td></tr>`;
    h += "</table><p style='color:var(--phu);margin:6px 0 0'>Kết quả tra theo dữ liệu dự thảo, không có giá trị pháp lý.</p></div>";
    popup.setHTML(h);
    if (b) toSang(b);
  }

  // ---------- tìm kiếm ----------
  let chiMuc = [];
  async function lapChiMuc(coO) {
    const out = [];
    thonData.features.forEach((f) => out.push({ t: "Thôn " + (f.properties.tenThon || f.properties.maThon), m: "Ranh giới thôn", f }));
    (await taiDuLieu("NEN_DiaDanh")).features.forEach((f) => f.properties.ten && out.push({ t: f.properties.ten, m: f.properties.loaiDiaDanh || "Địa danh", f }));
    (await taiDuLieu("QH23_CongTrinhHTXH")).features.forEach((f) => out.push({ t: f.properties.ten || "(chưa có tên)", m: nhanMien("DM_LoaiCongTrinhHTXH", f.properties.loaiCongTrinh), f }));
    if (coO) (await taiDuLieu("QH05_KhuDatQuyHoach")).features.forEach((f) => out.push({ t: f.properties.maO, m: "Ô quy hoạch · " + nhanMien("DM_LoaiDat", f.properties.maLoaiDat), f }));
    out.forEach((x) => (x.k = boDau(x.t)));
    chiMuc = out; chiMuc.coO = coO;
  }
  await lapChiMuc(false);
  let hen;
  $("oTim").addEventListener("input", () => {
    clearTimeout(hen);
    hen = setTimeout(async () => {
      const q = boDau($("oTim").value.trim());
      if (q.length < 2) { $("kqTim").innerHTML = ""; return; }
      if (/^[a-z]{3}-?\d/.test(q) && !chiMuc.coO) await lapChiMuc(true);
      const kq = chiMuc.filter((x) => x.k.includes(q)).slice(0, 50);
      $("kqTim").innerHTML = kq.map((x, i) => `<li data-i="${chiMuc.indexOf(x)}">${x.t}<small>${x.m}</small></li>`).join("") || "<li>Không tìm thấy</li>";
    }, 200);
  });
  $("kqTim").onclick = (e) => { const li = e.target.closest("li[data-i]"); if (li) bayToi(chiMuc[+li.dataset.i].f); };

  // ---------- danh sách ----------
  const DS_LOP = ["QH23_CongTrinhHTXH", "QH05_KhuPhatTrien", "QH24_DienCongTrinh", "QH46_NghiaTrang", "QH03_CongTrinhHTXH"].filter((id) => LOP[id]);
  $("chonDS").innerHTML = DS_LOP.map((id) => `<option value="${id}">${LOP[id].ten}</option>`).join("");
  async function veDanhSach() {
    const id = $("chonDS").value, l = LOP[id];
    const d = await taiDuLieu(id);
    const rows = d.features.map((f, i) => ({ f, i, p: f.properties })).filter((x) => !trangThai.thon || x.p.maThon === trangThai.thon);
    const theo = l.theo || l.kyHieu;
    rows.sort((a, b) => String(a.p[theo] || "").localeCompare(String(b.p[theo] || "")) || String(a.p.ten || "").localeCompare(String(b.p.ten || "")));
    $("ds").innerHTML = `<li style="cursor:default"><small>${rows.length} đối tượng${trangThai.thon ? " trong thôn đang chọn" : ""}</small></li>` +
      rows.map((x) => `<li data-i="${x.i}"><b>${x.p.ten || x.p.tenDuAn || x.p.maDoiTuong}</b><small>${theo ? nhanMien(l.domain, x.p[theo]) : ""}${x.p.dienTich ? " · " + so(x.p.dienTich) + " ha" : ""} · ${x.p.maThon || ""}</small></li>`).join("");
  }
  $("chonDS").onchange = veDanhSach;
  $("ds").onclick = async (e) => {
    const li = e.target.closest("li[data-i]"); if (!li) return;
    const id = $("chonDS").value; if (!trangThai.hien.has(id)) await datHien(id, true);
    bayToi((await taiDuLieu(id)).features[+li.dataset.i]);
  };

  // ---------- tab ----------
  document.querySelectorAll(".the-tab button[data-tab]").forEach((b) => (b.onclick = () => {
    $("bang").classList.remove("dong");
    document.querySelectorAll(".the-tab button, .tab").forEach((x) => x.classList.remove("on"));
    b.classList.add("on"); $(b.dataset.tab).classList.add("on");
    if (b.dataset.tab === "tab-ds") veDanhSach();
  }));
  $("thuGon").onclick = () => $("bang").classList.toggle("dong");
  if (window.innerWidth < 760) $("bang").classList.add("dong");

  // ---------- đo đạc ----------
  map.addSource("do", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({ id: "do-f", type: "fill", source: "do", filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": "#ff6f00", "fill-opacity": 0.2 } });
  map.addLayer({ id: "do-l", type: "line", source: "do", paint: { "line-color": "#ff6f00", "line-width": 2.5, "line-dasharray": [2, 1] } });
  map.addLayer({ id: "do-c", type: "circle", source: "do", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-radius": 4, "circle-color": "#ff6f00" } });
  let diem = [];
  function veDo() {
    const fs = diem.map((c) => ({ type: "Feature", geometry: { type: "Point", coordinates: c } }));
    let txt = "";
    if (trangThai.cheDo === "dai" && diem.length > 1) {
      fs.push({ type: "Feature", geometry: { type: "LineString", coordinates: diem } });
      let d = 0; for (let i = 1; i < diem.length; i++) d += khoangCach(diem[i - 1], diem[i]);
      txt = `Chiều dài: <b>${d > 1000 ? so(d / 1000, 3) + " km" : so(d, 1) + " m"}</b>`;
    }
    if (trangThai.cheDo === "dt" && diem.length > 2) {
      fs.push({ type: "Feature", geometry: { type: "Polygon", coordinates: [[...diem, diem[0]]] } });
      const a = dienTich(diem);
      txt = `Diện tích: <b>${so(a, 0)} m²</b> = <b>${so(a / 10000, 4)} ha</b>`;
    }
    map.getSource("do").setData({ type: "FeatureCollection", features: fs });
    $("ketQuaDo").style.display = trangThai.cheDo === "dai" || trangThai.cheDo === "dt" ? "block" : "none";
    $("ketQuaDo").innerHTML = (txt || "Bấm lên bản đồ để thêm điểm") + " · <a href='#' id='xoaDo'>xóa</a>";
  }
  $("ketQuaDo").addEventListener("click", (e) => { if (e.target.id === "xoaDo") { e.preventDefault(); diem = []; veDo(); } });
  map.on("click", (e) => { if (trangThai.cheDo === "dai" || trangThai.cheDo === "dt") { diem.push([e.lngLat.lng, e.lngLat.lat]); veDo(); } });
  function datCheDo(m) {
    trangThai.cheDo = trangThai.cheDo === m ? null : m;
    diem = []; veDo();
    $("nutDoDai").classList.toggle("on", trangThai.cheDo === "dai");
    $("nutDoDT").classList.toggle("on", trangThai.cheDo === "dt");
    $("nutTraCuu").classList.toggle("on", trangThai.cheDo === "tracuu");
    trangThai.cheDo === "dai" || trangThai.cheDo === "dt" ? map.doubleClickZoom.disable() : map.doubleClickZoom.enable();
  }
  $("nutDoDai").onclick = () => datCheDo("dai");
  $("nutDoDT").onclick = () => datCheDo("dt");
  $("nutTraCuu").onclick = () => datCheDo("tracuu");

  // ---------- so sánh HT – QH ----------
  let mapB = null, soSanhBat = false, viTri = 0.5;
  function datViTri(x) {
    const w = $("khung").clientWidth;
    viTri = Math.min(0.95, Math.max(0.05, x / w));
    $("thanhTruot").style.left = viTri * w - 2 + "px";
    $("mapB").style.clipPath = `inset(0 0 0 ${viTri * w}px)`;
  }
  function dongBo(a, b) {
    let dang = false;
    a.on("move", () => { if (dang) return; dang = true; b.jumpTo({ center: a.getCenter(), zoom: a.getZoom(), bearing: a.getBearing(), pitch: a.getPitch() }); dang = false; });
  }
  async function batSoSanh() {
    soSanhBat = !soSanhBat;
    $("khung").classList.toggle("sosanh", soSanhBat);
    $("nutSoSanh").classList.toggle("on", soSanhBat);
    if (!soSanhBat) return;
    if (!mapB) {
      mapB = new maplibregl.Map({ container: "mapB", style: kieuNen(), center: map.getCenter(), zoom: map.getZoom(), attributionControl: false });
      await new Promise((r) => mapB.on("load", r));
      datNen(mapB, $("chonNen").value);
      caiDat(mapB);
      for (const t of C.THAM_KHAO || []) if (map.getLayoutProperty(t.id, "visibility") === "visible") mapB.setLayoutProperty(t.id, "visibility", "visible");
      if (bat3D) dat3DCho(mapB, true);
      for (const id of ["QH05_KhuDatQuyHoach", "NEN_RanhGioiThon", "NEN_RanhGioiXa"]) await themLop(mapB, id);
      dongBo(map, mapB); dongBo(mapB, map);
      mapB.on("click", (e) => map.fire("click", { lngLat: e.lngLat, point: e.point, originalEvent: e.originalEvent }));
    }
    mapB.resize(); datViTri($("khung").clientWidth / 2);
    if (!trangThai.hien.has("QH22_SuDungDat")) await datHien("QH22_SuDungDat", true);
    if (trangThai.hien.has("QH05_KhuDatQuyHoach")) await datHien("QH05_KhuDatQuyHoach", false);
  }
  $("nutSoSanh").onclick = batSoSanh;
  let keo = false;
  $("thanhTruot").addEventListener("pointerdown", (e) => { keo = true; e.target.setPointerCapture(e.pointerId); });
  $("thanhTruot").addEventListener("pointermove", (e) => { if (keo) datViTri(e.clientX - $("khung").getBoundingClientRect().left); });
  $("thanhTruot").addEventListener("pointerup", () => (keo = false));
  window.addEventListener("resize", () => soSanhBat && datViTri(viTri * $("khung").clientWidth));

  // ---------- chia sẻ, in ----------
  $("nutChiaSe").onclick = async () => {
    try { await navigator.clipboard.writeText(location.href); $("nutChiaSe").textContent = "✓ Đã chép"; }
    catch { prompt("Sao chép liên kết:", location.href); }
    setTimeout(() => ($("nutChiaSe").textContent = "🔗"), 1500);
  };
  $("nutIn").onclick = () => window.print();

  // ---------- hiện tên đối tượng ----------
  function datNhan(on) {
    trangThai.nhan = on;
    $("nutNhan").classList.toggle("on", on);
    for (const m of [map, mapB].filter(Boolean))
      for (const id of Object.keys(LOP)) if (LOP[id].kieu !== "label" && m.getLayer(id + "-n"))
        m.setLayoutProperty(id + "-n", "visibility", on && (m !== map || trangThai.hien.has(id)) ? "visible" : "none");
    const u = new URL(location); on ? u.searchParams.delete("nhan") : u.searchParams.set("nhan", "0"); history.replaceState(null, "", u);
  }
  $("nutNhan").onclick = () => datNhan(!trangThai.nhan);
  $("nutNhan").classList.toggle("on", trangThai.nhan);

  // ---------- nền 3D (địa hình) ----------
  let bat3D = false;
  function dat3DCho(m, on) {
    if (!DH) return;
    m.setTerrain(on ? { source: "dem", exaggeration: DH.phongDai || 1 } : null);
    m.setLayoutProperty("bong-dia-hinh", "visibility", on ? "visible" : "none");
    try { m.setSky(on ? { "sky-color": "#9ccbf0", "horizon-color": "#e8f1f8", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.6, "fog-color": "#e8f1f8", "fog-ground-blend": 0.4 } : undefined); } catch {}
  }
  function dat3D(on, bay = true) {
    bat3D = on;
    $("nut3D").classList.toggle("on", on);
    for (const m of [map, mapB].filter(Boolean)) dat3DCho(m, on);
    if (bay) map.easeTo({ pitch: on ? 60 : 0, bearing: on ? map.getBearing() || -20 : 0, duration: 1200 });
    const u = new URL(location); on ? u.searchParams.set("3d", "1") : u.searchParams.delete("3d"); history.replaceState(null, "", u);
  }
  if (DH) $("nut3D").onclick = () => dat3D(!bat3D); else $("nut3D").remove();

  // ---------- toạ độ con trỏ (VN-2000) ----------
  map.on("mousemove", (e) => { $("toaDo").textContent = "VN-2000 " + window.VN2000.chuoi(e.lngLat.lng, e.lngLat.lat); });
  map.on("mouseout", () => ($("toaDo").textContent = ""));

  // ---------- khởi động ----------
  await moChuyenDe(trangThai.cd || "quy-hoach-sdd");
  if (trangThai.thon) datThon(trangThai.thon);
  if (qs.get("ss") === "1" && !soSanhBat) batSoSanh();
  for (const id of (qs.get("tk") || "").split(",")) if ($("cb-" + id)) datThamKhao(id, true);
  if (qs.get("3d") === "1") dat3D(true, map.getPitch() === 0);
})();
