# -*- coding: utf-8 -*-
"""
Lược đồ CSDL Quy hoạch chung cấp xã - tổ chức theo loại bản đồ
(mẫu: hồ sơ QHC xã Vật Lại, TP Hà Nội đến năm 2045; danh mục bản vẽ theo
khoản 4 Điều 12 Thông tư 16/2025/TT-BXD, sửa đổi bởi Thông tư 43/2025/TT-BXD).

Quy ước kế thừa từ Thông tư 04/2023/TT-BKHĐT (Phụ lục I) và Thông tư 22/2026/TT-BTC:
 - Tên trường kiểu camelCase không dấu (maDoiTuong, ten, dienTich, qhDau, qhCuoi, nguon...).
 - Mã đối tượng 6 phần: cấp QH + mã QH + lĩnh vực + H/Q/K + mã lớp + số thứ tự 8 chữ số.
 - Phân loại theo tính kế thừa 4 giá trị cho đối tượng quy hoạch.
 - Hệ quy chiếu VN-2000, kinh tuyến trục địa phương, múi chiếu 3 độ.

File này là nguồn duy nhất: Excel mô tả và script tạo .gdb đều đọc từ đây.
"""

GDB_NAME_PATTERN = "QHC_<maXa>_<namPheDuyet>.gdb"   # ví dụ QHC_00000_2026.gdb (thay 00000 bằng mã ĐVHC xã)

# ---------------------------------------------------------------- Hệ tọa độ
# VN-2000 / TM-3, kinh tuyến trục 105°00' (TP Hà Nội), k0 = 0.9999, múi chiếu 3°
# Hệ địa lý VN-2000 = EPSG:4756; EPSG chưa có mã chiếu TM-3 105-00 nên khai báo tham số.
SRS_GEOG_EPSG = 4756
SRS_CENTRAL_MERIDIAN = 105.0      # đổi theo tỉnh (QĐ 05/2007/QĐ-BTNMT), Hà Nội = 105°00'
SRS_SCALE = 0.9999
SRS_FALSE_EASTING = 500000.0
SRS_TOWGS84 = (-191.90441429, -39.30318279, -111.45032835, 0.00928836, -0.01975479, 0.00427372, 0.252906278)
SRS_WKT_NAME = "VN_2000_TM3_KTT_105_HaNoi"
SRS_NAME = "VN-2000 / TM-3 KTT 105°00' (Hà Nội)"

# ---------------------------------------------------------------- Mã lĩnh vực (TT04 PL I mục 1.1.3)
LINH_VUC = {
    "K": "Kinh tế - xã hội", "L": "Xây dựng", "M": "Công thương", "N": "Nông nghiệp",
    "P": "Tài nguyên và môi trường", "Q": "Văn hóa, thể thao và du lịch", "R": "Giao thông vận tải",
    "S": "Thông tin và truyền thông", "U": "Y tế", "V": "Giáo dục và đào tạo", "Y": "Quốc phòng, an ninh",
    "Z": "Lĩnh vực khác",
}

