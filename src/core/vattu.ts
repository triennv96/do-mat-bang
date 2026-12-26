import type { MatHang, Phong } from './kieu.ts';
import { chuVi, dienTich, dinh, dsTuong, phanOTrongDaiOp, rongSatSan } from './hinh.ts';
import { docSo, lamTronLen } from './so.ts';

/** Quy cách đóng gói, đọc giống bộ tính vật tư của Find Tiles. */
export interface QuyCach {
  m2MoiHop: number;      // sàn, tấm ốp
  tamMoiHop: number;
  tamRong: number;       // mm, tấm ốp: cạnh ngang
  tamCao: number;        // mm, tấm ốp: cạnh dọc
  daiThanh: number;      // mm, phào/nẹp
  thanhMoiHop: number;
  donViHop: string;      // "hộp", "bó"
}

export function quyCach(h: MatHang): QuyCach {
  const [a, b] = String(h.size || '').split(/x|×|\*/i).map(Number);
  const tam = docSo(h.piecesPerBox ?? h.packing);
  let m2 = docSo(h.m2PerBox);
  if (!(m2 > 0) && a > 0 && b > 0 && tam > 0) m2 = a * b / 1e6 * tam;
  return {
    m2MoiHop: m2,
    tamMoiHop: tam > 0 ? tam : NaN,
    tamRong: Math.min(a, b) || NaN,
    tamCao: Math.max(a, b) || NaN,
    daiThanh: h.muc === 'pk' && a > 0 ? a : NaN,
    thanhMoiHop: h.muc === 'pk' && tam > 0 ? tam : NaN,
    donViHop: (String(h.packing || '').split('/')[1] || 'hộp').trim().toLowerCase(),
  };
}

/** Hao hụt mặc định theo Find Tiles: xương cá 10%, còn lại 5%. */
export const haoHutMacDinh = (h?: MatHang) => /xương cá|chevron/i.test(h?.pattern || '') ? 10 : 5;
export const laXuongCa = (h?: MatHang) => /xương cá|chevron/i.test(h?.pattern || '');

// ---------- Khối lượng từng phòng ----------

export interface KhoiLuongPhong {
  sanM2: number;
  chuViM: number;
  phaoM: number;            // chu vi trừ cửa đi, ô trống
  tuongM2: number;          // tổng diện tích tường đến trần, chưa trừ ô
  opTuong: { tuong: number; ten: string; dai: number; m2: number; tam: number }[];
  opTuongM2: number;        // diện tích phải ốp, đã trừ ô
  tranM2: number;
}

export function khoiLuong(p: Phong, tamOp?: QuyCach): KhoiLuongPhong {
  const ts = dsTuong(p.hinh);
  const sanM2 = dienTich(dinh(p.hinh)) / 1e6;
  const cv = chuVi(p.hinh);
  const op = p.opTuong;
  const opTuong = !op ? [] : op.tuong.filter(i => ts[i]).map(i => {
    const t = ts[i];
    const tru = p.o.filter(o => o.tuong === i).reduce((s, o) => s + phanOTrongDaiOp(o, t.dai, op.cao), 0);
    // Xếp tấm dựng đứng theo từng tường, không tính tận dụng đầu thừa giữa các tường
    const tam = tamOp && tamOp.tamRong > 0 ? lamTronLen(t.dai / tamOp.tamRong) * lamTronLen(op.cao / tamOp.tamCao) : NaN;
    return { tuong: i, ten: t.ten, dai: t.dai, m2: (t.dai * op.cao - tru) / 1e6, tam };
  });
  return {
    sanM2,
    chuViM: cv / 1000,
    phaoM: (cv - rongSatSan(p)) / 1000,
    tuongM2: cv * p.caoTran / 1e6,
    opTuong,
    opTuongM2: opTuong.reduce((s, t) => s + t.m2, 0),
    tranM2: p.opTran ? sanM2 : 0,
  };
}

// ---------- Gộp vật tư theo mã ----------

export type LoaiVT = 'san' | 'phao' | 'opTuong' | 'opTran' | 'them';
export interface DongVatTu {
  ma: string;
  loai: LoaiVT;
  hang?: MatHang;
  canThuc: number;          // m² hoặc m thực tế (chưa hao hụt)
  canGomHH: number;         // m² hoặc m gồm hao hụt (ốp tường: m² của số tấm)
  dvtCan: 'm2' | 'm';
  soLuong: number;          // số hộp / số thanh phải xuất
  dvt: string;              // "hộp", "thanh"
  soTam?: number;           // sàn: số tấm; ốp: số tấm
  m2Cap?: number;           // m² vật tư cấp (số hộp × m²/hộp, hoặc số tấm × m²/tấm)
  ton?: number;
  thieu?: number;
  phong: string[];
  loi?: string;
  soLuongTinh?: number;     // số app tính ra, khi người dùng đã sửa soLuong
  idThem?: string;          // dòng vật tư thêm tay
  ten?: string;
}

export const khoaVT = (d: { loai: LoaiVT; ma: string }) => d.loai + '|' + d.ma;

