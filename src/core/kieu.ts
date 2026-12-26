// Kiểu dữ liệu dùng chung. Độ dài: mm (số nguyên). Tiền: đồng (số nguyên).

export type Diem = [number, number];

export type LoaiO = 'cuaDi' | 'cuaSo' | 'oTrong';
export interface O {
  id: string;
  tuong: number;      // chỉ số tường: tường i đi từ đỉnh i đến đỉnh i+1
  loai: LoaiO;
  rong: number;
  cao: number;
  cachGoc: number;    // khoảng cách từ đầu tường (đỉnh i) tới mép ô
  cachSan: number;    // cửa đi, ô trống = 0
}

export type HinhPhong =
  | { kieu: 'chuNhat'; dai: number; rong: number }
  // Chữ L: dài × rộng ngoài, cắt bớt góc trên phải một khối catDai × catRong
  | { kieu: 'chuL'; dai: number; rong: number; catDai: number; catRong: number };

export interface Phong {
  id: string;
  ten: string;
  hinh: HinhPhong;
  caoTran: number;
  o: O[];
  san?: { ma: string; haoHut: number; keo?: 'min' | 'giap' };
  phao?: { ma: string; haoHut: number };
  opTuong?: { ma: string; cao: number; tuong: number[] };
  opTran?: { ma: string; haoHut: number };
}

export interface ViTri {
  tinh: string;
  maXa?: number;
  xa?: string;
  lat?: number;
  lng?: number;
  nguon: 'xa' | 'uocTinh' | 'gps' | 'nhapTay';
}

export interface CongTrinh {
  id: string;
  khach: string;
  ten: string;
  ghiChu: string;
  viTri?: ViTri;
  phong: Phong[];
  vtSua?: Record<string, number>;   // "loai|ma" → số lượng xuất sửa tay (hộp / thanh)
  vtThem?: VatTuThem[];             // vật tư thêm ngoài phần tính từ phòng
  ngayTao: string;
  suaLuc: string;
}

/** Vật tư thêm tay: lấy từ danh mục (có ma) hoặc tự nhập (không có ma, tự ghi đơn giá). */
export interface VatTuThem { id: string; ma?: string; ten: string; dvt: string; soLuong: number; donGia?: number }

// ---- Danh mục từ Find Tiles ----
export type Muc = 'san' | 'tuong' | 'pk';
export interface MatHang {
  muc: Muc;
  code: string;
  line?: string;
  pattern?: string;
  color?: string;
  colorGroup?: string;
  design?: string;
  brand?: string;
  size?: string;
  unit?: string;
  piecesPerBox?: string;
  packing?: string;
  m2PerBox?: string;
  stockBox?: number;
  stockM2?: number;
  image?: string;
}

// ---- Bảng giá thi công (cùng cấu trúc sheet BangGia) ----
export interface DongGiaTC {
  bang: string; sp: string; nhom: 'CHINH' | 'PHU'; hm: string; dvt: string;
  vung: number | 'ALL'; nguong: number; g1: number; g2: number; ghiChu?: string;
}
export interface CauHinhGia {
  tenCongTy: string; diaChi: string; lat: number; lng: number;
  nguong1: number; nguong2: number; bang: string; luuY: string;
  ghiChuSanPham: Record<string, string>;
}
