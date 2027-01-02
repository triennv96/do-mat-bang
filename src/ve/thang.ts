// Cầu thang: kiểu Thẳng / Chữ L / Chữ U, số bậc theo cao trần, hình trên mặt bằng, các vế và mặt cắt gầm.
// Toạ độ cục bộ (a, b): a theo trục u của vật (−hr…hr), b theo trục v (−hs…hs); người đi lên theo chiều +b.
import type { Diem, Phong, Vat } from './mohinh.ts';

export type KieuThang = 'thang' | 'L' | 'U';
export type LanCan = 'kinh' | 'song' | 'khong';

/** Số đo một mặt cắt gầm (một vế). Thiếu thì tự tính từ hình thang. */
export interface MatCat { day?: number; cao?: number; xien?: number; nghi?: number; dau?: number; lat?: boolean; bien?: Diem[] }

export interface Thang {
  kieu: KieuThang;
  lanCan: LanCan;
  r1: number; r2: number;   // rộng vế 1, vế 2
  d1: number; d2: number;   // dài tổng theo vế 1; L: dài tổng theo vế 2
  khe: number;              // U: khe giữa 2 vế
  rePhai?: boolean;         // L/U: vế 2 nằm bên phải người đi lên
  soBac?: number;           // số bậc chọn tay (mặc định tự chọn 17/21/23/25)
  mc?: MatCat[];            // mặt cắt theo vế
}

export const CAO_BAC = 180;
export const thangMacDinh = (rong = 900, dai = 4200): Thang => ({ kieu: 'thang', lanCan: 'kinh', r1: rong, r2: rong, d1: dai, d2: 3140, khe: 0 });
export const layThang = (v: Vat): Thang => (v as Vat & { thang?: Thang }).thang || thangMacDinh(v.rong, v.sau);

/** Khung chiếm chỗ (rộng, sâu) theo kiểu thang. */
export function khoThang(t: Thang): [number, number] {
  if (t.kieu === 'L') return [Math.max(t.d2, t.r1 + 100), Math.max(t.d1, t.r2 + 100)];
  if (t.kieu === 'U') return [t.r1 + t.khe + t.r2, t.d1];
  return [t.r1, t.d1];
}

/** Áp thông số thang vào vật (cập nhật rộng/sâu của khung). */
export function apThang(v: Vat, t: Thang) {
  (v as Vat & { thang?: Thang }).thang = t;
  const [r, s] = khoThang(t);
  v.rong = Math.round(r); v.sau = Math.round(s);
}

/** Số bậc một tầng luôn lẻ, tối thiểu 17: chọn trong 17, 21, 23, 25 (cao tầng lớn hơn thì số lẻ kế tiếp),
 *  lấy số nhỏ nhất để cao bậc không quá 180 mm. */
export const BAC_CHUAN = [17, 21, 23, 25];
export const soBac = (caoTran: number, chon?: number) => {
  if (chon && chon >= 3) return chon;
  for (const n of BAC_CHUAN) if (caoTran / n <= CAO_BAC) return n;
  let n = 27; while (caoTran / n > CAO_BAC) n += 2;
  return n;
};

/** Một vế: hình chữ nhật cục bộ, hướng đi (đơn vị), số bậc. Chiếu nghỉ là ô không có bậc. */
export interface Ve { goc: Diem; huong: Diem; ngang: Diem; dai: number; rong: number; bac: number; dau?: number }
export interface HinhThang { ve: Ve[]; nghi: Diem[][]; caoNghi: number[]; vien: Diem[]; muiTen: Diem[]; bac: number; caoBac: number; sauBac: number }