# ---------------------------------------------------------------- Miền giá trị (domain)
# (tên, mô tả, kiểu trường, [(mã, nhãn), ...])
DOMAINS = [
    ("DM_BanVe", "Ký hiệu bản vẽ trong hồ sơ QHC xã", "TEXT", [
        ("NEN", "Dữ liệu nền dùng chung"),
        ("QH-01", "Sơ đồ vị trí và liên hệ vùng"),
        ("QH-2.1", "Bản đồ hiện trạng điều kiện tự nhiên"),
        ("QH-2.2", "Bản đồ hiện trạng phân bố dân cư và sử dụng đất"),
        ("QH-2.3", "Bản đồ hiện trạng hệ thống hạ tầng xã hội"),
        ("QH-2.4", "Bản đồ hiện trạng hệ thống hạ tầng kỹ thuật"),
        ("QH-03", "Bản đồ định hướng phát triển không gian"),
        ("QH-4.1", "Bản đồ định hướng cao độ nền"),
        ("QH-4.2", "Bản đồ định hướng giao thông"),
        ("QH-4.3", "Bản đồ định hướng hệ thống điện, cung cấp năng lượng"),
        ("QH-4.4", "Bản đồ định hướng cấp nước"),
        ("QH-4.5", "Bản đồ định hướng thoát nước và xử lý nước thải"),
        ("QH-4.6", "Bản đồ định hướng quản lý chất thải rắn và nghĩa trang"),
        ("QH-4.7", "Bản đồ định hướng hạ tầng viễn thông thụ động"),
        ("QH-05", "Bản đồ sử dụng đất quy hoạch theo các giai đoạn"),
    ]),
    ("DM_PhanLoaiDuLieu", "Phân loại hiện trạng - quy hoạch (TT04 PL I 1.1.4)", "TEXT", [
        ("H", "Dữ liệu mô tả hiện trạng"), ("Q", "Dữ liệu mô tả định hướng quy hoạch"), ("K", "Dữ liệu khác"),
    ]),
    ("DM_KeThua", "Phân loại theo tính kế thừa (TT04 PL I)", "SHORT", [
        (1, "Hiện trạng được giữ nguyên trong quy hoạch"),
        (2, "Hiện trạng được nâng cấp, điều chỉnh trong quy hoạch"),
        (3, "Được xác định mới trong quy hoạch"),
        (4, "Hiện trạng không đưa vào quy hoạch"),
    ]),
    ("DM_GiaiDoan", "Giai đoạn quy hoạch (Điều 1 khoản 1 dự thảo QĐ: ngắn hạn đến 2035, dài hạn đến 2045)", "TEXT", [
        ("HT2025", "Hiện trạng năm 2025"),
        ("GD2035", "Ngắn hạn, đến năm 2035"),
        ("GD2045", "Dài hạn, đến năm 2045"),
    ]),
    ("DM_NhomDat", "Nhóm đất trong bảng tổng hợp QH sử dụng đất (dự thảo QĐ mục 5.3)", "TEXT", [
        ("NNP", "1. Đất nông nghiệp"), ("NNP_SX", "1.1 Đất sản xuất nông nghiệp"), ("NNP_LN", "1.2 Đất lâm nghiệp"),
        ("NNP_TS", "1.3 Đất nuôi trồng thủy sản"), ("NNP_LM", "1.4 Đất làm muối"), ("NNP_K", "1.5 Đất nông nghiệp khác"),
        ("PNN", "2. Đất xây dựng"), ("PNN_O", "2.1 Đất ở"), ("PNN_CC", "2.2 Đất công cộng"),
        ("PNN_CX", "2.3 Đất cây xanh, thể dục, thể thao"), ("PNN_TG", "2.4 Đất tôn giáo, danh lam thắng cảnh, di tích, đình đền"),
        ("PNN_CN", "2.5 Đất công nghiệp, tiểu thủ công nghiệp và làng nghề"), ("PNN_KS", "2.6 Đất khoáng sản và sản xuất vật liệu xây dựng"),
        ("PNN_K", "2.7 Đất xây dựng các chức năng khác"), ("PNN_HT", "2.8 Đất hạ tầng kỹ thuật"),
        ("PNN_HT_GT", "2.8.1 Đất giao thông"), ("PNN_HT_CTR", "2.8.2 Đất xử lý chất thải rắn"),
        ("PNN_HT_NT", "2.8.3 Đất nghĩa trang, nghĩa địa"), ("PNN_HT_K", "2.8.4 Đất hạ tầng kỹ thuật khác"),
        ("PNN_SX", "2.9 Đất hạ tầng phục vụ sản xuất"), ("PNN_QPAN", "2.10 Đất quốc phòng, an ninh"),
        ("KHAC", "3. Đất khác"), ("KHAC_MN", "3.1 Đất sông ngòi, kênh rạch, suối và mặt nước chuyên dùng"),
        ("KHAC_CSD", "3.2 Đất chưa sử dụng"),
    ]),
    ("DM_LoaiDat", "Mã loại đất theo bảng tổng hợp QH sử dụng đất của dự thảo QĐ phê duyệt QHC xã Vật Lại; nhãn có dấu (*) cần xác nhận theo chú giải bản vẽ", "TEXT", [
        ("LUA", "Đất trồng lúa"), ("HNK", "Đất trồng cây hằng năm khác"), ("LCN", "Đất trồng cây lâu năm (*)"),
        ("RDD", "Đất rừng đặc dụng"), ("RPH", "Đất rừng phòng hộ"), ("RSX", "Đất rừng sản xuất"),
        ("NTS", "Đất nuôi trồng thủy sản"), ("LMU", "Đất làm muối"), ("NKH", "Đất nông nghiệp khác"),
        ("CNT", "Đất chăn nuôi tập trung (*)"),
        ("ONT", "Đất ở tại nông thôn"),
        ("TSC", "Đất xây dựng trụ sở cơ quan"), ("DYT", "Đất xây dựng cơ sở y tế"), ("DGD", "Đất xây dựng cơ sở giáo dục và đào tạo"),
        ("DVH", "Đất xây dựng cơ sở văn hóa"), ("DCH", "Đất chợ"), ("DBV", "Đất công trình bưu chính, viễn thông"),
        ("DTT", "Đất xây dựng cơ sở thể dục, thể thao"), ("DKV", "Đất khu vui chơi, giải trí công cộng, cây xanh"),
        ("DDD", "Đất có di tích lịch sử - văn hóa, danh lam thắng cảnh"), ("TON", "Đất tôn giáo"), ("TIN", "Đất tín ngưỡng"),
        ("SKK", "Đất khu công nghiệp"), ("SKN", "Đất cụm công nghiệp"), ("SKC", "Đất cơ sở sản xuất phi nông nghiệp"),
        ("SKS", "Đất sử dụng cho hoạt động khoáng sản, sản xuất vật liệu xây dựng"),
        ("DKH", "Đất xây dựng cơ sở khoa học và công nghệ"), ("DXH", "Đất xây dựng cơ sở dịch vụ xã hội"),
        ("DNG", "Đất xây dựng cơ sở ngoại giao"), ("TMD", "Đất thương mại, dịch vụ"), ("DSK", "Đất xây dựng công trình sự nghiệp khác"),
        ("DGT", "Đất giao thông"), ("DRA", "Đất xử lý chất thải rắn"), ("NTD", "Đất nghĩa trang, nghĩa địa"),
        ("DNL", "Đất công trình năng lượng"), ("DCT", "Đất công trình cấp, thoát nước (*)"),
        ("DPC", "Đất công trình phòng, chống thiên tai (*)"), ("DMT", "Đất công trình bảo vệ môi trường (*)"),
        ("DKT", "Đất công trình khí tượng thủy văn (*)"), ("SCT", "Đất công trình hạ tầng kỹ thuật khác (*)"),
        ("DTL", "Đất công trình thủy lợi"), ("PNK", "Đất phi nông nghiệp khác"),
        ("CQP", "Đất quốc phòng"), ("CAN", "Đất an ninh"),
        ("MNC", "Đất có mặt nước chuyên dùng"), ("SON", "Đất sông, ngòi, kênh, rạch, suối"), ("CSD", "Đất chưa sử dụng"),
    ]),
    ("DM_PhanVung", "Phân vùng phát triển (dự thảo QĐ mục 5.1)", "TEXT", [
        ("PV_BAC", "Phân vùng phía Bắc quốc lộ 32"), ("PV_TN", "Phân vùng phía Tây Nam"), ("PV_ST", "Phân vùng sinh thái"),
    ]),
    ("DM_LoaiTruc", "Trục liên kết không gian (dự thảo QĐ mục 5.2: 4 trục ngang, 6 trục dọc)", "TEXT", [
        ("DONG_TAY", "Trục liên kết Đông - Tây"), ("BAC_NAM", "Trục liên kết Bắc - Nam"), ("CANH_QUAN", "Hành lang cảnh quan, sinh thái"),
    ]),
    ("DM_CapDuong", "Cấp/loại đường", "TEXT", [
        ("QL", "Quốc lộ"), ("DT", "Đường tỉnh / đường thành phố"), ("DLX", "Đường liên xã"), ("DX", "Đường trục xã"),
        ("DTH", "Đường thôn, xóm"), ("DND", "Đường trục chính nội đồng"), ("DCD", "Đường chuyên dùng"),
        ("DBT", "Đường bao thôn"), ("DS", "Đường sắt"), ("DTND", "Đường thủy nội địa"),
    ]),
    ("DM_LoaiCongTrinhHTXH", "Loại công trình hạ tầng xã hội", "TEXT", [
        ("TS", "Trụ sở cơ quan, tổ chức"), ("GD_MN", "Trường mầm non"), ("GD_TH", "Trường tiểu học"),
        ("GD_THCS", "Trường trung học cơ sở"), ("GD_THPT", "Trường trung học phổ thông"), ("GD_K", "Cơ sở giáo dục khác"),
        ("YT", "Trạm y tế, cơ sở y tế"), ("VH", "Nhà văn hóa, điểm sinh hoạt cộng đồng"), ("TDTT", "Sân, công trình thể dục thể thao"),
        ("CHO", "Chợ"), ("TMDV", "Thương mại, dịch vụ"), ("TON", "Cơ sở tôn giáo (chùa, nhà thờ)"),
        ("TIN", "Cơ sở tín ngưỡng (đình, đền, miếu)"), ("DT", "Di tích được xếp hạng"), ("XH", "Cơ sở trợ giúp xã hội"),
    ]),
    ("DM_LoaiThuyVan", "Loại đối tượng thủy văn", "TEXT", [
        ("SONG", "Sông"), ("KENH", "Kênh"), ("MUONG", "Mương"), ("SUOI", "Suối"), ("AO", "Ao"), ("HO", "Hồ"), ("DAM", "Đầm"),
    ]),
    ("DM_LoaiCTGiaoThong", "Loại công trình giao thông", "TEXT", [
        ("CAU", "Cầu"), ("CONG", "Cống qua đường"), ("NUT", "Nút giao"), ("BX", "Bến xe"), ("BD", "Bãi đỗ xe"),
        ("BEN", "Bến thủy nội địa"), ("TDX", "Điểm dừng xe buýt"),
    ]),
    ("DM_LoaiCTThuyLoi", "Loại công trình thủy lợi, phòng chống thiên tai", "TEXT", [
        ("TB_TUOI", "Trạm bơm tưới"), ("TB_TIEU", "Trạm bơm tiêu"), ("CONG", "Cống"), ("DAP", "Đập"), ("TRAN", "Tràn"),
        ("DE", "Đê"), ("KE", "Kè"),
    ]),
    ("DM_LoaiCTDien", "Loại công trình điện, năng lượng", "TEXT", [
        ("TBA", "Trạm biến áp"), ("NMD", "Nhà máy điện"), ("NLTT", "Năng lượng tái tạo (mặt trời, sinh khối...)"),
        ("CXD", "Cửa hàng xăng dầu"), ("KHI", "Trạm cấp khí đốt"),
    ]),
    ("DM_CapDienAp", "Cấp điện áp (kV)", "TEXT", [
        ("500", "500 kV"), ("220", "220 kV"), ("110", "110 kV"), ("35", "35 kV"), ("22", "22 kV"), ("10", "10 kV"), ("0.4", "0,4 kV"),
    ]),
    ("DM_LoaiCTCapNuoc", "Loại công trình cấp nước", "TEXT", [
        ("NMN", "Nhà máy nước"), ("TTA", "Trạm tăng áp"), ("BC", "Bể chứa, tháp nước"), ("GK", "Giếng khoan, công trình khai thác"),
        ("DLN", "Điểm đấu nối"),
    ]),
    ("DM_LoaiCTThoatNuoc", "Loại công trình thoát nước, xử lý nước thải", "TEXT", [
        ("XLNT", "Trạm xử lý nước thải"), ("TB", "Trạm bơm thoát nước"), ("CX", "Cửa xả"), ("HDH", "Hồ điều hòa"),
    ]),
    ("DM_LoaiThoatNuoc", "Loại tuyến thoát nước", "TEXT", [
        ("MUA", "Thoát nước mưa"), ("THAI", "Thoát nước thải"), ("CHUNG", "Thoát nước chung"),
    ]),
    ("DM_LoaiCTCTR", "Loại công trình quản lý chất thải rắn", "TEXT", [
        ("DTK", "Điểm tập kết"), ("TTC", "Trạm trung chuyển"), ("KXL", "Khu xử lý chất thải rắn"),
    ]),
    ("DM_HinhThucTangNghia", "Hình thức táng / loại nghĩa trang", "TEXT", [
        ("HUNG", "Hung táng"), ("CAT", "Cát táng"), ("HOA", "Hỏa táng / lưu tro"), ("HH", "Hỗn hợp"),
    ]),
    ("DM_LoaiCTVienThong", "Loại công trình viễn thông thụ động", "TEXT", [
        ("BTS", "Cột ăng ten, trạm BTS"), ("BC", "Điểm phục vụ bưu chính"), ("TC", "Tủ cáp, tủ phối quang"),
        ("HG", "Hố ga, bể cáp"), ("TTDL", "Trung tâm dữ liệu, nhà trạm"),
    ]),
    ("DM_PhanKhuChucNang", "Loại khu chức năng trong định hướng không gian", "TEXT", [
        ("TTX", "Trung tâm xã"), ("DCNT", "Khu dân cư nông thôn hiện hữu"), ("DCM", "Khu dân cư mới"),
        ("CCN", "Cụm công nghiệp"), ("TMDV", "Khu thương mại, dịch vụ"), ("NNCNC", "Khu nông nghiệp ứng dụng công nghệ cao"),
        ("SXNN", "Vùng sản xuất nông nghiệp"), ("DLST", "Khu du lịch, sinh thái"), ("BT", "Khu bảo tồn, di tích"),
        ("CX", "Khu cây xanh, mặt nước"), ("DTR", "Khu dự trữ phát triển"), ("ANQP", "Khu an ninh, quốc phòng"),
        ("VLXD", "Khu tập kết, trung chuyển vật liệu xây dựng"), ("GMTT", "Khu giết mổ tập trung"),
        ("NDST", "Khu nghỉ dưỡng sinh thái"), ("CVNT", "Công viên nghĩa trang"), ("CVDS", "Công viên di sản"),
    ]),
]

