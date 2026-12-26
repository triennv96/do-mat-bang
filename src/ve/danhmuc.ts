// Danh mục đồ đặt vào phòng: điện, nước, kết cấu, nội thất, thiết bị, trang trí.
// Kích thước mặc định (mm) theo cỡ phổ biến ở VN; người dùng sửa được từng món.
import type { KieuDat, LoaiO } from './mohinh.ts';

export type NhomMon = 'dien' | 'nuoc' | 'ketCau' | 'noiThat' | 'thietBi' | 'trangTri';
export type Hinh =
  | 'diem' | 'den' | 'denRoi' | 'denHat' | 'denChum' | 'quat' | 'dieuHoa' | 'thoat' | 'binh' | 'hop'
  | 'cot' | 'dam' | 'cauThang' | 'giuong' | 'tap' | 'tu' | 'tuBep' | 'ban' | 'ghe' | 'sofa' | 'ke'
  | 'tuLanh' | 'bep' | 'mayGiat' | 'chau' | 'bonCau' | 'lavabo' | 'sen' | 'bonTam' | 'tivi'
  | 'rem' | 'tranh' | 'tham' | 'cay';

export interface Mon {
  k: string; ten: string; nhom: NhomMon;
  kieu: KieuDat | 'o';
  loaiO?: LoaiO;
  rong: number; sau: number; cao: number; cachSan: number;
  hinh: Hinh;
  ky?: string;              // chữ ký hiệu cho món dạng điểm
  tran?: boolean;           // treo trần: cách sàn = trần − cao
  hetTran?: boolean;        // cao hết trần (cột, rèm)
  gocTuong?: boolean;       // cột góc: tự hút về góc
  hetTuong?: boolean;       // dầm: dài hết tường
  co?: [string, number, number][];   // cỡ nhanh: [nhãn, rộng, sâu]
}

export const TEN_NHOM: Record<NhomMon, string> = {
  dien: 'Điện', nuoc: 'Nước', ketCau: 'Kết cấu', noiThat: 'Nội thất', thietBi: 'Thiết bị', trangTri: 'Trang trí',
};
export const BIEU_NHOM: Record<NhomMon, string> = { dien: '⚡', nuoc: '💧', ketCau: '▥', noiThat: '🛋', thietBi: '🧊', trangTri: '🖼' };

const m = (k: string, ten: string, nhom: NhomMon, kieu: Mon['kieu'], hinh: Hinh, rong: number, sau: number, cao: number, cachSan: number, them: Partial<Mon> = {}): Mon =>
  ({ k, ten, nhom, kieu, hinh, rong, sau, cao, cachSan, ...them });

