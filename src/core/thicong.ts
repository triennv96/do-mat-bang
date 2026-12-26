import type { CauHinhGia, DongGiaTC, MatHang, Phong } from './kieu.ts';
import type { DongVatTu } from './vattu.ts';
import { haversineKm } from './so.ts';
import { laXuongCa } from './vattu.ts';

/** Giống xacDinhVung trong Báo giá thi công. */
export function xacDinhVung(km: number, cfg: Pick<CauHinhGia, 'nguong1' | 'nguong2'>): 1 | 2 | 3 {
  if (km < cfg.nguong1) return 1;
  if (km <= cfg.nguong2) return 2;
  return 3;
}

export const kmTuNhaMay = (lat: number, lng: number, cfg: CauHinhGia) =>
  Math.round(haversineKm(cfg.lat, cfg.lng, lat, lng) * 10) / 10;

export interface DongTC { sp: string; hm: string; nhom: 'CHINH' | 'PHU'; dvt: string; sl: number; muc: 1 | 2 | null; nguong: number; dg: number; tt: number; ghiChu?: string }

/** Giống tinhBaoGia: mức 1/2 xét RIÊNG từng hạng mục chính theo số lượng của hạng mục đó. */
export function tinhBaoGia(bg: DongGiaTC[], bang: string, sp: string, vung: number, soLuong: Record<string, number>): DongTC[] {
  const out: DongTC[] = [];
  for (const r of bg) {
    if (r.bang !== bang || r.sp !== sp) continue;
    if (r.nhom === 'CHINH' && Number(r.vung) !== vung) continue;
    const sl = Number(soLuong[r.hm]) || 0;
    if (sl <= 0) continue;
    const muc = r.nhom === 'PHU' ? null : (sl <= r.nguong ? 1 : 2);
    const dg = muc === 2 ? r.g2 : r.g1;
    out.push({ sp, hm: r.hm, nhom: r.nhom, dvt: r.dvt, sl, muc, nguong: r.nguong, dg, tt: Math.round(sl * dg), ghiChu: r.ghiChu });
  }
  return out;
}

/** Dòng sản phẩm của sàn → tên sản phẩm trong bảng giá thi công. */
export function spThiCongSan(h?: MatHang): string | null {
  const l = String(h?.line || '').toUpperCase();
  if (l.startsWith('LVT')) return 'Sàn LVT';
  if (l.startsWith('SPC') || l.startsWith('HYBRID')) return 'Sàn SPC, Hybrid';
  return null;
}

const r2 = (x: number) => Math.round(x * 100) / 100;

/**
 * Khối lượng thi công theo từng sản phẩm:
 *  - sàn: m² hoàn thiện; phào: m dài (không hao hụt), tính cùng đợt với sàn của phòng đó
 *  - tấm tường: m² vật tư cấp đến công trình (ghi chú bảng giá), tức m² của số tấm xuất
 */
export function khoiLuongThiCong(ds: Phong[], vt: DongVatTu[], tim: (ma: string) => MatHang | undefined, klPhong: (p: Phong) => { sanM2: number; phaoM: number }) {
  const kq: Record<string, Record<string, number>> = {};
  const canhBao: string[] = [];
  const cong = (sp: string, hm: string, sl: number) => {
    (kq[sp] ||= {})[hm] = r2((kq[sp][hm] || 0) + sl);
  };
  for (const p of ds) {
    const kl = klPhong(p);
    if (!p.san?.ma) {
      if (p.phao?.ma) canhBao.push(`${p.ten}: có phào nhưng chưa chọn sàn, chưa tính công phào (bảng giá chỉ có công phào đi cùng sàn).`);
      continue;
    }
    const h = tim(p.san.ma), sp = spThiCongSan(h);
    if (!sp) { canhBao.push(`${p.ten}: không biết mã ${p.san.ma} là LVT hay SPC, chưa tính công lát.`); continue; }
    cong(sp, laXuongCa(h) ? 'Lát sàn xương cá' : 'Lát sàn thông thường', kl.sanM2);
    if (sp === 'Sàn LVT' && p.san.keo) cong(sp, p.san.keo === 'min' ? 'Keo dán — sàn phụ mịn (gạch, bê tông đánh bóng)' : 'Keo dán — sàn phụ giáp (cán vữa, sàn gỗ)', kl.sanM2);
    if (p.phao?.ma) {
      cong(sp, 'Phào, nẹp — thi công', kl.phaoM);
      cong(sp, 'Phào, nẹp — vật tư phụ (silicon, đinh)', kl.phaoM);
    }
  }
  for (const d of vt) {
    if ((d.loai === 'opTuong' || d.loai === 'opTran') && d.m2Cap) cong('Tấm tường', d.loai === 'opTuong' ? 'Ốp tường' : 'Ốp trần', d.m2Cap);
  }
  return { kq, canhBao };
}