# ---------------------------------------------------------------- Trường dùng chung
# (tên, bí danh, kiểu, độ dài, yêu cầu, domain, mô tả)
F_COMMON = [
    ("maDoiTuong", "Mã đối tượng", "TEXT", 50, "Bắt buộc", None, "Khóa chính, duy nhất trong CSDL; theo quy tắc mã 6 phần"),
    ("ten", "Tên", "TEXT", 250, "Có thể null", None, "Tên đối tượng (theo nhãn trên bản vẽ)"),
    ("maBanVe", "Ký hiệu bản vẽ", "TEXT", 10, "Bắt buộc", "DM_BanVe", "Bản vẽ thể hiện đối tượng"),
    ("phanLoai", "Phân loại hiện trạng/quy hoạch", "TEXT", 1, "Bắt buộc", "DM_PhanLoaiDuLieu", "H hoặc Q"),
    ("maThon", "Mã thôn", "TEXT", 20, "Có thể null", None, "Tham chiếu bảng DM_Thon"),
]
F_HT = [
    ("namHienTrang", "Năm hiện trạng", "SHORT", None, "Bắt buộc", None, "Năm số liệu hiện trạng"),
]
F_QH = [
    ("phanLoaiKeThua", "Phân loại theo tính kế thừa", "SHORT", None, "Bắt buộc", "DM_KeThua", "1-4 theo TT04"),
    ("giaiDoan", "Giai đoạn quy hoạch", "TEXT", 10, "Có thể null", "DM_GiaiDoan", "Giai đoạn thực hiện"),
    ("qhDau", "Thời kỳ quy hoạch - bắt đầu", "DATE", None, "Bắt buộc", None, "Ngày quyết định phê duyệt"),
    ("qhCuoi", "Thời kỳ quy hoạch - kết thúc", "DATE", None, "Bắt buộc", None, "Ngày cuối thời kỳ quy hoạch"),
]
F_END = [
    ("nguon", "Nguồn", "TEXT", 250, "Có thể null", None, "Nguồn gốc dữ liệu (bản vẽ, QĐ, khảo sát)"),
    ("ghiChu", "Ghi chú", "TEXT", 250, "Có thể null", None, ""),
]
F_AREA = ("dienTich", "Diện tích (ha)", "DOUBLE", None, "Bắt buộc", None, "Tính từ hình học, đơn vị ha")
F_LEN = ("chieuDai", "Chiều dài (m)", "DOUBLE", None, "Có thể null", None, "Tính từ hình học, đơn vị m")


