/* Đổi toạ độ WGS84 (kinh độ, vĩ độ) sang VN-2000 TM-3, KTT 105°00', k0 = 0,9999 (Hà Nội).
 * 7 tham số theo QĐ 05/2007/QĐ-BTNMT (cùng bộ tham số với scripts/xuat_geojson.py), quy ước position vector
 * như +towgs84 của PROJ; phép ngược dùng xấp xỉ góc nhỏ (sai số < 1 mm).
 */
window.VN2000 = (function () {
  const a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f);
  const T = [-191.90441429, -39.30318279, -111.45032835];
  const giay = Math.PI / 180 / 3600;
  const R = [-0.00928836 * giay, 0.01975479 * giay, -0.00427372 * giay];
  const s = 0.252906278e-6;
  const K0 = 0.9999, LON0 = 105, FE = 500000;

  function geo2xyz(lat, lon, h = 0) {
    const N = a / Math.sqrt(1 - e2 * Math.sin(lat) ** 2);
    return [(N + h) * Math.cos(lat) * Math.cos(lon), (N + h) * Math.cos(lat) * Math.sin(lon), (N * (1 - e2) + h) * Math.sin(lat)];
  }
  function xyz2geo([X, Y, Z]) {
    const lon = Math.atan2(Y, X), p = Math.hypot(X, Y);
    let lat = Math.atan2(Z, p * (1 - e2));
    for (let i = 0; i < 6; i++) { const N = a / Math.sqrt(1 - e2 * Math.sin(lat) ** 2); lat = Math.atan2(Z + e2 * N * Math.sin(lat), p); }
    return [lat, lon];
  }
  // WGS84 -> VN-2000 (ngược của Xw = T + (1+s)·R·Xv)
  function datum([X, Y, Z]) {
    const [rx, ry, rz] = R;
    const x = (X - T[0]) / (1 + s), y = (Y - T[1]) / (1 + s), z = (Z - T[2]) / (1 + s);
    return [x + rz * y - ry * z, -rz * x + y + rx * z, ry * x - rx * y + z];
  }
  // Chiếu Transverse Mercator thuận (chuỗi Krüger bậc 3, đủ chính xác cm trong múi 3°)
  function tm(lat, lon) {
    const n = f / (2 - f), A = (a / (1 + n)) * (1 + n * n / 4 + n ** 4 / 64);
    const al = [n / 2 - (2 / 3) * n * n + (5 / 16) * n ** 3, (13 / 48) * n * n - (3 / 5) * n ** 3, (61 / 240) * n ** 3];
    const dl = lon - (LON0 * Math.PI) / 180;
    const e = Math.sqrt(e2);
    const t = Math.sinh(Math.atanh(Math.sin(lat)) - e * Math.atanh(e * Math.sin(lat)));
    const xi = Math.atan2(t, Math.cos(dl)), eta = Math.atanh(Math.sin(dl) / Math.sqrt(1 + t * t));
    let x = xi, y = eta;
    for (let j = 1; j <= 3; j++) { x += al[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); y += al[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); }
    return { x: FE + K0 * A * y, y: K0 * A * x }; // x = Đông (E), y = Bắc (N)
  }
  function tuWGS84(lon, lat) {
    const r = Math.PI / 180;
    const [la, lo] = xyz2geo(datum(geo2xyz(lat * r, lon * r)));
    return tm(la, lo);
  }
  const chuoi = (lon, lat) => { const p = tuWGS84(lon, lat); return `X ${p.y.toLocaleString("vi-VN", { maximumFractionDigits: 2, minimumFractionDigits: 2 })} · Y ${p.x.toLocaleString("vi-VN", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`; };
  return { tuWGS84, chuoi };
})();