export function hinhThang(t: Thang, hr: number, hs: number, caoTran: number): HinhThang {
  const n = soBac(caoTran, t.soBac), caoBac = caoTran / n;
  const vien: Diem[] = [];
  const s = t.rePhai ? 1 : -1;  // vế 2 về phía +a (phải) hay −a (trái)
  if (t.kieu === 'thang') {
    const ve: Ve = { goc: [-hr, -hs], huong: [0, 1], ngang: [1, 0], dai: hs * 2, rong: hr * 2, bac: n };
    return { ve: [ve], nghi: [], caoNghi: [], vien: [[-hr, -hs], [hr, -hs], [hr, hs], [-hr, hs]], muiTen: [[0, -hs + 60], [0, hs - 20]], bac: n, caoBac, sauBac: (hs * 2) / n };
  }
  if (t.kieu === 'L') {
    const r1 = Math.min(t.r1, hr * 2 - 100), r2 = Math.min(t.r2, hs * 2 - 100);
    const a1 = s > 0 ? -hr : hr - r1;                // mép trái vế 1
    const L1 = hs * 2 - r2, L2 = hr * 2 - r1;
    const n1 = Math.max(1, Math.round((n - 1) * L1 / (L1 + L2))), n2 = Math.max(1, n - 1 - n1);
    const ve1: Ve = { goc: [a1, -hs], huong: [0, 1], ngang: [1, 0], dai: L1, rong: r1, bac: n1 };
    const ve2: Ve = s > 0
      ? { goc: [-hr + r1, hs], huong: [1, 0], ngang: [0, -1], dai: L2, rong: r2, bac: n2, dau: n1 + 1 }
      : { goc: [hr - r1, hs - r2], huong: [-1, 0], ngang: [0, 1], dai: L2, rong: r2, bac: n2, dau: n1 + 1 };
    const nghi: Diem[] = [[a1, hs - r2], [a1 + r1, hs - r2], [a1 + r1, hs], [a1, hs]];
    vien.push(...(s > 0 ? [[-hr, -hs], [-hr + r1, -hs], [-hr + r1, hs - r2], [hr, hs - r2], [hr, hs], [-hr, hs]] : [[hr - r1, -hs], [hr, -hs], [hr, hs], [-hr, hs], [-hr, hs - r2], [hr - r1, hs - r2]]) as Diem[]);
    const cx = a1 + r1 / 2, cy = hs - r2 / 2;
    return { ve: [ve1, ve2], nghi: [nghi], caoNghi: [(n1 + 1) * caoBac], vien, muiTen: [[cx, -hs + 60], [cx, cy], [s > 0 ? hr - 20 : -hr + 20, cy]], bac: n, caoBac, sauBac: (L1 + L2) / (n - 1) };
  }
  // Chữ U: vế 1 đi lên, chiếu nghỉ hết bề ngang, vế 2 đi xuống bên cạnh
  const r1 = t.r1, r2 = t.r2, sau = Math.max(r1, r2);
  const L = hs * 2 - sau;
  const n1 = Math.ceil((n - 1) / 2), n2 = Math.max(1, n - 1 - n1);
  const a1 = s > 0 ? -hr : hr - r1;
  const a2 = s > 0 ? hr - r2 : -hr;
  const ve1: Ve = { goc: [a1, -hs], huong: [0, 1], ngang: [1, 0], dai: L, rong: r1, bac: n1 };
  const ve2: Ve = { goc: [a2 + r2, hs - sau], huong: [0, -1], ngang: [-1, 0], dai: L, rong: r2, bac: n2, dau: n1 + 1 };
  const nghi: Diem[] = [[-hr, hs - sau], [hr, hs - sau], [hr, hs], [-hr, hs]];
  vien.push([a1, -hs], [a1 + r1, -hs], [a1 + r1, hs - sau], [a2, hs - sau], [a2, -hs], [a2 + r2, -hs], [a2 + r2, hs], [a1, hs]);
  const c1 = a1 + r1 / 2, c2 = a2 + r2 / 2, cy = hs - sau / 2;
  return { ve: [ve1, ve2], nghi: [nghi], caoNghi: [(n1 + 1) * caoBac], vien: [[-hr, -hs], [hr, -hs], [hr, hs], [-hr, hs]], muiTen: [[c1, -hs + 60], [c1, cy], [c2, cy], [c2, -hs + 20]], bac: n, caoBac, sauBac: (L * 2) / (n - 1) };
}

/** Các vạch bậc của một vế (đoạn thẳng cục bộ). */
export function vachBac(ve: Ve): [Diem, Diem][] {
  const out: [Diem, Diem][] = [];
  for (let k = 1; k < ve.bac; k++) {
    const d = ve.dai * k / ve.bac;
    const p: Diem = [ve.goc[0] + ve.huong[0] * d, ve.goc[1] + ve.huong[1] * d];
    out.push([p, [p[0] + ve.ngang[0] * ve.rong, p[1] + ve.ngang[1] * ve.rong]]);
  }
  return out;
}

/** Hình chữ nhật của một vế (4 góc cục bộ). */
export const khungVe = (ve: Ve): Diem[] => {
  const e: Diem = [ve.huong[0] * ve.dai, ve.huong[1] * ve.dai], w: Diem = [ve.ngang[0] * ve.rong, ve.ngang[1] * ve.rong];
  const g = ve.goc;
  return [g, [g[0] + e[0], g[1] + e[1]], [g[0] + e[0] + w[0], g[1] + e[1] + w[1]], [g[0] + w[0], g[1] + w[1]]];
};

export type KhoaMc = 'day' | 'cao' | 'xien' | 'nghi' | 'dau';
export interface CanhMc { a: number; b: number; k: KhoaMc | null; ten: string; dai: number; da: boolean }
export const TEN_MC: Record<KhoaMc, string> = { day: 'Đáy', cao: 'Cao sau', xien: 'Xiên', nghi: 'Đáy chiếu nghỉ', dau: 'Cao đầu' };

/** Mặt cắt gầm của vế i qua tim vế. Trục x dọc vế từ mép bậc đầu, y từ sàn lên (mm).
 *  Gầm = vùng dưới bụng thang (dày 150) và dưới chiếu nghỉ đi sau vế (dày 210). Số đã đo thì giữ, còn lại tự khớp. */