def T(n, a, l=100, r="Có thể null", d=None, m=""): return (n, a, "TEXT", l, r, d, m)
def D(n, a, r="Có thể null", m=""): return (n, a, "DOUBLE", None, r, None, m)
def S(n, a, r="Có thể null", m=""): return (n, a, "SHORT", None, r, None, m)
def DT(n, a, r="Có thể null", m=""): return (n, a, "DATE", None, r, None, m)


# ---------------------------------------------------------------- Nhóm dữ liệu theo bản vẽ
# Mỗi dataset: (tên FD, mã bản vẽ, tên bản vẽ, tỷ lệ, [lớp...])
# Mỗi lớp: (tên lớp, bí danh, hình học, mã lớp 2 số, lĩnh vực, H/Q, [trường riêng], mô tả nội dung)
DATASETS = [
    ("FD_NEN_DuLieuNen", "NEN", "Dữ liệu nền dùng chung cho mọi bản vẽ", "1/10.000", [
        ("NEN_RanhGioiXa", "Ranh giới hành chính xã", "POLYGON", "01", "K", "H",
         [T("maXa", "Mã ĐVHC xã", 10, "Bắt buộc"), T("tenXa", "Tên xã", 100, "Bắt buộc"),
          T("maTinh", "Mã ĐVHC cấp tỉnh", 5, "Bắt buộc"), D("danSo", "Dân số (người)")],
         "Ranh giới địa giới hành chính xã sau sắp xếp ĐVHC 2025"),
        ("NEN_RanhGioiThon", "Ranh giới thôn", "POLYGON", "02", "K", "H",
         [T("tenThon", "Tên thôn", 100, "Bắt buộc"), D("danSo", "Dân số (người)"), D("soHo", "Số hộ")],
         "Ranh giới thôn, tổ dân phố"),
        ("NEN_PhamViLapQuyHoach", "Phạm vi, ranh giới lập quy hoạch", "POLYGON", "03", "L", "Q",
         [T("soQuyetDinh", "Số QĐ phê duyệt", 50), DT("ngayQuyetDinh", "Ngày QĐ phê duyệt")],
         "Ranh giới nghiên cứu/lập QHC xã"),
        ("NEN_DiaDanh", "Địa danh, cánh đồng", "POINT", "04", "K", "H",
         [T("loaiDiaDanh", "Loại địa danh", 50)],
         "Tên cánh đồng, gò, đồi, xứ đồng... (thuyết minh PL4 mục 3.4)"),
    ]),
    ("FD_QH01_LienHeVung", "QH-01", "Sơ đồ vị trí và liên hệ vùng", "Tỷ lệ thích hợp", [
        ("QH01_DonViHanhChinhVung", "Đơn vị hành chính vùng lân cận", "POLYGON", "05", "K", "H",
         [T("maDVHC", "Mã ĐVHC", 10), T("capDVHC", "Cấp ĐVHC", 20)], "Các xã/phường, tỉnh lân cận"),
        ("QH01_GiaoThongVung", "Giao thông kết nối vùng", "POLYLINE", "06", "R", "Q",
         [T("capDuong", "Cấp đường", 10, "Bắt buộc", "DM_CapDuong"), T("tenTuyen", "Tên tuyến", 100)],
         "Quốc lộ, đường tỉnh, vành đai, đường sắt, đường thủy kết nối"),
        ("QH01_TrungTamVung", "Đô thị, trung tâm, đầu mối vùng", "POINT", "07", "L", "Q",
         [T("loaiTrungTam", "Loại trung tâm", 100)], "Đô thị, trung tâm, KCN, đầu mối có liên hệ với xã"),
        ("QH01_KhuChucNangVung", "Khu chức năng cấp vùng", "POLYGON", "08", "L", "Q",
         [T("loaiKhu", "Loại khu", 100)], "Khu, cụm công nghiệp, du lịch, bảo tồn cấp vùng tác động tới xã"),
    ]),
    ("FD_QH21_HTDieuKienTuNhien", "QH-2.1", "Bản đồ hiện trạng điều kiện tự nhiên", "1/10.000", [
        ("QH21_DiemCaoDo", "Điểm cao độ tự nhiên", "POINT", "09", "P", "H",
         [D("caoDo", "Cao độ (m)", "Bắt buộc")], "Điểm độ cao hiện trạng, hệ cao độ quốc gia"),
        ("QH21_DuongBinhDo", "Đường bình độ", "POLYLINE", "10", "P", "H",
         [D("caoDo", "Cao độ (m)", "Bắt buộc")], "Đường đồng mức địa hình"),
        ("QH21_ThuyVanVung", "Mặt nước sông, hồ, ao", "POLYGON", "11", "P", "H",
         [T("loaiThuyVan", "Loại thủy văn", 10, "Bắt buộc", "DM_LoaiThuyVan")], "Sông, hồ, ao, đầm dạng vùng"),
        ("QH21_ThuyVanTuyen", "Sông, kênh, mương dạng tuyến", "POLYLINE", "12", "P", "H",
         [T("loaiThuyVan", "Loại thủy văn", 10, "Bắt buộc", "DM_LoaiThuyVan"), D("beRong", "Bề rộng (m)")],
         "Kênh, mương, suối dạng đường"),
        ("QH21_VungThienTai", "Vùng ngập úng, rủi ro thiên tai", "POLYGON", "13", "P", "H",
         [T("loaiThienTai", "Loại thiên tai", 100), D("doSauNgap", "Độ sâu ngập (m)"), T("tanSuat", "Tần suất", 50)],
         "Vùng ngập lụt, sạt lở, lũ quét"),
        ("QH21_DanhGiaDatXayDung", "Phân vùng đánh giá đất xây dựng", "POLYGON", "14", "L", "H",
         [T("mucDoThuanLoi", "Mức độ thuận lợi", 50, "Bắt buộc")], "Thuận lợi / ít thuận lợi / không thuận lợi"),
    ]),
    ("FD_QH22_HTDanCuSuDungDat", "QH-2.2", "Bản đồ hiện trạng phân bố dân cư và sử dụng đất", "1/10.000", [
        ("QH22_SuDungDat", "Hiện trạng sử dụng đất", "POLYGON", "15", "P", "H",
         [T("maLoaiDat", "Mã loại đất hiện trạng", 10, "Bắt buộc", "DM_LoaiDat"), T("maNhomDat", "Nhóm đất", 12, "Bắt buộc", "DM_NhomDat"),
          T("maKhuDat", "Mã khu đất", 20)],
         "Khoanh đất hiện trạng theo bảng ký hiệu loại đất"),
        ("QH22_KhuDanCu", "Khu, điểm dân cư hiện trạng", "POLYGON", "16", "L", "H",
         [D("danSo", "Dân số (người)"), D("soHo", "Số hộ"), D("matDoXayDung", "Mật độ xây dựng (%)")],
         "Khu dân cư tập trung, xóm"),
        ("QH22_CongTrinhSanXuat", "Cơ sở sản xuất, làng nghề", "POINT", "17", "M", "H",
         [T("linhVucSX", "Lĩnh vực sản xuất", 100), T("quyMo", "Quy mô", 100)], "Cơ sở SX, làng nghề hiện trạng"),
    ]),
    ("FD_QH23_HTHaTangXaHoi", "QH-2.3", "Bản đồ hiện trạng hệ thống hạ tầng xã hội", "1/10.000", [
        ("QH23_CongTrinhHTXH", "Công trình hạ tầng xã hội hiện trạng", "POINT", "18", "L", "H",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCongTrinhHTXH"),
          D("dienTichDat", "Diện tích đất (m²)"), S("tangCao", "Tầng cao"), T("capCongTrinh", "Cấp/chuẩn", 50),
          T("tinhTrang", "Tình trạng", 100)],
         "Trụ sở, trường học, y tế, văn hóa, TDTT, chợ, tôn giáo - tín ngưỡng, di tích"),
        ("QH23_KhuonVienHTXH", "Khuôn viên công trình HTXH hiện trạng", "POLYGON", "19", "L", "H",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCongTrinhHTXH")],
         "Ranh giới khuôn viên khi thể hiện được ở tỷ lệ bản vẽ"),
    ]),
    ("FD_QH24_HTHaTangKyThuat", "QH-2.4", "Bản đồ hiện trạng hệ thống hạ tầng kỹ thuật", "1/10.000", [
        ("QH24_GiaoThongTuyen", "Tuyến giao thông hiện trạng", "POLYLINE", "20", "R", "H",
         [T("capDuong", "Cấp đường", 10, "Bắt buộc", "DM_CapDuong"), D("beRongMat", "Bề rộng mặt (m)"),
          D("beRongNen", "Bề rộng nền (m)"), T("ketCau", "Kết cấu mặt", 50)], "Đường giao thông"),
        ("QH24_GiaoThongCongTrinh", "Công trình giao thông hiện trạng", "POINT", "21", "R", "H",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCTGiaoThong"), T("taiTrong", "Tải trọng", 50)],
         "Cầu, cống, bến, bãi đỗ"),
        ("QH24_ThuyLoiCongTrinh", "Công trình thủy lợi hiện trạng", "POINT", "22", "N", "H",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCTThuyLoi"), T("congSuat", "Công suất/quy mô", 100)],
         "Trạm bơm, cống, đập, tràn"),
        ("QH24_DeKe", "Đê, kè hiện trạng", "POLYLINE", "23", "N", "H",
         [T("loaiCongTrinh", "Loại", 10, "Bắt buộc", "DM_LoaiCTThuyLoi"), T("capDe", "Cấp đê", 10), D("caoTrinh", "Cao trình (m)")],
         "Tuyến đê, kè"),
        ("QH24_DienCongTrinh", "Công trình điện, năng lượng hiện trạng", "POINT", "24", "M", "H",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCTDien"), T("capDienAp", "Cấp điện áp", 5, d="DM_CapDienAp"),
          D("congSuat", "Công suất (kVA/MW)")], "Trạm biến áp, nguồn điện, cửa hàng xăng dầu"),
        ("QH24_DienTuyen", "Tuyến điện hiện trạng", "POLYLINE", "25", "M", "H",
         [T("capDienAp", "Cấp điện áp", 5, "Bắt buộc", "DM_CapDienAp"), T("loaiTuyen", "Đi nổi/ngầm", 10)], "Đường dây trung, cao thế"),
        ("QH24_CapNuocCongTrinh", "Công trình cấp nước hiện trạng", "POINT", "26", "P", "H",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCTCapNuoc"), D("congSuat", "Công suất (m³/ng.đ)")],
         "Nhà máy nước, trạm, giếng"),
        ("QH24_CapNuocTuyen", "Tuyến ống cấp nước hiện trạng", "POLYLINE", "27", "P", "H",
         [D("duongKinh", "Đường kính (mm)"), T("vatLieu", "Vật liệu", 50)], "Tuyến ống truyền dẫn, phân phối"),
        ("QH24_ThoatNuocTuyen", "Tuyến thoát nước hiện trạng", "POLYLINE", "28", "P", "H",
         [T("loaiThoatNuoc", "Loại thoát nước", 10, "Bắt buộc", "DM_LoaiThoatNuoc"), T("kichThuoc", "Kích thước (mm)", 50)],
         "Cống, rãnh thoát nước"),
        ("QH24_ThoatNuocCongTrinh", "Công trình thoát nước, XLNT hiện trạng", "POINT", "29", "P", "H",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCTThoatNuoc"), D("congSuat", "Công suất (m³/ng.đ)")],
         "Trạm XLNT, trạm bơm, cửa xả"),
        ("QH24_CTRNghiaTrang", "Điểm CTR, nghĩa trang hiện trạng", "POLYGON", "30", "P", "H",
         [T("loaiCongTrinh", "Loại (CTR/nghĩa trang)", 10, "Bắt buộc"), T("hinhThucTang", "Hình thức táng", 10, d="DM_HinhThucTangNghia")],
         "Nghĩa trang, nghĩa địa, điểm tập kết CTR"),
        ("QH24_VienThongCongTrinh", "Công trình viễn thông hiện trạng", "POINT", "31", "S", "H",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCTVienThong"), T("donViQuanLy", "Đơn vị quản lý", 100)],
         "Trạm BTS, bưu cục, tủ cáp"),
    ]),
    ("FD_QH03_DHKhongGian", "QH-03", "Bản đồ định hướng phát triển không gian", "1/10.000", [
        ("QH03_PhanVungPhatTrien", "Phân vùng phát triển", "POLYGON", "58", "L", "Q",
         [T("maPhanVung", "Mã phân vùng", 10, "Bắt buộc", "DM_PhanVung"), T("dinhHuong", "Định hướng phát triển", 1000)],
         "03 phân vùng: phía Bắc QL32, phía Tây Nam, vùng sinh thái"),
        ("QH03_PhanKhuChucNang", "Phân khu, vùng chức năng", "POLYGON", "32", "L", "Q",
         [T("loaiKhu", "Loại khu chức năng", 10, "Bắt buộc", "DM_PhanKhuChucNang"), T("maPhanVung", "Phân vùng", 10, d="DM_PhanVung"),
          D("quyMo", "Quy mô theo QĐ (ha)"), T("dinhHuong", "Định hướng phát triển", 1000)],
         "Trung tâm xã, khu dân cư, CCN, TMDV, nông nghiệp CNC, du lịch, bảo tồn, dự trữ"),
        ("QH03_TrucHanhLang", "Trục không gian, hành lang cảnh quan", "POLYLINE", "33", "L", "Q",
         [T("loaiTruc", "Loại trục/hành lang", 10, "Bắt buộc", "DM_LoaiTruc"), T("dinhHuong", "Định hướng", 1000)], "Trục cảnh quan, hành lang xanh, kết nối"),
        ("QH03_DiemNhan", "Điểm nhấn, công trình chủ đạo", "POINT", "34", "L", "Q",
         [T("loaiDiemNhan", "Loại điểm nhấn", 100)], "Công trình, không gian điểm nhấn"),
        ("QH03_KhuVucKiemSoat", "Khu vực bảo tồn, kiểm soát phát triển", "POLYGON", "35", "L", "Q",
         [T("noiDungKiemSoat", "Nội dung kiểm soát", 1000)], "Vùng bảo vệ di tích, hành lang bảo vệ, khu hạn chế"),
        ("QH03_CongTrinhHTXH", "Công trình hạ tầng xã hội định hướng", "POINT", "36", "L", "Q",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCongTrinhHTXH"), D("dienTichDat", "Diện tích đất (m²)"),
          D("quyMo", "Quy mô (học sinh/giường/chỗ...)")], "Mạng lưới HTXH theo quy hoạch"),
    ]),
    ("FD_QH41_DHCaoDoNen", "QH-4.1", "Bản đồ định hướng cao độ nền", "1/10.000", [
        ("QH41_CaoDoKhongChe", "Điểm cao độ nền khống chế", "POINT", "37", "L", "Q",
         [D("caoDoNen", "Cao độ nền thiết kế (m)", "Bắt buộc"), D("caoDoHienTrang", "Cao độ hiện trạng (m)")],
         "Cao độ tại nút giao, điểm khống chế"),
        ("QH41_PhanVungNen", "Phân vùng cao độ nền, lưu vực", "POLYGON", "38", "L", "Q",
         [D("caoDoMin", "Cao độ nền tối thiểu (m)"), D("caoDoMax", "Cao độ nền tối đa (m)"), T("giaiPhap", "Giải pháp san nền", 250)],
         "Khu vực tôn nền, giữ nguyên, lưu vực thoát nước chính"),
        ("QH41_PhongChongThienTai", "Công trình phòng chống thiên tai định hướng", "POLYLINE", "39", "N", "Q",
         [T("loaiCongTrinh", "Loại", 10, "Bắt buộc", "DM_LoaiCTThuyLoi"), D("caoTrinh", "Cao trình (m)")], "Đê, kè, tường chắn"),
    ]),
    ("FD_QH42_DHGiaoThong", "QH-4.2", "Bản đồ định hướng giao thông", "1/10.000", [
        ("QH42_GiaoThongTuyen", "Tuyến giao thông quy hoạch", "POLYLINE", "40", "R", "Q",
         [T("capDuong", "Cấp đường", 10, "Bắt buộc", "DM_CapDuong"), T("kyHieuMatCat", "Ký hiệu mặt cắt", 20),
          D("loGioi", "Lộ giới (m)"), D("beRongMat", "Bề rộng mặt (m)"), D("beRongHe", "Bề rộng hè/lề (m)"),
          T("diemDau", "Điểm đầu", 100), T("diemCuoi", "Điểm cuối", 100)], "Mạng lưới đường theo quy hoạch"),
        ("QH42_GiaoThongCongTrinh", "Công trình giao thông quy hoạch", "POINT", "41", "R", "Q",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCTGiaoThong"), D("quyMo", "Quy mô")],
         "Cầu, nút giao, bến xe, bãi đỗ xe"),
        ("QH42_BaiDoXe", "Bãi đỗ xe, đầu mối giao thông", "POLYGON", "42", "R", "Q",
         [D("sucChua", "Sức chứa (chỗ)")], "Khu đất bãi đỗ, bến xe"),
    ]),
    ("FD_QH43_DHDienNangLuong", "QH-4.3", "Bản đồ định hướng hệ thống điện, cung cấp năng lượng", "1/10.000", [
        ("QH43_DienCongTrinh", "Nguồn, trạm điện, năng lượng quy hoạch", "POINT", "43", "M", "Q",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCTDien"), T("capDienAp", "Cấp điện áp", 5, d="DM_CapDienAp"),
          D("congSuat", "Công suất (kVA/MW)")], "TBA, nguồn điện, NLTT, cấp xăng dầu, khí đốt"),
        ("QH43_DienTuyen", "Tuyến điện quy hoạch", "POLYLINE", "44", "M", "Q",
         [T("capDienAp", "Cấp điện áp", 5, "Bắt buộc", "DM_CapDienAp"), T("loaiTuyen", "Đi nổi/ngầm", 10),
          D("hanhLangAnToan", "Hành lang an toàn (m)")], "Tuyến cao thế, trung thế"),
    ]),
    ("FD_QH44_DHCapNuoc", "QH-4.4", "Bản đồ định hướng cấp nước", "1/10.000", [
        ("QH44_CapNuocCongTrinh", "Công trình cấp nước quy hoạch", "POINT", "45", "P", "Q",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCTCapNuoc"), D("congSuat", "Công suất (m³/ng.đ)")],
         "Nguồn, nhà máy, trạm tăng áp, điểm đấu nối"),
        ("QH44_CapNuocTuyen", "Tuyến ống cấp nước quy hoạch", "POLYLINE", "46", "P", "Q",
         [D("duongKinh", "Đường kính (mm)", "Bắt buộc"), T("capTuyen", "Cấp tuyến (truyền dẫn/phân phối)", 50)], "Mạng ống cấp nước"),
        ("QH44_VungCapNuoc", "Vùng phục vụ cấp nước", "POLYGON", "47", "P", "Q",
         [D("nhuCau", "Nhu cầu (m³/ng.đ)")], "Phân vùng cấp nước"),
    ]),
    ("FD_QH45_DHThoatNuoc", "QH-4.5", "Bản đồ định hướng thoát nước và xử lý nước thải", "1/10.000", [
        ("QH45_ThoatNuocTuyen", "Tuyến thoát nước quy hoạch", "POLYLINE", "48", "P", "Q",
         [T("loaiThoatNuoc", "Loại thoát nước", 10, "Bắt buộc", "DM_LoaiThoatNuoc"), T("kichThuoc", "Kích thước (mm)", 50),
          D("doDoc", "Độ dốc (%)")], "Cống, mương thoát nước mưa, nước thải"),
        ("QH45_ThoatNuocCongTrinh", "Công trình thoát nước, XLNT quy hoạch", "POINT", "49", "P", "Q",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCTThoatNuoc"), D("congSuat", "Công suất (m³/ng.đ)")],
         "Trạm XLNT, trạm bơm, cửa xả, hồ điều hòa"),
        ("QH45_LuuVucThoatNuoc", "Lưu vực thoát nước", "POLYGON", "50", "P", "Q",
         [T("huongThoat", "Hướng thoát", 100)], "Lưu vực thoát nước mưa / nước thải"),
    ]),
    ("FD_QH46_DHCTRNghiaTrang", "QH-4.6", "Bản đồ định hướng quản lý chất thải rắn và nghĩa trang", "1/10.000", [
        ("QH46_CTRCongTrinh", "Công trình quản lý CTR quy hoạch", "POINT", "51", "P", "Q",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCTCTR"), D("congSuat", "Công suất (tấn/ngày)")],
         "Điểm tập kết, trạm trung chuyển, khu xử lý"),
        ("QH46_NghiaTrang", "Nghĩa trang, nhà tang lễ quy hoạch", "POLYGON", "52", "P", "Q",
         [T("hinhThucTang", "Hình thức táng", 10, "Bắt buộc", "DM_HinhThucTangNghia"), D("khoangCachATMT", "Khoảng cách ATMT (m)")],
         "Nghĩa trang tập trung, đóng cửa, di dời"),
        ("QH46_VungThuGomCTR", "Vùng thu gom CTR", "POLYGON", "53", "P", "Q",
         [D("khoiLuong", "Khối lượng CTR (tấn/ngày)")], "Phân vùng thu gom"),
    ]),
    ("FD_QH47_DHVienThong", "QH-4.7", "Bản đồ định hướng hạ tầng viễn thông thụ động", "1/10.000", [
        ("QH47_VienThongCongTrinh", "Công trình viễn thông thụ động quy hoạch", "POINT", "54", "S", "Q",
         [T("loaiCongTrinh", "Loại công trình", 10, "Bắt buộc", "DM_LoaiCTVienThong"), D("doCao", "Chiều cao cột (m)")],
         "Cột ăng ten, nhà trạm, điểm bưu chính"),
        ("QH47_VienThongTuyen", "Tuyến cống, bể cáp viễn thông", "POLYLINE", "55", "S", "Q",
         [T("loaiTuyen", "Loại tuyến (ngầm/treo)", 20)], "Hạ tầng cống bể, cột treo cáp"),
    ]),
    ("FD_QH05_SDDGiaiDoan", "QH-05", "Bản đồ sử dụng đất quy hoạch theo các giai đoạn", "1/10.000", [
        ("QH05_KhuDatQuyHoach", "Ô/khu đất quy hoạch", "POLYGON", "56", "P", "Q",
         [T("maO", "Mã ô quy hoạch (H1...Hn)", 20, "Bắt buộc"), T("maLoaiDat", "Mã loại đất quy hoạch", 10, "Bắt buộc", "DM_LoaiDat"),
          T("maNhomDat", "Nhóm đất", 12, "Bắt buộc", "DM_NhomDat"), T("maLoaiDatHT", "Mã loại đất hiện trạng", 10, d="DM_LoaiDat"),
          D("matDoXayDung", "Mật độ xây dựng tối đa (%)"), S("tangCaoMax", "Tầng cao tối đa"),
          D("heSoSDD", "Hệ số sử dụng đất"), D("danSoDuKien", "Dân số dự kiến (người)")],
         "Ô/khu đất theo bản vẽ QH SDD (Vật Lại: 866 ô H1-H866); ô đổi chức năng giữa GD2035 và GD2045 thì tách bản ghi theo giaiDoan"),
        ("QH05_KhuPhatTrien", "Khu đất phát triển mới, dự án", "POLYGON", "57", "L", "Q",
         [T("loaiKhu", "Loại khu", 10, "Bắt buộc", "DM_PhanKhuChucNang"), T("tenDuAn", "Tên dự án", 250)],
         "CCN Đồng Giai 65 ha, CCN Đồng Pheo 62 ha, khu tập kết VLXD Bãi Già ~100 ha, khu NN CNC Thái Hòa 67 ha và Vật Lại 57 ha, khu giết mổ Chi Lai, khu dân cư mới, tái định cư, công viên di sản cây Đa Bác Hồ 35 ha"),
    ]),
]