export const DS_MON: Mon[] = [
  // Điện
  m('oDien', 'Ổ điện', 'dien', 'tuongDiem', 'diem', 86, 10, 86, 300, { ky: 'Ổ' }),
  m('congTac', 'Công tắc', 'dien', 'tuongDiem', 'diem', 86, 10, 86, 1200, { ky: 'S' }),
  m('tuDien', 'Tủ điện', 'dien', 'tuongRong', 'hop', 300, 100, 400, 1500, { ky: 'TĐ' }),
  m('oMang', 'Ổ mạng / TV', 'dien', 'tuongDiem', 'diem', 86, 10, 86, 300, { ky: 'TV' }),
  m('denTran', 'Đèn trần', 'dien', 'tuDo', 'den', 400, 400, 100, 0, { tran: true }),
  m('denRoi', 'Đèn rọi', 'dien', 'tuDo', 'denRoi', 100, 100, 80, 0, { tran: true }),
  m('denHat', 'Đèn hắt', 'dien', 'tuDo', 'denHat', 1200, 60, 40, 0, { tran: true }),
  m('denChum', 'Đèn chùm', 'dien', 'tuDo', 'denChum', 800, 800, 700, 0, { tran: true }),
  m('quatTran', 'Quạt trần', 'dien', 'tuDo', 'quat', 1300, 1300, 450, 0, { tran: true, co: [['1m2', 1200, 1200], ['1m3', 1300, 1300], ['1m5', 1500, 1500]] }),
  m('dieuHoa', 'Điều hoà', 'dien', 'tuongRong', 'dieuHoa', 900, 250, 300, 2200, { co: [['9000BTU', 800, 250], ['12000BTU', 900, 250], ['18000BTU', 1000, 280]] }),
  m('camera', 'Camera', 'dien', 'tuongDiem', 'diem', 100, 10, 100, 2500, { ky: 'CA' }),
  m('wifi', 'Wifi', 'dien', 'tuongDiem', 'diem', 100, 10, 100, 2200, { ky: 'W' }),
  m('chuong', 'Chuông cửa', 'dien', 'tuongDiem', 'diem', 86, 10, 86, 1400, { ky: 'CH' }),
  // Nước
  m('ongCap', 'Ống cấp', 'nuoc', 'tuongDiem', 'diem', 60, 10, 60, 500, { ky: 'C' }),
  m('ongThoat', 'Ống thoát', 'nuoc', 'tuDo', 'thoat', 110, 110, 0, 0),
  m('huMui', 'Lỗ hút mùi', 'nuoc', 'tuongDiem', 'diem', 120, 10, 120, 2400, { ky: 'HM' }),
  m('thoatSan', 'Thoát sàn', 'nuoc', 'tuDo', 'thoat', 150, 150, 0, 0),
  m('binhNL', 'Bình nóng lạnh', 'nuoc', 'tuongRong', 'binh', 450, 450, 700, 1800, { co: [['15L', 350, 350], ['20L', 450, 450], ['30L', 500, 500]] }),
  m('locNuoc', 'Máy lọc nước', 'nuoc', 'tuDo', 'hop', 300, 400, 1100, 0),
  // Kết cấu
  m('cuaDi', 'Cửa đi', 'ketCau', 'o', 'hop', 900, 0, 2100, 0, { loaiO: 'cuaDi' }),
  m('cuaSo', 'Cửa sổ', 'ketCau', 'o', 'hop', 1200, 0, 1200, 900, { loaiO: 'cuaSo' }),
  m('oThoang', 'Ô thoáng', 'ketCau', 'o', 'hop', 600, 0, 400, 2100, { loaiO: 'oThoang' }),
  m('oTrong', 'Ô trống (không cánh)', 'ketCau', 'o', 'hop', 1000, 0, 2400, 0, { loaiO: 'oTrong' }),
  m('cot', 'Cột', 'ketCau', 'tuongRong', 'cot', 220, 220, 0, 0, { hetTran: true, co: [['220', 220, 220], ['300', 300, 300], ['220×400', 400, 220]] }),
  m('cotGoc', 'Cột góc', 'ketCau', 'tuongRong', 'cot', 220, 220, 0, 0, { hetTran: true, gocTuong: true, co: [['220', 220, 220], ['300', 300, 300]] }),
  m('dam', 'Dầm', 'ketCau', 'tuongRong', 'dam', 3000, 220, 300, 0, { hetTuong: true, tran: true }),
  m('cauThang', 'Cầu thang', 'ketCau', 'tuDo', 'cauThang', 900, 3000, 0, 0, { hetTran: true, co: [['rộng 800', 800, 3000], ['rộng 900', 900, 3000], ['rộng 1000', 1000, 3300]] }),
  // Nội thất
  m('giuong', 'Giường', 'noiThat', 'tuDo', 'giuong', 1600, 2000, 450, 0, { co: [['1m2×2m', 1200, 2000], ['1m6×2m', 1600, 2000], ['1m8×2m', 1800, 2000], ['2m×2m2', 2000, 2200]] }),
  m('tap', 'Táp đầu giường', 'noiThat', 'tuDo', 'tap', 450, 400, 500, 0),
  m('tuAo', 'Tủ áo', 'noiThat', 'tuDo', 'tu', 1600, 600, 2400, 0, { co: [['1m2', 1200, 600], ['1m6', 1600, 600], ['2m', 2000, 600], ['2m4', 2400, 600]] }),
  m('tuBepDuoi', 'Tủ bếp dưới', 'noiThat', 'tuDo', 'tuBep', 2400, 600, 850, 0, { co: [['1m8', 1800, 600], ['2m4', 2400, 600], ['3m', 3000, 600]] }),
  m('boTuBep', 'Bộ tủ bếp', 'noiThat', 'tuDo', 'tuBep', 3000, 600, 2400, 0, { co: [['2m4', 2400, 600], ['3m', 3000, 600], ['3m6', 3600, 600]] }),
  m('tuBepTren', 'Tủ bếp trên', 'noiThat', 'tuDo', 'tuBep', 2400, 350, 700, 1500),
  m('banDao', 'Bàn đảo', 'noiThat', 'tuDo', 'ban', 1800, 900, 900, 0),
  m('banAn', 'Bàn ăn', 'noiThat', 'tuDo', 'ban', 1400, 800, 750, 0, { co: [['4 ghế', 1200, 750], ['6 ghế', 1600, 900], ['8 ghế', 2000, 1000]] }),
  m('ghe', 'Ghế', 'noiThat', 'tuDo', 'ghe', 450, 450, 850, 0),
  m('sofa', 'Sofa', 'noiThat', 'tuDo', 'sofa', 2200, 900, 800, 0, { co: [['2m', 2000, 850], ['2m4', 2400, 900], ['3m', 3000, 950]] }),
  m('banTra', 'Bàn trà', 'noiThat', 'tuDo', 'ban', 1000, 600, 400, 0),
  m('keTV', 'Kệ / tủ TV', 'noiThat', 'tuDo', 'ke', 1800, 400, 500, 0, { co: [['1m6', 1600, 400], ['1m8', 1800, 400], ['2m4', 2400, 400]] }),
  m('banLV', 'Bàn làm việc', 'noiThat', 'tuDo', 'ban', 1200, 600, 750, 0, { co: [['1m', 1000, 550], ['1m2', 1200, 600], ['1m4', 1400, 700]] }),
  m('banTD', 'Bàn trang điểm', 'noiThat', 'tuDo', 'ban', 1000, 450, 750, 0),
  m('tuGiay', 'Tủ giày', 'noiThat', 'tuDo', 'tu', 1000, 350, 1000, 0),
  m('keSach', 'Kệ sách', 'noiThat', 'tuDo', 'ke', 1000, 300, 1800, 0),
  m('tuRuou', 'Tủ rượu', 'noiThat', 'tuDo', 'tu', 800, 400, 1800, 0),
  // Thiết bị
  m('tivi', 'Tivi', 'thietBi', 'tuongRong', 'tivi', 1250, 80, 720, 1000, { co: [['43"', 970, 80], ['55"', 1250, 80], ['65"', 1450, 80], ['75"', 1680, 80]] }),
  m('tuLanh', 'Tủ lạnh', 'thietBi', 'tuDo', 'tuLanh', 700, 700, 1800, 0, { co: [['1 cánh', 600, 650], ['2 cánh', 700, 700], ['side by side', 900, 750]] }),
  m('bep', 'Bếp nấu', 'thietBi', 'tuDo', 'bep', 730, 430, 60, 850),
  m('hutMui', 'Máy hút mùi', 'thietBi', 'tuongRong', 'hop', 900, 500, 400, 1600, { co: [['70', 700, 500], ['90', 900, 500]] }),
  m('lo', 'Lò nướng / vi sóng', 'thietBi', 'tuDo', 'hop', 600, 550, 600, 900),
  m('ruaBat', 'Máy rửa bát', 'thietBi', 'tuDo', 'mayGiat', 600, 600, 850, 0),
  m('mayGiat', 'Máy giặt', 'thietBi', 'tuDo', 'mayGiat', 600, 600, 850, 0),
  m('maySay', 'Máy sấy', 'thietBi', 'tuDo', 'mayGiat', 600, 600, 850, 0),
  m('chauRua', 'Chậu rửa', 'thietBi', 'tuDo', 'chau', 800, 450, 200, 650),
  m('bonCau', 'Bồn cầu', 'thietBi', 'tuDo', 'bonCau', 400, 700, 750, 0),
  m('lavabo', 'Lavabo', 'thietBi', 'tuDo', 'lavabo', 500, 420, 200, 650),
  m('sen', 'Sen tắm', 'thietBi', 'tuDo', 'sen', 900, 900, 0, 0, { co: [['800', 800, 800], ['900', 900, 900], ['1000', 1000, 1000]] }),
  m('bonTam', 'Bồn tắm', 'thietBi', 'tuDo', 'bonTam', 1700, 750, 550, 0, { co: [['1m5', 1500, 700], ['1m7', 1700, 750]] }),
  // Trang trí
  m('rem', 'Rèm', 'trangTri', 'tuongRong', 'rem', 1500, 150, 0, 0, { hetTran: true }),
  m('tranh', 'Tranh', 'trangTri', 'tuongRong', 'tranh', 800, 30, 600, 1400),
  m('guong', 'Gương', 'trangTri', 'tuongRong', 'tranh', 600, 30, 900, 1000),
  m('tham', 'Thảm', 'trangTri', 'tuDo', 'tham', 2000, 1400, 10, 0, { co: [['1m6×2m3', 1600, 2300], ['2m×3m', 2000, 3000]] }),
  m('cay', 'Cây cảnh', 'trangTri', 'tuDo', 'cay', 500, 500, 1200, 0),
  m('denCay', 'Đèn cây / trang trí', 'trangTri', 'tuDo', 'den', 400, 400, 1600, 0),
];