/** Áp số lượng xuất sửa tay (hộp/thanh), tính lại số tấm, m² cấp và phần thiếu. */
export function suaSoLuong(d: DongVatTu, sl: number): DongVatTu {
  if (d.loi || !d.hang || !(sl >= 0) || sl === d.soLuong) return d;
  const q = quyCach(d.hang);
  const n: DongVatTu = { ...d, soLuongTinh: d.soLuong, soLuong: sl };
  if (d.loai === 'san') {
    n.m2Cap = sl * q.m2MoiHop;
    if (q.tamMoiHop > 0) n.soTam = sl * q.tamMoiHop;
  } else if (d.loai === 'opTuong' || d.loai === 'opTran') {
    n.soTam = sl * q.tamMoiHop;
    n.m2Cap = n.soTam * q.tamRong * q.tamCao / 1e6;
    n.canGomHH = n.m2Cap;
  }
  n.thieu = n.ton != null && n.ton < sl ? sl - n.ton : undefined;
  return n;
}

/** Dòng vật tư thêm tay. Hàng sàn/tấm từ danh mục tính tiền theo m² như phần tự tính, phụ kiện và dòng tự nhập theo đơn vị. */
export function dongThem(t: { id: string; ma?: string; ten: string; dvt: string; soLuong: number }, hang?: MatHang): DongVatTu {
  const d: DongVatTu = { ma: t.ma || t.ten, loai: 'them', hang, idThem: t.id, ten: t.ten, canThuc: NaN, canGomHH: NaN, dvtCan: 'm2',
    soLuong: t.soLuong, dvt: t.dvt, phong: [] };
  if (t.ma && !hang) { d.loi = 'Mã không còn trong danh mục Find Tiles.'; return d; }
  if (hang && hang.muc !== 'pk') {
    const q = quyCach(hang);
    d.m2Cap = t.soLuong * q.m2MoiHop;
    if (q.tamMoiHop > 0) d.soTam = t.soLuong * q.tamMoiHop;
  }
  if (typeof hang?.stockBox === 'number') { d.ton = hang.stockBox; if (d.ton < t.soLuong) d.thieu = t.soLuong - d.ton; }
  return d;
}

export function gopVatTu(ds: Phong[], tim: (ma: string) => MatHang | undefined): DongVatTu[] {
  type Tam = { ma: string; loai: LoaiVT; thuc: number; hh: number; tamOp: number; phong: Set<string> };
  const g = new Map<string, Tam>();
  const cong = (ma: string, loai: LoaiVT, thuc: number, hh: number, tamOp: number, ten: string) => {
    const k = loai + '|' + ma;
    const t = g.get(k) || { ma, loai, thuc: 0, hh: 0, tamOp: 0, phong: new Set<string>() };
    t.thuc += thuc; t.hh += hh; t.tamOp += tamOp; t.phong.add(ten);
    g.set(k, t);
  };
  for (const p of ds) {
    const hop = p.opTuong ? tim(p.opTuong.ma) : undefined;
    const kl = khoiLuong(p, hop ? quyCach(hop) : undefined);
    if (p.san?.ma) cong(p.san.ma, 'san', kl.sanM2, kl.sanM2 * (1 + p.san.haoHut / 100), 0, p.ten);
    if (p.phao?.ma) cong(p.phao.ma, 'phao', kl.phaoM, kl.phaoM * (1 + p.phao.haoHut / 100), 0, p.ten);
    if (p.opTuong?.ma) cong(p.opTuong.ma, 'opTuong', kl.opTuongM2, 0, kl.opTuong.reduce((s, t) => s + t.tam, 0), p.ten);
    if (p.opTran?.ma) cong(p.opTran.ma, 'opTran', kl.tranM2, kl.tranM2 * (1 + p.opTran.haoHut / 100), 0, p.ten);
  }

  return [...g.values()].map(t => {
    const hang = tim(t.ma);
    const d: DongVatTu = { ma: t.ma, loai: t.loai, hang, canThuc: t.thuc, canGomHH: t.hh, dvtCan: t.loai === 'phao' ? 'm' : 'm2',
      soLuong: NaN, dvt: 'hộp', phong: [...t.phong] };
    if (!hang) { d.loi = 'Mã không còn trong danh mục Find Tiles.'; return d; }
    const q = quyCach(hang);
    if (t.loai === 'phao') {
      if (!(q.daiThanh > 0)) { d.loi = 'Không đọc được chiều dài thanh.'; return d; }
      d.dvt = (hang.unit || 'thanh').toLowerCase();
      d.soLuong = lamTronLen(t.hh * 1000 / q.daiThanh);
    } else if (t.loai === 'opTuong' || t.loai === 'opTran') {
      if (!(q.tamRong > 0 && q.tamMoiHop > 0)) { d.loi = 'Không đọc được khổ tấm hoặc số tấm/hộp.'; return d; }
      const m2Tam = q.tamRong * q.tamCao / 1e6;
      d.soTam = t.loai === 'opTuong' ? t.tamOp : lamTronLen(t.hh / m2Tam);
      d.soLuong = lamTronLen(d.soTam / q.tamMoiHop);
      d.canGomHH = d.soTam * m2Tam;
      d.m2Cap = d.soTam * m2Tam;
    } else {
      if (!(q.m2MoiHop > 0)) { d.loi = 'Không đọc được m²/hộp.'; return d; }
      d.soLuong = lamTronLen(t.hh / q.m2MoiHop);
      d.m2Cap = d.soLuong * q.m2MoiHop;
      if (q.tamMoiHop > 0) d.soTam = d.soLuong * q.tamMoiHop;
    }
    if (typeof hang.stockBox === 'number') {
      d.ton = hang.stockBox;
      // Phụ kiện: Find Tiles ghi tồn theo đơn vị tính (thanh); sàn, tấm: theo hộp
      if (d.ton < d.soLuong) d.thieu = d.soLuong - d.ton;
    }
    return d;
  });
}
