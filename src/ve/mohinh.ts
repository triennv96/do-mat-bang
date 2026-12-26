// Mô hình mặt bằng: mỗi phòng là chuỗi tường nối đuôi nhau từ một điểm gốc.
// Đơn vị mm. Trục x sang phải, y xuống dưới (như màn hình).

export type Diem = [number, number];
export type LoaiO = 'cuaDi' | 'cuaSo' | 'oThoang' | 'oTrong';

export interface Tuong {
  id: string;
  huong: number;     // góc (radian) của hướng đi từ đỉnh đầu tới đỉnh cuối
  dai: number;       // chiều dài mặt trong
  daDo: boolean;     // true: số đo thật; false: số ước (hiện ≈)
}

export interface O {
  id: string;
  tuong: string;     // id tường
  loai: LoaiO;
  rong: number;
  cao: number;
  cach: number;      // từ đỉnh đầu tường tới mép gần của ô
  cachSan: number;
  lat?: boolean;     // cửa đi: bản lề ở đầu kia
  vao?: boolean;     // cửa đi: mở ra ngoài thay vì vào trong
}

export interface Phong {
  id: string;
  ten: string;
  goc: Diem;         // vị trí đỉnh A
  tuong: Tuong[];
  khep: boolean;
  caoTran: number;
  day: number;       // độ dày tường
  o: O[];
}

export interface CongTrinh {
  id: string;
  ten: string;
  phong: Phong[];
  suaLuc: string;
}

export const MAC_DINH_O: Record<LoaiO, { ten: string; rong: number; cao: number; cachSan: number }> = {
  cuaDi: { ten: 'Cửa đi', rong: 900, cao: 2100, cachSan: 0 },
  cuaSo: { ten: 'Cửa sổ', rong: 1200, cao: 1200, cachSan: 900 },
  oThoang: { ten: 'Ô thoáng', rong: 600, cao: 400, cachSan: 2100 },
  oTrong: { ten: 'Ô trống', rong: 1000, cao: 2400, cachSan: 0 },
};

export const maMoi = () => Math.random().toString(36).slice(2, 9);

/** Tên góc: A…Z, rồi AA, AB… */
export function tenGoc(i: number): string {
  let s = '';
  i += 1;
  while (i > 0) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); }
  return s;
}
export const tenTuong = (p: Phong, i: number) => tenGoc(i) + '–' + tenGoc(p.khep && i === p.tuong.length - 1 ? 0 : i + 1);

/** Các đỉnh của chuỗi tường (phòng khép thì không lặp lại đỉnh đầu). */
export function dinh(p: Phong): Diem[] {
  const out: Diem[] = [p.goc];
  let [x, y] = p.goc;
  for (const t of p.tuong) {
    x += Math.cos(t.huong) * t.dai; y += Math.sin(t.huong) * t.dai;
    out.push([x, y]);
  }
  if (p.khep) out.pop();
  return out;
}

/** Đỉnh đầu, đỉnh cuối của tường i. */
export function doanTuong(p: Phong, i: number): [Diem, Diem] {
  const d = dinh(p);
  const a = d[i];
  const t = p.tuong[i];
  return [a, [a[0] + Math.cos(t.huong) * t.dai, a[1] + Math.sin(t.huong) * t.dai]];
}

export function dienTich(d: Diem[]): number {
  let s = 0;
  for (let i = 0; i < d.length; i++) { const [x1, y1] = d[i], [x2, y2] = d[(i + 1) % d.length]; s += x1 * y2 - x2 * y1; }
  return s / 2;
}

/** +1 nếu chuỗi đi theo chiều kim đồng hồ trên màn hình (y xuống), -1 nếu ngược. */
export function chieu(p: Phong): 1 | -1 {
  const d = dinh(p);
  if (d.length < 3) return 1;
  return dienTich(d) >= 0 ? 1 : -1;
}

/** Pháp tuyến hướng ra ngoài phòng của tường có góc a. */
export function phapNgoai(a: number, ch: 1 | -1): Diem {
  // Đi theo chiều kim đồng hồ (y xuống) thì phía ngoài là bên trái hướng đi: (sin a, -cos a)
  return ch === 1 ? [Math.sin(a), -Math.cos(a)] : [-Math.sin(a), Math.cos(a)];
}

/** Sai số khép của chuỗi (mm): vector từ đỉnh cuối về đỉnh đầu. */
export function saiKhep(p: Phong): Diem {
  let x = 0, y = 0;
  for (const t of p.tuong) { x += Math.cos(t.huong) * t.dai; y += Math.sin(t.huong) * t.dai; }
  return [-x, -y];
}

/**
 * Giữ phòng khép kín khi có số đo: chỉ chỉnh các tường chưa đo, đổi càng ít càng tốt
 * (bình phương nhỏ nhất có ràng buộc Σ dài·hướng = 0). Trả về số mm còn lệch nếu không khép nổi.
 */
