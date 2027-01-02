// Cầu thang: kiểu Thẳng / Chữ L / Chữ U, số bậc theo cao trần, hình trên mặt bằng, các vế và mặt cắt gầm.
// Toạ độ cục bộ (a, b): a theo trục u của vật (−hr…hr), b theo trục v (−hs…hs); người đi lên theo chiều +b.
import type { Diem, Phong, Vat } from './mohinh.ts';

export type KieuThang = 'thang' | 'L' | 'U' | 'U3' | 'xoan';
/** Kiểu chiếu nghỉ: chữ nhật (1 tấm hết bề ngang), vuông (mỗi góc 1 bậc vuông), chéo (ô vuông chia chéo 2 bậc), xòe quạt (ô vuông chia 3 bậc). */
export type KieuNghi = 'chuNhat' | 'vuong' | 'cheo' | 'quat';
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
  soBac?: number;           // số bậc chọn tay (mặc định tự chọn 17/19/21/23/25)
  nghi?: KieuNghi;          // kiểu chiếu nghỉ (L, U, U3)
  mc?: MatCat[];            // mặt cắt theo vế
}

export const CAO_BAC = 180;
export const thangMacDinh = (rong = 900, dai = 4200): Thang => ({ kieu: 'thang', lanCan: 'kinh', r1: rong, r2: rong, d1: dai, d2: 3140, khe: 0 });
export const layThang = (v: Vat): Thang => (v as Vat & { thang?: Thang }).thang || thangMacDinh(v.rong, v.sau);

/** Khung chiếm chỗ (rộng, sâu) theo kiểu thang. */
export function khoThang(t: Thang): [number, number] {
  if (t.kieu === 'L') return [Math.max(t.d2, t.r1 + 100), Math.max(t.d1, t.r2 + 100)];
  if (t.kieu === 'U') return [t.r1 + t.khe + t.r2, t.d1];
  if (t.kieu === 'U3') return [Math.max(t.d2, t.r1 * 2 + 300), Math.max(t.d1, t.r1 + 300)];
  if (t.kieu === 'xoan') return [t.d1, t.d1];
  return [t.r1, t.d1];
}

/** Áp thông số thang vào vật (cập nhật rộng/sâu của khung). */
export function apThang(v: Vat, t: Thang) {
  (v as Vat & { thang?: Thang }).thang = t;
  const [r, s] = khoThang(t);
  v.rong = Math.round(r); v.sau = Math.round(s);
}

/** Số bậc một tầng luôn lẻ, tối thiểu 17: chọn trong 17, 19, 21, 23, 25 (cao tầng lớn hơn thì số lẻ kế tiếp),
 *  lấy số nhỏ nhất để cao bậc không quá 180 mm. */
export const BAC_CHUAN = [17, 19, 21, 23, 25];
export const soBac = (caoTran: number, chon?: number) => {
  if (chon && chon >= 3) return chon;
  for (const n of BAC_CHUAN) if (caoTran / n <= CAO_BAC) return n;
  let n = 27; while (caoTran / n > CAO_BAC) n += 2;
  return n;
};

/** Một vế: hình chữ nhật cục bộ, hướng đi (đơn vị), số bậc. Chiếu nghỉ là ô không có bậc. */
export interface Ve { goc: Diem; huong: Diem; ngang: Diem; dai: number; rong: number; bac: number; dau?: number }
/** Một ô chiếu nghỉ (1 bậc): đa giác và cao mặt trên (mm). */
export interface ONghi { d: Diem[]; cao: number }
/** Thang xoắn ốc: tâm (0,0), bán kính ngoài/trụ, góc bắt đầu, góc mỗi bậc (rad, có dấu = chiều quay). */
export interface Xoan { R: number; rc: number; a0: number; da: number }
export interface HinhThang { ve: Ve[]; nghi: Diem[][]; oNghi: ONghi[][]; caoNghi: number[]; vien: Diem[]; muiTen: Diem[]; bac: number; caoBac: number; sauBac: number; xoan?: Xoan }

export const layNghi = (t: Thang): KieuNghi => t.nghi || (t.kieu === 'U' ? 'chuNhat' : 'vuong');

/** Chia ô vuông chiếu nghỉ thành bậc. I = góc trong (trụ), E = góc kề I trên mép vào, O = góc đối, X = góc kề I trên mép ra. */
function chiaO(I: Diem, E: Diem, O: Diem, X: Diem, kieu: KieuNghi): Diem[][] {
  if (kieu === 'cheo') return [[I, E, O], [I, O, X]];
  if (kieu === 'quat') {
    const k = Math.tan(Math.PI / 6);
    const P1: Diem = [E[0] + (O[0] - E[0]) * k, E[1] + (O[1] - E[1]) * k];
    const P2: Diem = [X[0] + (O[0] - X[0]) * k, X[1] + (O[1] - X[1]) * k];
    return [[I, E, P1], [I, P1, O, P2], [I, P2, X]];
  }
  return [[I, E, O, X]];
}