# ---------------------------------------------------------------- Số liệu mẫu Vật Lại (dự thảo QĐ phê duyệt QHC xã Vật Lại đến năm 2045)
VATLAI_DOAN = dict(
    maDoAn="QHC-VATLAI-2045", tenDoAn="Quy hoạch chung xã Vật Lại, thành phố Hà Nội đến năm 2045",
    loaiQuyHoach="Quy hoạch chung xã", coQuanToChucLap="UBND xã Vật Lại", coQuanPheDuyet="UBND thành phố Hà Nội",
    soQuyetDinh="(dự thảo)", namCoSo=2025, namQuyHoach=2045, dienTichLapQH=5183.66, danSoDuBao=75000,
    tyLe="1/10.000", ghiChu="Sáp nhập 05 xã cũ Thái Hòa, Phú Sơn, Đồng Thái, Phú Châu, Vật Lại (NQ 1656/NQ-UBTVQH15)",
)
# (stt, maNhomDat, tên, mã loại đất, HT2025 ha, GD2045 ha)
VATLAI_CAN_BANG_DAT = [
    ("1", "NNP", "Đất nông nghiệp", "NNP", 3399.73, 2387.39),
    ("1.1", "NNP_SX", "Đất sản xuất nông nghiệp", "LUA; HNK; LCN", 3029.67, 2212.07),
    ("1.2", "NNP_LN", "Đất lâm nghiệp", "RDD; RPH; RSX", None, None),
    ("1.3", "NNP_TS", "Đất nuôi trồng thủy sản", "NTS", 195.98, 144.73),
    ("1.4", "NNP_LM", "Đất làm muối", "LMU", None, None),
    ("1.5", "NNP_K", "Đất nông nghiệp khác", "NKH; CNT", 174.08, 30.59),
    ("2", "PNN", "Đất xây dựng", "PNN", 1266.59, 2309.49),
    ("2.1", "PNN_O", "Đất ở", "ONT", 315.02, 379.00),
    ("2.2", "PNN_CC", "Đất công cộng", "TSC; DYT; DGD; DVH; DCH; DBV", 57.43, 89.19),
    ("2.3", "PNN_CX", "Đất cây xanh, thể dục, thể thao", "DTT; DKV", 11.59, 193.08),
    ("2.4", "PNN_TG", "Đất tôn giáo, danh lam thắng cảnh, di tích, đình đền", "DDD; TON; TIN", 20.51, 21.76),
    ("2.5", "PNN_CN", "Đất công nghiệp, tiểu thủ công nghiệp và làng nghề", "SKK; SKN; SKC", 6.11, 287.15),
    ("2.6", "PNN_KS", "Đất khoáng sản và sản xuất vật liệu xây dựng", "SKS", 2.77, 2.77),
    ("2.7", "PNN_K", "Đất xây dựng các chức năng khác", "DKH; DXH; DNG; TMD; DSK", 0.52, 49.18),
    ("2.8", "PNN_HT", "Đất hạ tầng kỹ thuật", "", 662.19, 1117.59),
    ("2.8.1", "PNN_HT_GT", "Đất giao thông", "DGT", 311.10, 456.02),
    ("2.8.2", "PNN_HT_CTR", "Đất xử lý chất thải rắn", "DRA", 0.46, 1.26),
    ("2.8.3", "PNN_HT_NT", "Đất nghĩa trang, nghĩa địa", "NTD", 335.23, 644.78),
    ("2.8.4", "PNN_HT_K", "Đất hạ tầng kỹ thuật khác", "DNL; DCT; DPC; DMT; DKT; SCT", 15.40, 15.53),
    ("2.9", "PNN_SX", "Đất hạ tầng phục vụ sản xuất", "DTL; PNK", 83.48, 58.79),
    ("2.10", "PNN_QPAN", "Đất quốc phòng, an ninh", "CQP; CAN", 106.99, 110.99),
    ("3", "KHAC", "Đất khác", "", 517.34, 486.78),
    ("3.1", "KHAC_MN", "Đất sông ngòi, kênh rạch, suối và mặt nước chuyên dùng", "MNC; SON", 517.33, 486.77),
    ("3.2", "KHAC_CSD", "Đất chưa sử dụng", "CSD", 0.01, 0.01),
]
VATLAI_TONG_DT = 5183.66

