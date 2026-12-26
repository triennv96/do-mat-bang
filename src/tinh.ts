// Gom phép tính của cả công trình cho các màn hình dùng chung.
import G from './core/gia-thi-cong.json';
import type { CauHinhGia, CongTrinh, DongGiaTC, MatHang } from './core/kieu.ts';
import { hinhHopLe, loiO } from './core/hinh.ts';
import { dongThem, gopVatTu, khoaVT, khoiLuong, suaSoLuong, type DongVatTu } from './core/vattu.ts';
import { khoiLuongThiCong, kmTuNhaMay, tinhBaoGia, xacDinhVung, type DongTC } from './core/thicong.ts';
import type { GiaVatTu } from './data.ts';

export const CFG = G.cauHinh as CauHinhGia;
export const BANG_GIA = G.bangGia as DongGiaTC[];
export const NGUON_GIA = G.nguon;

export interface DongBanVT extends DongVatTu { donGia?: number; dvtGia: string; klGia: number; thanhTien?: number }

export interface KetQua {
  km?: number;
  vung?: 1 | 2 | 3;
  vatTu: DongBanVT[];
  thiCong: DongTC[];
  tongVT: number;
  tongTC: number;
  thieuGia: string[];
  canhBao: string[];
}

export function tinhCongTrinh(ct: CongTrinh, tim: (ma: string) => MatHang | undefined, gia: GiaVatTu): KetQua {
  const canhBao: string[] = [];
  let km: number | undefined, vung: 1 | 2 | 3 | undefined;
  const v = ct.viTri;
  if (v?.lat != null && v.lng != null) {
    km = kmTuNhaMay(v.lat, v.lng, CFG);
    vung = xacDinhVung(km, CFG);
    if (v.nguon === 'uocTinh') canhBao.push(`Xã ${v.xa} chưa có tọa độ, đang ước theo trung tâm ${v.tinh}: vùng giá có thể sai. Dán tọa độ hoặc dùng GPS tại công trình.`);
  } else canhBao.push('Chưa có vị trí công trình nên chưa áp được giá thi công theo vùng.');

  const thieuGia: string[] = [];
  const tinhRa = gopVatTu(ct.phong, tim).map(d => {
    const s = ct.vtSua?.[khoaVT(d)];
    return s != null ? suaSoLuong(d, s) : d;
  });
  const them = (ct.vtThem || []).map(t => dongThem(t, t.ma ? tim(t.ma) : undefined));
  const vatTu: DongBanVT[] = [...tinhRa, ...them].map(d => {
    // Sàn, tấm tính tiền theo m² vật tư cấp; phào, phụ kiện, dòng tự nhập theo đơn vị xuất
    const theoM2 = d.m2Cap != null;
    const klGia = theoM2 ? d.m2Cap! : d.soLuong;
    const tuNhap = d.idThem && !d.hang ? ct.vtThem!.find(t => t.id === d.idThem) : undefined;
    const donGia = tuNhap ? tuNhap.donGia : gia[d.ma];
    const r: DongBanVT = { ...d, dvtGia: theoM2 ? 'm²' : d.dvt, klGia, donGia };
    if (d.loi) canhBao.push(`${d.ma}: ${d.loi}`);
    else if (donGia! > 0) r.thanhTien = Math.round(donGia! * klGia);
    else thieuGia.push(d.ma);
    if (d.thieu) canhBao.push(`${d.ma}: cần ${d.soLuong} ${d.dvt}, tồn kho ${d.ton}, thiếu ${d.thieu}.`);
    return r;
  });

  const tc = khoiLuongThiCong(ct.phong, vatTu, tim, p => khoiLuong(p));
  canhBao.push(...tc.canhBao);
  const thiCong = vung ? Object.entries(tc.kq).flatMap(([sp, sl]) => tinhBaoGia(BANG_GIA, CFG.bang, sp, vung!, sl)) : [];

  for (const p of ct.phong) {
    const lh = hinhHopLe(p.hinh);
    if (lh) canhBao.push(`${p.ten}: ${lh}`);
    else for (const o of p.o) { const l = loiO(o, p); if (l) canhBao.push(`${p.ten}: ${l}`); }
    if (!p.san && !p.opTuong && !p.opTran && !p.phao) canhBao.push(`${p.ten}: chưa chọn vật tư nào.`);
  }

  return {
    km, vung, vatTu, thiCong, canhBao, thieuGia,
    tongVT: vatTu.reduce((s, d) => s + (d.thanhTien || 0), 0),
    tongTC: thiCong.reduce((s, d) => s + d.tt, 0),
  };
}

export const fmt = (n: number, d = 0) => Number.isFinite(n) ? n.toLocaleString('vi-VN', { maximumFractionDigits: d }) : '–';
export const tenLoai = { san: 'Sàn', phao: 'Phào chân tường', opTuong: 'Ốp tường', opTran: 'Ốp trần', them: 'Vật tư thêm' } as const;