export function giaiKhep(p: Phong, giu?: string): number {
  if (!p.khep) return 0;
  const tu = p.tuong.filter(t => !t.daDo && t.id !== giu);
  const [rx, ry] = saiKhep(p);
  if (Math.hypot(rx, ry) < 0.5) return 0;
  // Ma trận 2×2 D Dᵀ của các tường được phép đổi
  let a = 0, b = 0, c = 0;
  for (const t of tu) { const cx = Math.cos(t.huong), sy = Math.sin(t.huong); a += cx * cx; b += cx * sy; c += sy * sy; }
  const det = a * c - b * b;
  if (tu.length && det > 1e-6) {
    const mx = (c * rx - b * ry) / det, my = (a * ry - b * rx) / det;
    for (const t of tu) t.dai = Math.max(1, t.dai + Math.cos(t.huong) * mx + Math.sin(t.huong) * my);
  } else if (tu.length) {
    // Mọi tường tự do cùng phương: chỉ sửa được thành phần dọc phương đó
    const t0 = tu[0], cx = Math.cos(t0.huong), sy = Math.sin(t0.huong);
    const k = (rx * cx + ry * sy) / tu.length;
    for (const t of tu) { const s = Math.cos(t.huong) * cx + Math.sin(t.huong) * sy; t.dai = Math.max(1, t.dai + k * s); }
  }
  const [ex, ey] = saiKhep(p);
  return Math.hypot(ex, ey);
}

const vuong = (a: number) => Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
const chuanGoc = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Nắn hướng về bội số 90° (gần dưới ngưỡng) hoặc 45°. */
export function nanHuong(a: number, nguong90 = 12, nguong45 = 6): number {
  const v = vuong(a);
  if (Math.abs(chuanGoc(a - v)) < nguong90 * Math.PI / 180) return chuanGoc(v);
  const q = Math.round(a / (Math.PI / 4)) * (Math.PI / 4);
  if (Math.abs(chuanGoc(a - q)) < nguong45 * Math.PI / 180) return chuanGoc(q);
  return a;
}

/** Khép phòng: thêm tường cuối về đỉnh đầu, nắn vuông nếu gần vuông, rồi giải cho khép đúng. */
export function khepPhong(p: Phong) {
  if (p.khep || p.tuong.length < 2) return;
  const d = dinh(p);
  const [x, y] = d[d.length - 1];
  const dx = p.goc[0] - x, dy = p.goc[1] - y;
  if (Math.hypot(dx, dy) > 1) p.tuong.push({ id: maMoi(), huong: Math.atan2(dy, dx), dai: Math.hypot(dx, dy), daDo: false });
  p.khep = true;
  for (const t of p.tuong) t.huong = nanHuong(t.huong);
  // Hai tường liền nhau cùng hướng sau khi nắn thì gộp
  for (let i = p.tuong.length - 1; i > 0; i--) {
    const a = p.tuong[i - 1], b = p.tuong[i];
    if (Math.abs(chuanGoc(a.huong - b.huong)) < 1e-6 && !a.daDo && !b.daDo) { a.dai += b.dai; p.tuong.splice(i, 1); }
  }
  giaiKhep(p);
  for (const t of p.tuong) if (!t.daDo) t.dai = Math.round(t.dai);
}

/** Đặt chiều dài đo được cho một tường rồi giải lại. */
export function datDai(p: Phong, id: string, dai: number): number {
  const t = p.tuong.find(t => t.id === id);
  if (!t || !(dai > 0)) return 0;
  t.dai = dai; t.daDo = true;
  const lech = giaiKhep(p, id);
  for (const x of p.tuong) if (!x.daDo) x.dai = Math.round(x.dai);
  return lech;
}

export function phongChuNhat(goc: Diem, dai: number, rong: number, ten: string): Phong {
  const H = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  return { id: maMoi(), ten, goc, khep: true, caoTran: 2700, day: 100, o: [],
    tuong: [dai, rong, dai, rong].map((l, i) => ({ id: maMoi(), huong: H[i], dai: l, daDo: false })) };
}

export function phongChuL(goc: Diem, dai: number, rong: number, catDai: number, catRong: number, ten: string): Phong {
  const R = 0, X = Math.PI / 2, L = Math.PI, U = -Math.PI / 2;
  const ds: [number, number][] = [[R, dai - catDai], [X, catRong], [R, catDai], [X, rong - catRong], [L, dai], [U, rong]];
  return { id: maMoi(), ten, goc, khep: true, caoTran: 2700, day: 100, o: [],
    tuong: ds.map(([h, l]) => ({ id: maMoi(), huong: h, dai: l, daDo: false })) };
}

export const chuVi = (p: Phong) => p.tuong.reduce((s, t) => s + t.dai, 0);

/** Kiểm ô có nằm gọn trong tường không. */
export function loiO(p: Phong, o: O): string | null {
  const t = p.tuong.find(t => t.id === o.tuong);
  if (!t) return 'Tường của ô đã bị xoá.';
  if (o.cach < 0 || o.cach + o.rong > t.dai + 0.5) return `${MAC_DINH_O[o.loai].ten} vượt ra ngoài tường.`;
  if (o.cachSan + o.cao > p.caoTran + 0.5) return `${MAC_DINH_O[o.loai].ten} cao quá trần.`;
  return null;
}

/** Tổng kết một phòng. */
export function tongKet(p: Phong) {
  const d = dinh(p);
  const daDo = p.tuong.filter(t => t.daDo).length;
  const [ex, ey] = saiKhep(p);
  return {
    soTuong: p.tuong.length, daDo,
    phanTram: p.tuong.length ? Math.round(daDo / p.tuong.length * 100) : 0,
    dienTich: p.khep ? Math.abs(dienTich(d)) / 1e6 : 0,
    chuVi: chuVi(p) / 1000,
    tuongM2: chuVi(p) * p.caoTran / 1e6,
    lech: p.khep ? Math.hypot(ex, ey) : 0,
    loi: p.o.map(o => loiO(p, o)).filter(Boolean) as string[],
  };
}