/** Chia R bậc cho các vế theo chiều dài, mỗi vế tối thiểu 1. */
function chiaBac(R: number, dai: number[]): number[] {
  const tong = dai.reduce((a, b) => a + b, 0) || 1;
  const out = dai.map(d => Math.max(1, Math.round(R * d / tong)));
  let lech = out.reduce((a, b) => a + b, 0) - R;
  for (let k = out.length - 1; lech !== 0 && k >= 0; k--) { const bot = lech > 0 ? Math.min(lech, out[k] - 1) : lech; out[k] -= bot; lech -= bot; }
  return out;
}
const tamDa = (d: Diem[]): Diem => [d.reduce((s, q) => s + q[0], 0) / d.length, d.reduce((s, q) => s + q[1], 0) / d.length];

export function hinhThang(t: Thang, hr: number, hs: number, caoTran: number): HinhThang {
  const n = soBac(caoTran, t.soBac), caoBac = caoTran / n;
  const s = t.rePhai ? 1 : -1;  // vế sau về phía +a (phải) hay −a (trái)
  const kn = layNghi(t);
  if (t.kieu === 'thang') {
    const ve: Ve = { goc: [-hr, -hs], huong: [0, 1], ngang: [1, 0], dai: hs * 2, rong: hr * 2, bac: n };
    return { ve: [ve], nghi: [], oNghi: [], caoNghi: [], vien: [[-hr, -hs], [hr, -hs], [hr, hs], [-hr, hs]], muiTen: [[0, -hs + 60], [0, hs - 20]], bac: n, caoBac, sauBac: (hs * 2) / n };
  }
  if (t.kieu === 'xoan') {
    const R = Math.min(hr, hs), da = s * Math.max(Math.PI / 9, Math.min(Math.PI / 6, (2 * Math.PI) / (n - 1)));
    const a0 = -Math.PI / 2 - da;   // bậc đầu ở phía trước (−b)
    const muiTen: Diem[] = [];
    for (let k = 0; k <= 24; k++) { const a = a0 + da / 2 + (n - 1) * da * k / 24; muiTen.push([Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62]); }
    return { ve: [], nghi: [], oNghi: [], caoNghi: [], vien: [[-hr, -hs], [hr, -hs], [hr, hs], [-hr, hs]], muiTen, bac: n, caoBac, sauBac: Math.abs(da) * R * 0.62, xoan: { R, rc: 90, a0, da } };
  }
  // Gương trái/phải: dựng cho s = 1 rồi lật trục a khi s = −1
  const g = (q: Diem): Diem => [q[0] * s, q[1]];
  const gVe = (v: Ve): Ve => ({ ...v, goc: g(v.goc), huong: g(v.huong), ngang: g(v.ngang) });
  const xong = (ve: Ve[], o: Diem[][][], vien: Diem[]): HinhThang => {
    // Cao các bậc: vế, rồi từng ô chiếu nghỉ, rồi vế kế…
    let dem = 0;
    const oNghi: ONghi[][] = [], nghi: Diem[][] = [], caoNghi: number[] = [];
    ve.forEach((v, k) => {
      v.dau = dem; dem += v.bac;
      if (o[k]) {
        oNghi[k] = o[k].map(d => ({ d: d.map(g), cao: (++dem) * caoBac }));
        caoNghi[k] = oNghi[k][0].cao;
        nghi[k] = bao(o[k].flat()).map(g);
      }
    });
    const ves = ve.map(gVe);
    const muiTen: Diem[] = [];
    ves.forEach((v, k) => {
      const c = (d: number): Diem => [v.goc[0] + v.huong[0] * d + v.ngang[0] * v.rong / 2, v.goc[1] + v.huong[1] * d + v.ngang[1] * v.rong / 2];
      muiTen.push(c(k === 0 ? 60 : 0), c(v.dai - (k === ves.length - 1 ? 20 : 0)));
      if (nghi[k]) muiTen.push(tamDa(nghi[k]));
    });
    const tongDai = ves.reduce((a, v) => a + v.dai, 0);
    return { ve: ves, nghi, oNghi, caoNghi, vien: vien.map(g), muiTen, bac: n, caoBac, sauBac: tongDai / Math.max(1, ves.reduce((a, v) => a + v.bac, 0)) };
  };
  if (t.kieu === 'L') {
    const r1 = Math.min(t.r1, hr * 2 - 100), r2 = Math.min(t.r2, hs * 2 - 100);
    const L1 = hs * 2 - r2, L2 = hr * 2 - r1;
    const o = chiaO([-hr + r1, hs - r2], [-hr, hs - r2], [-hr, hs], [-hr + r1, hs], kn === 'chuNhat' ? 'vuong' : kn);
    const [n1, n2] = chiaBac(n - o.length, [L1, L2]);
    const ve1: Ve = { goc: [-hr, -hs], huong: [0, 1], ngang: [1, 0], dai: L1, rong: r1, bac: n1 };
    const ve2: Ve = { goc: [-hr + r1, hs], huong: [1, 0], ngang: [0, -1], dai: L2, rong: r2, bac: n2 };
    return xong([ve1, ve2], [o], [[-hr, -hs], [-hr + r1, -hs], [-hr + r1, hs - r2], [hr, hs - r2], [hr, hs], [-hr, hs]]);
  }
  if (t.kieu === 'U3') {
    // 3 vế: lên − ngang − xuống, 2 chiếu nghỉ vuông cạnh = rộng vế ở 2 góc trong cùng
    const r = Math.min(t.r1, hr - 50, hs * 2 - 100);
    const L1 = hs * 2 - r, L2 = Math.max(100, hr * 2 - r * 2);
    const o1 = chiaO([-hr + r, hs - r], [-hr, hs - r], [-hr, hs], [-hr + r, hs], kn === 'chuNhat' ? 'vuong' : kn);
    const o2 = chiaO([hr - r, hs - r], [hr - r, hs], [hr, hs], [hr, hs - r], kn === 'chuNhat' ? 'vuong' : kn);
    const [n1, n2, n3] = chiaBac(n - o1.length - o2.length, [L1, L2, L1]);
    const ve1: Ve = { goc: [-hr, -hs], huong: [0, 1], ngang: [1, 0], dai: L1, rong: r, bac: n1 };
    const ve2: Ve = { goc: [-hr + r, hs], huong: [1, 0], ngang: [0, -1], dai: L2, rong: r, bac: n2 };
    const ve3: Ve = { goc: [hr, hs - r], huong: [0, -1], ngang: [-1, 0], dai: L1, rong: r, bac: n3 };
    return xong([ve1, ve2, ve3], [o1, o2], [[-hr, -hs], [-hr + r, -hs], [-hr + r, hs - r], [hr - r, hs - r], [hr - r, -hs], [hr, -hs], [hr, hs], [-hr, hs]]);
  }
  // 2 vế song song (chữ U): vế 1 đi lên, chiếu nghỉ hết bề ngang, vế 2 đi xuống bên cạnh
  const r1 = t.r1, r2 = t.r2, sau = Math.max(r1, r2);
  const L = hs * 2 - sau;
  const cx = -hr + r1 + Math.max(0, hr * 2 - r1 - r2) / 2;   // giữa khe
  const o = kn === 'chuNhat' ? [[[-hr, hs - sau], [hr, hs - sau], [hr, hs], [-hr, hs]] as Diem[]]
    : [...chiaO([cx, hs - sau], [-hr, hs - sau], [-hr, hs], [cx, hs], kn), ...chiaO([cx, hs - sau], [cx, hs], [hr, hs], [hr, hs - sau], kn)];
  const [n1, n2] = chiaBac(n - o.length, [L, L]);
  const ve1: Ve = { goc: [-hr, -hs], huong: [0, 1], ngang: [1, 0], dai: L, rong: r1, bac: n1 };
  const ve2: Ve = { goc: [hr, hs - sau], huong: [0, -1], ngang: [-1, 0], dai: L, rong: r2, bac: n2 };
  return xong([ve1, ve2], [o], [[-hr, -hs], [hr, -hs], [hr, hs], [-hr, hs]]);
}