export function matCat(p: Phong, v: Vat, i: number) {
  const t = layThang(v);
  const h = hinhThang(t, v.rong / 2, v.sau / 2, p.caoTran);
  const ve = h.ve[i] || h.ve[0];
  const caoDau = (ve.dau || 0) * h.caoBac;              // cao sàn bậc đầu vế
  const n = ve.bac, sauBac = ve.dai / n, cb = h.caoBac, tan = cb / sauBac, cos = Math.cos(Math.atan(tan));
  const w = cb + 150 / cos;                              // từ đường mũi bậc xuống bụng (đứng)
  const bung = (d: number) => caoDau + cb + d * tan - w;
  const coDau = caoDau > 0;
  const x0 = coDau ? 0 : Math.min(ve.dai, Math.max(0, (w - cb) / tan));
  const ng = h.nghi[i];
  const sauNghi = ng ? Math.max(0, ...ng.map(q => (q[0] - ve.goc[0]) * ve.huong[0] + (q[1] - ve.goc[1]) * ve.huong[1] - ve.dai)) : 0;
  const coNghi = !!ng && sauNghi > 1;
  let uDay: number, uCao: number, uNghi = 0;
  if (coNghi) {
    const yU = (h.caoNghi[i] ?? caoDau + n * cb) - 210;
    const dI = Math.min(ve.dai + sauNghi, Math.max(x0, (yU - (caoDau + cb - w)) / tan));
    uDay = ve.dai + sauNghi - x0; uCao = yU; uNghi = ve.dai + sauNghi - dI;
  } else { uDay = Math.max(0, ve.dai - x0); uCao = Math.min(p.caoTran, Math.max(0, bung(ve.dai))); }
  const uDau = coDau ? Math.max(0, bung(0)) : 0;
  const m = t.mc?.[i] || {};
  const day = m.day ?? uDay, nghi = coNghi ? Math.min(day, m.nghi ?? uNghi) : 0, dau = coDau ? (m.dau ?? uDau) : 0;
  let base = day - nghi, rise = (m.cao ?? uCao) - dau;
  if (m.xien !== undefined) {
    if (m.day !== undefined && m.cao === undefined) rise = Math.sqrt(Math.max(0, m.xien ** 2 - base ** 2));
    else if (m.cao !== undefined && m.day === undefined) base = Math.sqrt(Math.max(0, m.xien ** 2 - rise ** 2));
    else if (m.day === undefined && m.cao === undefined) { const k = m.xien / (Math.hypot(base, rise) || 1); base *= k; rise *= k; }
  }
  const dayF = nghi + base, cao = dau + rise, xien = m.xien ?? Math.hypot(base, rise);
  const gocDo = Math.atan2(rise, base) * 180 / Math.PI;
  const da = { day: m.day !== undefined, cao: m.cao !== undefined, xien: m.xien !== undefined, nghi: m.nghi !== undefined, dau: m.dau !== undefined };
  // Biên dạng: mặc định tự dựng; đã vẽ/kéo tay thì dùng đúng các đỉnh đã lưu
  let diem: Diem[], canh: CanhMc[];
  if (m.bien && m.bien.length >= 3) {
    diem = m.bien;
    canh = diem.map((q, k) => { const r = diem[(k + 1) % diem.length]; return { a: k, b: (k + 1) % diem.length, k: null, ten: 'Cạnh ' + (k + 1), dai: Math.hypot(r[0] - q[0], r[1] - q[1]), da: true }; });
  } else {
    diem = [[x0, 0], [x0 + dayF, 0], [x0 + dayF, cao]];
    const khoa: KhoaMc[] = ['day', 'cao'];
    if (coNghi) { diem.push([x0 + dayF - nghi, cao]); khoa.push('nghi'); }
    khoa.push('xien');
    if (coDau) { diem.push([x0, dau]); khoa.push('dau'); }
    const giaTri: Record<KhoaMc, number> = { day: dayF, cao, xien, nghi, dau };
    canh = khoa.map((k, j) => ({ a: j, b: (j + 1) % diem.length, k, ten: k === 'xien' ? 'Xiên ' + (i + 1) : TEN_MC[k], dai: giaTri[k], da: da[k] }));
  }
  return { ve, sauBac, caoBac: cb, bac: n, caoDau, caoNghi: h.caoNghi[i] ?? 0, x0, sauNghi, coNghi, coDau, day: dayF, cao, xien, nghi, dau, gocDo, da, lat: !!m.lat, diem, canh, tuDo: !!m.bien };
}

/** Chiều cao gầm tại khoảng cách x (mm) tính từ chân đáy phía thấp. */
export const caoGamTai = (day: number, cao: number, x: number) => day > 0 ? Math.max(0, Math.min(cao, cao * x / day)) : 0;

/** Hướng đi lên (→ ↓ ← ↑) ứng với góc xoay của vật. */
export const HUONG_GOC: Record<string, number> = { '→': 270, '↓': 0, '←': 90, '↑': 180 };
