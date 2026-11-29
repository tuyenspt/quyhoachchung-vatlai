#!/usr/bin/env python3
"""Xuất CSDL QHC xã (.gdb, VN-2000 KTT 105°) sang GeoJSON WGS84 cho trang web.

Cách chạy (cần GDAL >= 3.6 có Python binding, vd. `apt-get install python3-gdal`):

    python3 scripts/xuat_geojson.py duong/dan/QHC_VatLai_2026.gdb data/

Kết quả:
    data/<TenLop>.geojson   mỗi lớp có dữ liệu một file, tọa độ WGS84 làm tròn 6 chữ số
    data/meta.json          thông tin đồ án, cân bằng đất, miền giá trị, bí danh trường,
                            số đối tượng và khung bao của từng lớp

Chuyển đổi VN-2000 -> WGS84 dùng 7 tham số của QĐ 05/2007/QĐ-BTNMT.
"""
import json
import os
import sys

from osgeo import gdal, ogr, osr

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import schema_qhc_xa as S  # noqa: E402

gdal.UseExceptions()

# VN-2000 / TM-3 KTT 105°00', k=0.9999, kèm 7 tham số chuyển sang WGS84
VN2000_HN = ("+proj=tmerc +lat_0=0 +lon_0=105 +k=0.9999 +x_0=500000 +y_0=0 +ellps=WGS84 "
             "+towgs84=-191.90441429,-39.30318279,-111.45032835,"
             "-0.00928836,0.01975479,-0.00427372,0.252906278 +units=m +no_defs")

# Ngưỡng đơn giản hóa hình học (mét, theo hệ tọa độ gốc). 0 = giữ nguyên.
SIMPLIFY_M = 0.5

# Trường không đưa lên web (nặng hoặc không có ích cho người xem)
BO_TRUONG = {"Shape_Length", "Shape_Area"}


def danh_sach_lop(ds):
    out = []
    for i in range(ds.GetLayerCount()):
        lyr = ds.GetLayerByIndex(i)
        if lyr.GetGeomType() == ogr.wkbNone:
            continue
        if lyr.GetFeatureCount() == 0:
            continue
        out.append(lyr.GetName())
    return out


def bi_danh_truong(lyr):
    defn = lyr.GetLayerDefn()
    res = {}
    for i in range(defn.GetFieldCount()):
        f = defn.GetFieldDefn(i)
        res[f.GetName()] = {
            "alias": f.GetAlternativeName() or f.GetName(),
            "domain": f.GetDomainName() or None,
        }
    return res


def doc_bang(ds, ten):
    lyr = ds.GetLayerByName(ten)
    if lyr is None:
        return []
    rows = []
    for feat in lyr:
        rows.append({k: feat.GetField(k) for k in feat.keys()})
    return rows


def main(gdb, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    ds = gdal.OpenEx(gdb, gdal.OF_VECTOR)
    src = osr.SpatialReference()
    src.ImportFromProj4(VN2000_HN)
    meta = {
        "doAn": S.VATLAI_DOAN,
        "tongDienTich": S.VATLAI_TONG_DT,
        "canBangDat": [
            {"stt": r[0], "maNhomDat": r[1], "ten": r[2], "maLoaiDat": r[3], "ht2025": r[4], "qh2045": r[5]}
            for r in S.VATLAI_CAN_BANG_DAT
        ],
        "domains": {d[0]: {"moTa": d[1], "values": {str(c): n for c, n in d[3]}} for d in S.DOMAINS},
        "thon": doc_bang(ds, "DM_Thon"),
        "lop": {},
    }
    for ten in danh_sach_lop(ds):
        lyr = ds.GetLayerByName(ten)
        fields = [k for k in bi_danh_truong(lyr) if k not in BO_TRUONG]
        dst = os.path.join(out_dir, f"{ten}.geojson")
        if os.path.exists(dst):
            os.remove(dst)
        gdal.VectorTranslate(
            dst, ds, format="GeoJSON", layers=[ten],
            srcSRS=src, dstSRS="EPSG:4326", reproject=True,
            simplifyTolerance=SIMPLIFY_M or None,
            selectFields=fields,
            layerCreationOptions=["COORDINATE_PRECISION=6", "RFC7946=YES", "WRITE_NAME=NO"],
        )
        out = gdal.OpenEx(dst, gdal.OF_VECTOR)
        olyr = out.GetLayer(0)
        minx, maxx, miny, maxy = olyr.GetExtent()
        meta["lop"][ten] = {
            "hinhHoc": ogr.GeometryTypeToName(lyr.GetGeomType()),
            "soDoiTuong": olyr.GetFeatureCount(),
            "bbox": [round(minx, 6), round(miny, 6), round(maxx, 6), round(maxy, 6)],
            "truong": {k: v for k, v in bi_danh_truong(lyr).items() if k in fields},
            "kichThuocKB": round(os.path.getsize(dst) / 1024, 1),
        }
        out = None
        print(f"{ten:32s} {meta['lop'][ten]['soDoiTuong']:6d} dt  {meta['lop'][ten]['kichThuocKB']:9.1f} KB")
    with open(os.path.join(out_dir, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1, default=str)
    print("Đã ghi", os.path.join(out_dir, "meta.json"))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
