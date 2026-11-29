/* Ký hiệu điểm cho bản đồ QHC xã Vật Lại, vẽ bằng canvas (không cần tải ảnh).
 * Kiểu thể hiện kế thừa trang "Kiểm tra CSDL quy hoạch": vòng tròn nét đứt, hình ký hiệu bên trong,
 * màu theo tính kế thừa (DM_KeThua): hiện trạng / giữ nguyên = đỏ, nâng cấp = đỏ + xanh, xây mới = xanh,
 * không đưa vào quy hoạch = xám.
 */
window.KYHIEU = (function () {
  const DO = "#d7191c", XANH = "#1f5fd1", XAM = "#8a8a8a";
  const TRANG_THAI = {
    ht: { ten: "Hiện trạng", mau: [DO] },
    1: { ten: "Giữ nguyên", mau: [DO] },
    2: { ten: "Nâng cấp, điều chỉnh", mau: [DO, XANH] },
    3: { ten: "Xây dựng mới", mau: [XANH] },
    4: { ten: "Không đưa vào quy hoạch", mau: [XAM] },
  };
  const S = 64; // kích thước ảnh (px), hiển thị 32px với pixelRatio 2

  // Mỗi hình vẽ trong hệ toạ độ -1..1 (tâm 0,0)
  const p = (c, pts, dong = true) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (dong) c.closePath(); };
  const chu = (t, y = 0.62, size = 0.42) => (c) => {
    c.save(); c.scale(0.01, 0.01); // tránh cỡ chữ < 1px trong hệ toạ độ đã thu nhỏ
    c.font = `bold ${size * 100}px Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t, 0, y * 100);
    c.restore();
  };
  const HINH = {
    TS: (c) => { // ngôi sao trên cột cờ – trụ sở
      const pts = [];
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.26 : 0.6, a = -Math.PI / 2 + (i * Math.PI) / 5; pts.push([r * Math.cos(a), r * Math.sin(a) - 0.05]); }
      p(c, pts); c.fill();
    },
    truong: (nhan) => (c) => { // mái trường + quyển sách + chữ cấp học
      p(c, [[-0.62, -0.12], [0, -0.6], [0.62, -0.12]]); c.fill();
      c.fillRect(-0.45, -0.12, 0.9, 0.42);
      c.save(); c.fillStyle = "#fff"; c.fillRect(-0.12, 0.02, 0.24, 0.28); c.restore();
      if (nhan) chu(nhan, 0.6, 0.36)(c);
    },
    YT: (c) => { c.fillRect(-0.18, -0.6, 0.36, 1.2); c.fillRect(-0.6, -0.18, 1.2, 0.36); },
    VH: (c) => { // nhà sinh hoạt cộng đồng: mái cong + cột
      p(c, [[-0.7, -0.05], [-0.4, -0.5], [0.4, -0.5], [0.7, -0.05]]); c.fill();
      for (const x of [-0.42, -0.14, 0.14, 0.42]) c.fillRect(x - 0.07, -0.05, 0.14, 0.5);
      c.fillRect(-0.6, 0.45, 1.2, 0.12);
    },
    TDTT: (c) => { // quả bóng
      c.beginPath(); c.arc(0, 0, 0.55, 0, Math.PI * 2); c.lineWidth = 0.12; c.stroke();
      c.beginPath(); c.moveTo(-0.55, 0); c.lineTo(0.55, 0); c.moveTo(0, -0.55); c.lineTo(0, 0.55); c.stroke();
      c.beginPath(); c.arc(-0.9, 0, 0.65, -0.7, 0.7); c.stroke(); c.beginPath(); c.arc(0.9, 0, 0.65, Math.PI - 0.7, Math.PI + 0.7); c.stroke();
    },
    CHO: (c) => { // mái che quầy chợ
      p(c, [[-0.65, -0.2], [-0.45, -0.55], [0.45, -0.55], [0.65, -0.2]]); c.fill();
      c.fillRect(-0.5, -0.2, 0.12, 0.7); c.fillRect(0.38, -0.2, 0.12, 0.7); c.fillRect(-0.5, 0.15, 1.0, 0.12);
    },
    TMDV: (c) => { // túi mua sắm
      c.fillRect(-0.48, -0.2, 0.96, 0.78);
      c.beginPath(); c.arc(0, -0.2, 0.26, Math.PI, 0); c.lineWidth = 0.12; c.stroke();
    },
    TON: (c) => { // chùa: mái chồng 3 tầng
      for (const [y, w] of [[-0.55, 0.3], [-0.2, 0.48], [0.15, 0.66]]) { p(c, [[-w, y + 0.2], [-w * 0.6, y], [w * 0.6, y], [w, y + 0.2]]); c.fill(); }
      c.fillRect(-0.3, 0.35, 0.6, 0.25);
    },
    TIN: (c) => { // đình, đền: cổng tam quan
      p(c, [[-0.7, -0.38], [-0.55, -0.55], [0.55, -0.55], [0.7, -0.38]]); c.fill();
      c.fillRect(-0.55, -0.25, 1.1, 0.1);
      c.fillRect(-0.45, -0.38, 0.14, 0.95); c.fillRect(0.31, -0.38, 0.14, 0.95);
    },
    DT: (c) => { // di tích: ngôi sao trong vòng
      c.beginPath(); c.arc(0, 0, 0.6, 0, Math.PI * 2); c.lineWidth = 0.1; c.stroke(); HINH.TS(c);
    },
    XH: (c) => { // trái tim – trợ giúp xã hội
      c.beginPath(); c.moveTo(0, 0.55);
      c.bezierCurveTo(-0.9, -0.05, -0.45, -0.75, 0, -0.3); c.bezierCurveTo(0.45, -0.75, 0.9, -0.05, 0, 0.55); c.fill();
    },
    TBA: (c) => { p(c, [[0.12, -0.65], [-0.38, 0.08], [-0.02, 0.08], [-0.14, 0.65], [0.38, -0.12], [0.02, -0.12]]); c.fill(); },
    NMD: (c) => { HINH.TBA(c); c.beginPath(); c.arc(0, 0, 0.62, 0, Math.PI * 2); c.lineWidth = 0.09; c.stroke(); },
    NLTT: (c) => { c.beginPath(); c.arc(0, 0, 0.25, 0, Math.PI * 2); c.fill(); c.lineWidth = 0.1;
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; c.beginPath(); c.moveTo(0.36 * Math.cos(a), 0.36 * Math.sin(a)); c.lineTo(0.6 * Math.cos(a), 0.6 * Math.sin(a)); c.stroke(); } },
    CXD: (c) => { c.fillRect(-0.4, -0.55, 0.5, 1.1); c.save(); c.fillStyle = "#fff"; c.fillRect(-0.3, -0.42, 0.3, 0.25); c.restore();
      c.lineWidth = 0.1; c.beginPath(); c.moveTo(0.1, -0.2); c.lineTo(0.42, -0.2); c.lineTo(0.42, 0.35); c.stroke(); },
    KHI: (c) => { c.beginPath(); c.moveTo(0, -0.6); c.bezierCurveTo(0.55, -0.1, 0.45, 0.55, 0, 0.55); c.bezierCurveTo(-0.45, 0.55, -0.55, -0.1, 0, -0.6); c.fill(); },
    khac: (c) => { c.beginPath(); c.arc(0, 0, 0.3, 0, Math.PI * 2); c.fill(); },
  };
  HINH.GD_MN = HINH.truong("MN"); HINH.GD_TH = HINH.truong("TH"); HINH.GD_THCS = HINH.truong("CS");
  HINH.GD_THPT = HINH.truong("PT"); HINH.GD_K = HINH.truong("");

  // Vẽ một ký hiệu, trả về canvas S×S
  function ve(loai, tt) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const c = cv.getContext("2d");
    const mau = (TRANG_THAI[tt] || TRANG_THAI.ht).mau;
    const R = S / 2;
    c.translate(R, R);
    // nền trắng + vòng nét đứt
    c.beginPath(); c.arc(0, 0, R - 3, 0, Math.PI * 2); c.fillStyle = "rgba(255,255,255,.92)"; c.fill();
    c.setLineDash([5, 3.5]); c.lineWidth = 2.6; c.strokeStyle = mau[0]; c.stroke(); c.setLineDash([]);
    // hình bên trong (2 màu: nửa trái đỏ, nửa phải xanh)
    const k = R * 0.62;
    const veHinh = (m, kep) => {
      c.save();
      if (kep) { c.beginPath(); c.rect(kep < 0 ? -R : 0, -R, R, S); c.clip(); }
      c.scale(k, k); c.fillStyle = m; c.strokeStyle = m; c.lineCap = "round";
      (HINH[loai] || HINH.khac)(c);
      c.restore();
    };
    if (mau.length > 1) { veHinh(mau[0], -1); veHinh(mau[1], 1); } else veHinh(mau[0]);
    return cv;
  }
  const ten = (loai, tt) => `kh-${loai}-${tt}`;
  // Đăng ký mọi ký hiệu cần cho một bản đồ MapLibre
  function dangKy(map, dsLoai) {
    for (const loai of [...dsLoai, "khac"]) for (const tt of Object.keys(TRANG_THAI)) {
      const id = ten(loai, tt);
      if (map.hasImage(id)) continue;
      const cv = ve(loai, tt);
      map.addImage(id, cv.getContext("2d").getImageData(0, 0, S, S), { pixelRatio: 2 });
    }
  }
  const anh = (loai, tt) => ve(HINH[loai] ? loai : "khac", tt).toDataURL();
  return { TRANG_THAI, HINH, ve, ten, dangKy, anh };
})();