# ---------------------------------------------------------------- Bảng phi không gian
TABLES = [
    ("TT_ThongTinDoAn", "Thông tin đồ án quy hoạch", [
        T("maDoAn", "Mã đồ án", 50, "Bắt buộc"), T("tenDoAn", "Tên đồ án", 500, "Bắt buộc"),
        T("loaiQuyHoach", "Loại quy hoạch", 100, "Bắt buộc", m="Quy hoạch chung xã"),
        T("maXa", "Mã ĐVHC xã", 10, "Bắt buộc"), T("coQuanToChucLap", "Cơ quan tổ chức lập", 250),
        T("donViTuVan", "Đơn vị tư vấn", 250), T("coQuanPheDuyet", "Cơ quan phê duyệt", 250),
        T("soQuyetDinh", "Số QĐ phê duyệt", 50, "Bắt buộc"), DT("ngayQuyetDinh", "Ngày QĐ phê duyệt", "Bắt buộc"),
        S("namCoSo", "Năm hiện trạng"), S("namQuyHoach", "Năm quy hoạch", "Bắt buộc"), S("namTamNhin", "Năm tầm nhìn"),
        D("dienTichLapQH", "Diện tích lập QH (ha)"), D("danSoDuBao", "Dân số dự báo (người)"),
        T("heToaDo", "Hệ tọa độ", 100, "Bắt buộc"), T("tyLe", "Tỷ lệ bản đồ", 20), T("ghiChu", "Ghi chú", 500),
    ], "1 bản ghi cho mỗi đồ án (thông tin chung, phục vụ siêu dữ liệu)"),
    ("TT_DanhMucBanVe", "Danh mục bản vẽ", [
        T("maBanVe", "Ký hiệu bản vẽ", 10, "Bắt buộc", "DM_BanVe"), T("tenBanVe", "Tên bản vẽ", 250, "Bắt buộc"),
        T("tyLe", "Tỷ lệ", 30), T("featureDataset", "Feature dataset", 50, "Bắt buộc"),
        T("danhSachLop", "Danh sách lớp", 1000), T("tepBanVe", "Tệp bản vẽ gốc (PDF/DWG)", 250),
    ], "Liên kết bản vẽ trong hồ sơ với nhóm dữ liệu trong CSDL"),
    ("TT_CanBangDat", "Bảng cân bằng sử dụng đất theo giai đoạn", [
        T("stt", "STT trong bảng QĐ", 10, "Bắt buộc"), T("maNhomDat", "Nhóm đất", 12, "Bắt buộc", "DM_NhomDat"),
        T("tenNhomDat", "Mục đích sử dụng", 250, "Bắt buộc"), T("dsMaLoaiDat", "Các mã loại đất", 100),
        T("giaiDoan", "Giai đoạn", 10, "Bắt buộc", "DM_GiaiDoan"),
        D("dienTich", "Diện tích (ha)", "Bắt buộc"), D("tyLe", "Tỷ lệ (%)"), T("ghiChu", "Ghi chú", 250),
    ], "Đối chiếu với bảng cân bằng đất trong thuyết minh, QĐ phê duyệt"),
    ("TT_ChiTieuKTKT", "Chỉ tiêu kinh tế - kỹ thuật", [
        T("nhomChiTieu", "Nhóm chỉ tiêu", 100, "Bắt buộc"), T("tenChiTieu", "Tên chỉ tiêu", 250, "Bắt buộc"),
        T("donVi", "Đơn vị", 50), T("giaiDoan", "Giai đoạn", 10, d="DM_GiaiDoan"), D("giaTri", "Giá trị"),
    ], "Chỉ tiêu dân số, đất đai, hạ tầng theo thuyết minh"),
    ("DM_Thon", "Danh mục thôn", [
        T("maThon", "Mã thôn", 20, "Bắt buộc"), T("tenThon", "Tên thôn", 100, "Bắt buộc"), T("ghiChu", "Ghi chú", 250),
    ], "Danh mục thôn của xã, dùng cho trường maThon"),
    ("TT_SieuDuLieu", "Siêu dữ liệu lớp", [
        T("tenLop", "Tên lớp", 100, "Bắt buộc"), T("maBanVe", "Ký hiệu bản vẽ", 10, d="DM_BanVe"),
        T("moTa", "Mô tả", 1000), T("nguonDuLieu", "Nguồn dữ liệu", 250), T("phuongPhap", "Phương pháp thành lập", 250),
        DT("ngayCapNhat", "Ngày cập nhật", "Bắt buộc"), T("donViCapNhat", "Đơn vị cập nhật", 250),
        T("heToaDo", "Hệ tọa độ", 100), T("doChinhXac", "Độ chính xác", 100), T("mucDoCongKhai", "Mức độ công khai", 50),
    ], "Siêu dữ liệu theo lớp (TT04 Đ7; TT22 tương ứng)"),
]


def layer_fields(layer):
    """Danh sách trường đầy đủ của một lớp theo thứ tự lưu."""
    name, alias, geom, code, lv, hq, extra, desc = layer
    f = list(F_COMMON) + list(extra)
    f += F_HT if hq == "H" else F_QH
    if geom == "POLYGON":
        f.append(F_AREA)
    elif geom == "POLYLINE":
        f.append(F_LEN)
    f += F_END
    # khử trùng tên trường (trường riêng ưu tiên)
    seen, out = set(), []
    for x in f:
        if x[0] in seen:
            continue
        seen.add(x[0]); out.append(x)
    return out


def ma_doi_tuong_mau(layer, ma_xa="00000", stt=1):
    name, alias, geom, code, lv, hq, extra, desc = layer
    return f"X{ma_xa}{lv}{hq}{code}{stt:08d}"