export const MON: Record<string, Mon> = Object.fromEntries(DS_MON.map(x => [x.k, x]));
export const NHOM: NhomMon[] = ['dien', 'nuoc', 'ketCau', 'noiThat', 'thietBi', 'trangTri'];

/** Bỏ dấu để tìm "tu lanh" ra "Tủ lạnh". */
export const boDau = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
export const timMon = (q: string) => { const t = boDau(q.trim()); return t ? DS_MON.filter(x => boDau(x.ten).includes(t)) : []; };

/** Mẫu sàn: khoá, tên, màu hiện trên bản vẽ và 3D. */
export const MAU_SAN: [string, string, string][] = [
  ['', 'Không tính', '#f7f3ea'], ['go', 'Gỗ công nghiệp', '#c49a6c'], ['spc', 'SPC', '#cdb48e'], ['gach', 'Gạch', '#ece6dc'], ['da', 'Đá', '#d6d6d2'],
];
export const mauSan = (k?: string) => MAU_SAN.find(x => x[0] === (k || ''))?.[2] || '#f7f3ea';
/** Vật liệu ốp tường và màu. */
export const VL_OP: [string, string][] = [
  ['Nano', '#e9e4da'], ['PVC vân đá', '#dcdad6'], ['Lam sóng', '#b98d63'], ['Gỗ', '#a77b52'], ['Gạch', '#e6e1d8'], ['Sơn', '#f1efe9'],
];
export const mauOp = (vl?: string) => VL_OP.find(x => x[0] === vl)?.[1] || '#d9c7ae';