/** Hình chữ nhật bao các điểm (chiếu nghỉ luôn là chữ nhật trục). */
function bao(d: Diem[]): Diem[] {
  const xs = d.map(q => q[0]), ys = d.map(q => q[1]);
  const a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), e = Math.max(...ys);
  return [[a, c], [b, c], [b, e], [a, e]];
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
    const yU = (h.caoNghi[i] ?? caoDau + n * cb) - w;   // đáy chiếu nghỉ nối liền bụng vế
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
  return { ve, sauBac, caoBac: cb, bac: n, caoDau, caoNghi: h.caoNghi[i] ?? 0, yDayNghi: (h.caoNghi[i] ?? 0) - w, x0, sauNghi, coNghi, coDau, day: dayF, cao, xien, nghi, dau, gocDo, da, lat: !!m.lat, diem, canh, tuDo: !!m.bien };
}

/** Chiều cao gầm tại khoảng cách x (mm) tính từ chân đáy phía thấp. */
export const caoGamTai = (day: number, cao: number, x: number) => day > 0 ? Math.max(0, Math.min(cao, cao * x / day)) : 0;

/** Hướng đi lên (→ ↓ ← ↑) ứng với góc xoay của vật. */
export const HUONG_GOC: Record<string, number> = { '→': 270, '↓': 0, '←': 90, '↑': 180 };
