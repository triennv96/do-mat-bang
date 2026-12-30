// Mô hình mặt bằng: mỗi phòng là chuỗi tường nối đuôi nhau từ một điểm gốc.
// Đơn vị mm. Trục x sang phải, y xuống dưới (như màn hình).
import { MON } from './danhmuc.ts';

export type Diem = [number, number];
export type LoaiO = 'cuaDi' | 'cuaSo' | 'oThoang' | 'oTrong';

export interface Tuong {
  id: string;
  huong: number;     // góc (radian) của hướng đi từ đỉnh đầu tới đỉnh cuối
  dai: number;       // chiều dài mặt trong
  daDo: boolean;     // true: số đo thật; false: số ước (hiện ≈)
  khoaGoc?: boolean; // góc ở đỉnh đầu tường này bị giữ cố định
  re?: number;       // góc rẽ (radian) từ tường trước sang tường này khi khoá
  gocDo?: boolean;   // góc do người dùng nhập (không tự nhả)
  opTrong?: Op;      // ốp mặt trong
  opNgoai?: Op;      // ốp mặt ngoài
  mau?: string;      // màu sơn mặt trong
  ghiMau?: string;   // ghi chú màu
  diem?: boolean;    // đỉnh đầu là điểm đo trên tường (A1, A2…), không phải góc thật
}

export interface Op { cao: number; vl: string }

/** Kiểu đặt: gắn tường một điểm (ổ điện), gắn tường có bề rộng (cột, tivi), hoặc tự do trong phòng (giường, đèn trần). */
export type KieuDat = 'tuongDiem' | 'tuongRong' | 'tuDo';
export type KhoaVat = 'cachDau' | 'cachCuoi';

export interface Vat {
  id: string;
  mon: string;       // khoá trong danh mục
  rong: number; sau: number; cao: number; cachSan: number;
  tuong?: string;    // gắn tường
  cach?: number;     // tuongDiem: từ góc đầu tới tâm; tuongRong: tới mép gần
  x?: number; y?: number;   // tự do: tâm (mm)
  goc?: number;      // độ, quay quanh tâm
  lat?: boolean;     // lật trước ↔ sau
  ghiChu?: string;
  do?: KhoaVat;      // số vị trí đã đo (chỉ một, số kia tự tính)
  soDo?: number;
  thang?: import('./thang.ts').Thang;  // riêng cầu thang
  /** Số đã đo thật: kcU/kcV (đồ tự do cách tường theo 2 chiều), r1/d1/r2/d2/khe (cầu thang). */
  daDo?: string[];
}

export interface O {
  id: string;
  tuong: string;     // id tường
  loai: LoaiO;
  rong: number;
  cao: number;
  cach: number;      // từ đỉnh đầu tường tới mép gần của ô
  cachSan: number;
  lat?: boolean;     // bản lề ở góc cuối (mặc định góc đầu)
  vao?: boolean;     // mở ra ngoài (mặc định mở vào trong)
  kieuMo?: KieuMo;   // mặc định: cửa đi mở quay, cửa sổ mở quay
  soCanh?: number;   // 0 hoặc không có = tự theo bề rộng
  ma?: string;       // mã tự đặt; trống thì tự đánh D1, S1…
  chatLieu?: string;
  ghiChu?: string;
  do?: KhoaO[];      // các số đã đo, theo thứ tự nhập (cũ trước)
  soDo?: Partial<Record<KhoaO, number>>;  // giá trị đã đo
  chung?: string;    // ô ảo: lỗ cửa của phòng bên cạnh đục qua vách chung (tên phòng đó)
}

export type KieuMo = 'quay' | 'truot' | 'coDinh';
export type KhoaO = 'cachDau' | 'rong' | 'cachCuoi' | 'cao' | 'cachSan' | 'denTran';

export interface Phong {
  id: string;
  ten: string;
  goc: Diem;         // vị trí đỉnh A
  tuong: Tuong[];
  khep: boolean;
  caoTran: number;
  day: number;       // độ dày tường
  o: O[];
  vat?: Vat[];
  tran?: 'khong' | 'phang' | 'giat';
  san?: string;      // mẫu sàn
  len?: boolean;     // có len chân tường
  cotGoc?: ([number, number] | null)[];  // cột góc đưa ra theo từng góc: [ngang, dọc]
  tang?: number;     // tầng (0 = tầng 1)
  mau?: string;      // màu nền phòng
}

export interface CongTrinh {
  id: string;
  ten: string;
  phong: Phong[];
  suaLuc: string;
  /** Mốc sửa cuối (ms) để đồng bộ: bản sửa sau thắng. */
  capNhat?: number;
  /** Công trình người khác gửi qua Hộp nhận: email người gửi + quyền. */
  nhanTu?: string; quyenNhan?: 'xem' | 'sua';
  /** Mở từ file .json (có thể là bản của người khác). */
  tuFile?: boolean;
  soTang?: number;
  /** Đo kiểm (kiểm chéo): đo lại 1 tường để so với số đang có, không đổi hình. */
  kiemCheo?: { phong: string; tuong: string; ten: string; do: number; cu: number; luc: number }[];
  khach?: string; diaChi?: string; ngayDo?: string; ghiChu?: string;
  caoTran?: number; dayTuong?: number;
  giatCao?: number; giatVien?: number; daySan?: number; chanCao?: number; chanDay?: number;
  macDinh?: Record<string, Partial<{ rong: number; sau: number; cao: number; cachSan: number }>>;
  cotGocMacDinh?: number;
  gia?: Record<string, { dvt?: string; gia?: number }>;
  vlThem?: Record<string, string[]>;
  duToan?: { bo?: string[]; sua?: Record<string, { kl?: number; gia?: number }>; them?: { id: string; ten: string; dvt: string; kl: number; gia: number }[] };
  dinhKem?: DinhKem[];
  ghim?: { id: string; phong: string; x: number; y: number; ghi?: string; anh?: string }[];
}

/** Ghi chú / ảnh / ghi âm / bản vẽ tay gắn vào phòng, tường, cửa hay đồ vật. */
export interface DinhKem { id: string; loai: 'phong' | 'tuong' | 'o' | 'vat' | 'ct' | 'ghim'; dich: string; phong?: string; kieu: 'ghi' | 'anh' | 'am' | 've'; noiDung: string; luc: string }

export const MAC_DINH_O: Record<LoaiO, { ten: string; rong: number; cao: number; cachSan: number }> = {
  cuaDi: { ten: 'Cửa đi', rong: 900, cao: 2100, cachSan: 0 },
  cuaSo: { ten: 'Cửa sổ', rong: 1200, cao: 1200, cachSan: 900 },
  oThoang: { ten: 'Ô thoáng', rong: 600, cao: 400, cachSan: 2100 },
  oTrong: { ten: 'Ô trống', rong: 1000, cao: 2400, cachSan: 0 },
};

export const maMoi = () => Math.random().toString(36).slice(2, 9);

/** Tên góc: A…Z, rồi AA, AB… */
export function tenGoc(i: number, p?: Phong): string {
  // Có điểm đo trên tường: điểm phụ mang tên góc chính đứng trước + số (A1, A2…)
  if (p && p.tuong.some(t => t.diem)) {
    let chinh = -1, phu = 0;
    for (let k = 0; k <= i && k < p.tuong.length; k++) { if (p.tuong[k].diem) phu++; else { chinh++; phu = 0; } }
    if (i >= p.tuong.length) { chinh++; phu = 0; }
    return tenGoc(Math.max(0, chinh)) + (phu ? String(phu) : '');
  }
  let s = '';
  i += 1;
  while (i > 0) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); }
  return s;
}
export const tenTuong = (p: Phong, i: number) => tenGoc(i, p) + '–' + tenGoc(p.khep && i === p.tuong.length - 1 ? 0 : i + 1, p);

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

const chuanGoc = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const LAP_45 = (a: number) => Math.abs(chuanGoc(a - Math.round(a / (Math.PI / 4)) * (Math.PI / 4))) < 1e-6;

/** Góc rẽ từ tường trước sang tường i (radian, dương = rẽ theo chiều kim đồng hồ trên màn hình). */
export function goRe(p: Phong, i: number): number | null {
  const n = p.tuong.length;
  if (i === 0 && !p.khep) return null;
  const truoc = p.tuong[(i - 1 + n) % n];
  if (!truoc || n < 2) return null;
  return chuanGoc(p.tuong[i].huong - truoc.huong);
}

/** Góc trong (độ) tại đỉnh đầu của tường i. */
export function gocTrong(p: Phong, i: number): number | null {
  const r = goRe(p, i);
  if (r === null) return null;
  const g = (Math.PI - chieu(p) * r) * 180 / Math.PI;
  return ((g % 360) + 360) % 360;
}

/** Giải hệ tuyến tính vuông bằng khử Gauss có chọn trụ. */
function giaiHe(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let tru = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[tru][c])) tru = r;
    [M[c], M[tru]] = [M[tru], M[c]];
    const v = M[c][c];
    if (Math.abs(v) < 1e-300) continue;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = M[r][c] / v;
      if (k) for (let k2 = c; k2 <= n; k2++) M[r][k2] -= k * M[c][k2];
    }
  }
  return M.map((r, i) => (Math.abs(r[i]) < 1e-300 ? 0 : r[n] / r[i]));
}

/**
 * Giữ phòng khép kín và giữ các góc đã khoá. Ẩn số: chiều dài tường chưa đo và hướng các tường
 * (trừ tường đầu làm mốc). Mỗi bước Gauss–Newton lấy thay đổi nhỏ nhất (dài tính mm, hướng quy ra mm).
 * Nếu số đo mâu thuẫn thì giữ góc là chính, trả về số mm còn hở.
 */
/**
 * Sửa dữ liệu cũ: phòng đã bị lật gương bằng bản trước, các góc giữ còn ngược dấu với hình đang thấy.
 * Chỉ sửa khi MỌI góc giữ (không thẳng) đều đúng bằng góc hiện tại nhưng ngược dấu.
 */
export function suaGocLat(p: Phong): boolean {
  const ds = p.tuong.map((t, i) => ({ t, r: goRe(p, i) })).filter(x => x.t.khoaGoc && x.t.re !== undefined && x.r !== null && Math.abs(Math.sin(x.t.re!)) > 1e-3);
  if (!ds.length) return false;
  const nguoc = ds.every(x => Math.abs(chuanGoc(x.r! + x.t.re!)) < 0.02 && Math.abs(chuanGoc(x.r! - x.t.re!)) > 0.1);
  if (nguoc) for (const x of ds) x.t.re = -x.t.re!;
  return nguoc;
}

export function giaiKhep(p: Phong, giu?: string): number {
  if (!p.khep || p.tuong.length < 3) return 0;
  suaGocLat(p);
  const T = p.tuong, n = T.length;
  const L = Math.max(500, T.reduce((s, t) => s + t.dai, 0) / n);
  const KG = 30 * L;                                   // trọng số ràng buộc góc
  type An = { k: 'l' | 'h'; i: number; w: number };
  const an: An[] = [];
  T.forEach((t, i) => {
    if (!t.daDo && t.id !== giu) an.push({ k: 'l', i, w: 1 });
    if (i > 0) an.push({ k: 'h', i, w: 1 / (L * L) });
  });
  if (!an.length) return Math.hypot(...saiKhep(p));
  const khoa = T.map((t, i) => (t.khoaGoc && t.re !== undefined ? i : -1)).filter(i => i >= 0);
  const cot = new Map(an.map((a, c) => [a.k + a.i, c]));
  for (let lap = 0; lap < 40; lap++) {
    const r: number[] = [], J: number[][] = [];
    const hx = new Array(an.length).fill(0), hy = new Array(an.length).fill(0);
    let sx = 0, sy = 0;
    T.forEach((t, i) => {
      const c = Math.cos(t.huong), si = Math.sin(t.huong);
      sx += t.dai * c; sy += t.dai * si;
      const cl = cot.get('l' + i); if (cl !== undefined) { hx[cl] = c; hy[cl] = si; }
      const ch = cot.get('h' + i); if (ch !== undefined) { hx[ch] = -t.dai * si; hy[ch] = t.dai * c; }
    });
    r.push(sx, sy); J.push(hx, hy);
    for (const i of khoa) {
      const truoc = (i - 1 + n) % n;
      r.push(chuanGoc(T[i].huong - T[truoc].huong - T[i].re!) * KG);
      const h = new Array(an.length).fill(0);
      const a = cot.get('h' + i), b = cot.get('h' + truoc);
      if (a !== undefined) h[a] += KG;
      if (b !== undefined) h[b] -= KG;
      J.push(h);
    }
    const loi = Math.sqrt(r.reduce((s, v) => s + v * v, 0));
    if (loi < 0.01) break;
    const m = r.length;
    const A = Array.from({ length: m }, (_, x) => Array.from({ length: m }, (_, y) => an.reduce((s, v, c) => s + J[x][c] * v.w * J[y][c], 0)));
    const vet = A.reduce((s, row, k) => s + row[k], 0) / m;
    A.forEach((row, k) => { row[k] += vet * 1e-9 + 1e-12; });
    const y = giaiHe(A, r);
    an.forEach((v, c) => {
      const d = -v.w * J.reduce((s, row, x) => s + row[c] * y[x], 0);
      if (v.k === 'l') T[v.i].dai = Math.max(1, T[v.i].dai + d);
      else T[v.i].huong = chuanGoc(T[v.i].huong + d);
    });
  }
  return Math.hypot(...saiKhep(p));
}

/** Nắn hướng về bội số 90° (gần dưới ngưỡng) hoặc 45°. */
export function nanHuong(a: number, nguong90 = 12, nguong45 = 6): number {
  const v = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
  if (Math.abs(chuanGoc(a - v)) < nguong90 * Math.PI / 180) return chuanGoc(v);
  const q = Math.round(a / (Math.PI / 4)) * (Math.PI / 4);
  if (Math.abs(chuanGoc(a - q)) < nguong45 * Math.PI / 180) return chuanGoc(q);
  return a;
}

/** Khoá các góc đang là bội số 45°, các góc xiên để tự do. */
export function khoaGocChan(p: Phong) {
  p.tuong.forEach((t, i) => {
    const r = goRe(p, i);
    if (r !== null && LAP_45(r)) { t.khoaGoc = true; t.re = r; } else { delete t.khoaGoc; delete t.re; }
  });
}

const lamTron = (p: Phong) => { for (const t of p.tuong) if (!t.daDo) t.dai = Math.round(t.dai); chuanO(p); chuanVat(p); };

/** Khép phòng: thêm tường cuối về đỉnh đầu, nắn hướng (manh: vẽ kéo; yếu: vẽ đa giác), khoá góc chẵn, giải. */
export function khepPhong(p: Phong, manh = true) {
  if (p.khep || p.tuong.length < 2) return;
  const d = dinh(p);
  const [x, y] = d[d.length - 1];
  const dx = p.goc[0] - x, dy = p.goc[1] - y;
  if (Math.hypot(dx, dy) > 1) p.tuong.push({ id: maMoi(), huong: Math.atan2(dy, dx), dai: Math.hypot(dx, dy), daDo: false });
  p.khep = true;
  for (const t of p.tuong) t.huong = manh ? nanHuong(t.huong) : nanHuong(t.huong, 3, 2);
  // Hai tường liền nhau cùng hướng sau khi nắn thì gộp
  for (let i = p.tuong.length - 1; i > 0; i--) {
    const a = p.tuong[i - 1], b = p.tuong[i];
    if (Math.abs(chuanGoc(a.huong - b.huong)) < 1e-6 && !a.daDo && !b.daDo) { a.dai += b.dai; p.tuong.splice(i, 1); }
  }
  khoaGocChan(p);
  giaiKhep(p);
  lamTron(p);
}

/** Đặt chiều dài đo được cho một tường rồi giải lại. */
export function datDai(p: Phong, id: string, dai: number): number {
  const t = p.tuong.find(t => t.id === id);
  if (!t || !(dai > 0)) return 0;
  t.dai = dai; t.daDo = true;
  const lech = giaiKhep(p, id);
  lamTron(p);
  return lech;
}

/** Độ vi phạm: hở khép (mm) và lệch góc khoá lớn nhất (độ). */
export function viPham(p: Phong): { mm: number; doG: number } {
  let doG = 0;
  p.tuong.forEach((t, i) => { const r = goRe(p, i); if (t.khoaGoc && t.re !== undefined && r !== null) doG = Math.max(doG, Math.abs(chuanGoc(r - t.re)) * 180 / Math.PI); });
  return { mm: Math.hypot(...saiKhep(p)), doG };
}

/**
 * Nhập góc trong (độ) tại đỉnh đầu tường i rồi giải lại. Nếu không khép được thì lần lượt nhả các góc
 * tự khoá (không phải góc người dùng nhập), ưu tiên góc kề tường chưa đo và ở xa đỉnh i.
 */
export function datGoc(p: Phong, i: number, doG: number): number {
  const t = p.tuong[i];
  if (!t || !(doG > 0 && doG < 360) || goRe(p, i) === null) return 0;
  const n = p.tuong.length;
  t.re = chuanGoc(chieu(p) * (Math.PI - doG * Math.PI / 180));
  t.khoaGoc = true; t.gocDo = true;
  const ungVien = p.tuong.map((x, k) => k).filter(k => k !== i && p.tuong[k].khoaGoc && !p.tuong[k].gocDo)
    .sort((a, b) => {
      const ke = (k: number) => (!p.tuong[k].daDo || !p.tuong[(k - 1 + n) % n].daDo ? 1 : 0);
      const xa = (k: number) => Math.min((k - i + n) % n, (i - k + n) % n);
      return ke(b) - ke(a) || xa(b) - xa(a);
    });
  const thu = (nha: number[]) => {
    const q: Phong = JSON.parse(JSON.stringify(p));
    for (const k of nha) { delete q.tuong[k].khoaGoc; delete q.tuong[k].re; }
    // Xoay phần sau đỉnh i cho gần nghiệm trước
    const truoc = q.tuong[(i - 1 + n) % n];
    const lech = chuanGoc(truoc.huong + q.tuong[i].re! - q.tuong[i].huong);
    if (i > 0) for (let k = i; k < n; k++) q.tuong[k].huong = chuanGoc(q.tuong[k].huong + lech);
    giaiKhep(q);
    return q;
  };
  let kq = thu([]);
  for (let m = 1; m <= ungVien.length; m++) {
    const v = viPham(kq);
    if (v.mm < 0.5 && v.doG < 0.01) break;
    kq = thu(ungVien.slice(0, m));
  }
  Object.assign(p, kq);
  lamTron(p);
  return viPham(p).mm;
}

export function moGoc(p: Phong, i: number) {
  const t = p.tuong[i]; if (!t) return;
  delete t.khoaGoc; delete t.re; delete t.gocDo;
}

/** Dựng phòng từ danh sách [hướng (độ), dài, khoá góc đầu?]. */
function tuDanhSach(ten: string, goc: Diem, ds: [number, number, boolean?][]): Phong {
  const p: Phong = { id: maMoi(), ten, goc, khep: true, caoTran: 2700, day: 100, o: [],
    tuong: ds.map(([h, l]) => ({ id: maMoi(), huong: chuanGoc(h * Math.PI / 180), dai: Math.round(l), daDo: false })) };
  ds.forEach(([, , k], i) => { const r = goRe(p, i); if (k && r !== null) { p.tuong[i].khoaGoc = true; p.tuong[i].re = r; } });
  return p;
}

export function phongChuNhat(goc: Diem, dai: number, rong: number, ten: string): Phong {
  return tuDanhSach(ten, goc, [[0, dai, true], [90, rong, true], [180, dai, true], [270, rong, true]]);
}

export function phongChuL(goc: Diem, dai: number, rong: number, catDai: number, catRong: number, ten: string): Phong {
  return tuDanhSach(ten, goc, [[0, dai - catDai, true], [90, catRong, true], [0, catDai, true], [90, rong - catRong, true], [180, dai, true], [270, rong, true]]);
}

export type MauHinh = 'tamGiacVuong' | 'tamGiac' | 'binhHanh' | 'hinhThang' | 'nguGiac' | 'lucGiac';
export const TEN_MAU: Record<MauHinh, string> = {
  tamGiacVuong: 'Tam giác vuông', tamGiac: 'Tam giác', binhHanh: 'Hình bình hành',
  hinhThang: 'Hình thang vuông', nguGiac: 'Ngũ giác', lucGiac: 'Lục giác',
};
export function phongMau(m: MauHinh, ten: string): Phong {
  const deu = (k: number, s: number) => Array.from({ length: k }, (_, i) => [i * 360 / k, s] as [number, number]);
  const ds: Record<MauHinh, [number, number, boolean?][]> = {
    tamGiacVuong: [[0, 3000], [90, 3000, true], [225, 3000 * Math.SQRT2]],
    tamGiac: deu(3, 4000),
    binhHanh: [[0, 4000], [60, 3000], [180, 4000], [240, 3000]],
    hinhThang: [[0, 4000], [90, 3000, true], [180, 2500, true], [Math.atan2(-3000, -1500) * 180 / Math.PI, Math.hypot(1500, 3000)]],
    nguGiac: deu(5, 2500),
    lucGiac: deu(6, 2200),
  };
  return tuDanhSach(ten, [0, 0], ds[m]);
}

export const chuVi = (p: Phong) => p.tuong.reduce((s, t) => s + t.dai, 0);

/** Kiểm ô có nằm gọn trong tường không. */
// ---------- Ô cửa: số đo, tự tính, ước ----------
const BO_NGANG: KhoaO[] = ['cachDau', 'rong', 'cachCuoi'];
const BO_DOC: KhoaO[] = ['cachSan', 'cao', 'denTran'];
const boCua = (k: KhoaO) => (BO_NGANG.includes(k) ? BO_NGANG : BO_DOC);

export const CHU_O: Record<KhoaO, string> = {
  cachDau: 'Cách góc', rong: 'Rộng', cachCuoi: 'Cách góc', cao: 'Cao', cachSan: 'Cao bậu (đáy cách sàn)', denTran: 'Từ đỉnh tới trần',
};

/** Giá trị một số của ô (mm). */
export function giaTriO(p: Phong, o: O, k: KhoaO): number {
  const L = p.tuong.find(t => t.id === o.tuong)?.dai ?? 0;
  switch (k) {
    case 'cachDau': return o.cach;
    case 'rong': return o.rong;
    case 'cachCuoi': return L - o.cach - o.rong;
    case 'cachSan': return o.cachSan;
    case 'cao': return o.cao;
    case 'denTran': return p.caoTran - o.cachSan - o.cao;
  }
}

/** 'do' = đã đo, 'tinh' = tự tính từ hai số đo kia, 'uoc' = ước theo hình. */
export function trangThaiO(o: O, k: KhoaO): 'do' | 'tinh' | 'uoc' {
  const d = o.do || [];
  if (d.includes(k)) return 'do';
  return boCua(k).filter(x => x !== k && d.includes(x)).length === 2 ? 'tinh' : 'uoc';
}

/** Tính lại hai số lưu (cách đầu, rộng / bậu, cao) từ các số đã đo; số không đo thì giữ như hình. */
function apDung(p: Phong, o: O, bo: KhoaO[], uuTienDoi: KhoaO) {
  const d = o.do || [], sd = o.soDo || {};
  const L = p.tuong.find(t => t.id === o.tuong)?.dai ?? 0;
  const T = bo === BO_NGANG ? L : p.caoTran;
  const v: Partial<Record<KhoaO, number>> = {};
  for (const k of bo) v[k] = d.includes(k) ? sd[k]! : giaTriO(p, o, k);
  const chuaDo = bo.filter(k => !d.includes(k));
  const doi = chuaDo.length === 1 ? chuaDo[0] : chuaDo.includes(uuTienDoi) ? uuTienDoi : chuaDo[0];
  if (doi) v[doi] = T - bo.filter(k => k !== doi).reduce((s, k) => s + v[k]!, 0);
  if (bo === BO_NGANG) { o.cach = v.cachDau!; o.rong = Math.max(1, v.rong!); }
  else { o.cachSan = v.cachSan!; o.cao = Math.max(1, v.cao!); }
}

/**
 * Nhập một số đo của ô. Mỗi bộ ba (cách đầu + rộng + cách cuối = dài tường; bậu + cao + tới trần = trần)
 * chỉ giữ tối đa hai số đo: nhập số thứ ba thì bỏ số nhập lâu nhất. Số còn lại tự tính.
 * Khi chỉ có một số đo trong bộ thì giữ bề rộng/chiều cao, dời ô.
 */
export function datSoO(p: Phong, o: O, k: KhoaO, v: number) {
  const bo = boCua(k);
  let d = (o.do || []).filter(x => x !== k);
  d.push(k);
  const trong = d.filter(x => bo.includes(x));
  if (trong.length === 3) d = d.filter(x => x !== trong[0]);
  o.do = d;
  o.soDo = { ...(o.soDo || {}), [k]: v };
  for (const x of Object.keys(o.soDo) as KhoaO[]) if (!d.includes(x)) delete o.soDo[x];
  apDung(p, o, bo, k === bo[2] ? bo[0] : bo[2]);
}

/** Bỏ các số đo vị trí ngang (khi kéo ô dọc tường). */
export function boDoNgang(o: O) {
  o.do = (o.do || []).filter(k => k === 'rong' || !BO_NGANG.includes(k));
  if (o.soDo) { delete o.soDo.cachDau; delete o.soDo.cachCuoi; }
}

export function boSoO(o: O, k: KhoaO) {
  o.do = (o.do || []).filter(x => x !== k);
  if (o.soDo) delete o.soDo[k];
}

/** Sau khi tường hoặc trần đổi: giữ đúng các số đã đo, dời/giãn phần chưa đo. */
export function chuanO(p: Phong) {
  for (const o of p.o) {
    if (!o.do?.length) continue;
    apDung(p, o, BO_NGANG, 'cachCuoi');
    apDung(p, o, BO_DOC, 'denTran');
  }
}

/** Mã hiển thị: tự đặt, hoặc D/S/T/O + số thứ tự trong phòng. */
export function maO(p: Phong, o: O): string {
  return o.ma?.trim() || maTuDong(p, o);
}
export function maTuDong(p: Phong, o: O): string {
  const tien = { cuaDi: 'D', cuaSo: 'S', oThoang: 'T', oTrong: 'O' }[o.loai];
  const ds = p.o.filter(x => x.loai === o.loai);
  return tien + ((ds.findIndex(x => x.id === o.id) + 1) || ds.length + 1);
}

/** Kiểu mở thực dùng: cửa sổ mặc định trượt, cửa đi mặc định mở quay. */
export const kieuMoO = (o: O): KieuMo => o.kieuMo || (o.loai === 'cuaSo' ? 'truot' : 'quay');

/** Số cánh thực dùng để vẽ. */
export function soCanhO(o: O): number {
  if (o.soCanh) return o.soCanh;
  if (kieuMoO(o) === 'truot') return 2;
  return o.loai === 'cuaSo' ? (o.rong > 900 ? 2 : 1) : Math.max(1, Math.ceil(o.rong / CANH_TOI_DA));
}

/** Cánh cửa quay rộng tối đa (mm); rộng hơn thì tự thêm cánh. */
export const CANH_TOI_DA = 900;
/** Cánh dưới mức này thì chia "mẹ con": các cánh lớn bằng nhau + 1 cánh nhỏ = 2/3 cánh lớn. */
const CANH_DEU_TU = 700;

/**
 * Bề rộng từng cánh, theo thứ tự từ góc đầu (chưa lật).
 * ≤900: 1 cánh · 900–1400: mẹ con (600+400 khi 1000) · 1400–1800: đôi đều ·
 * 1800–2100: 2 lớn + 1 nhỏ · 2100–2700: 3 đều · … cánh nhỏ lớn dần tới khi bằng cánh lớn.
 */
export function rongCanhO(o: O): number[] {
  const n = soCanhO(o), W = o.rong;
  if (n <= 1) return [W];
  if (kieuMoO(o) === 'truot' || W / n >= CANH_DEU_TU) return Array(n).fill(W / n);
  const lon = W / (n - 1 + 2 / 3);
  return [...Array(n - 1).fill(lon), lon * 2 / 3];
}

export function loiO(p: Phong, o: O): string | null {
  const t = p.tuong.find(t => t.id === o.tuong);
  if (!t) return 'Tường của ô đã bị xoá.';
  if (o.cach < 0 || o.cach + o.rong > t.dai + 0.5) return `${MAC_DINH_O[o.loai].ten} vượt ra ngoài tường.`;
  if (o.cachSan + o.cao > p.caoTran + 0.5) return `${MAC_DINH_O[o.loai].ten} cao quá trần.`;
  return null;
}

/** Tổng kết một phòng. */
/** Những số còn ước (chưa đo, chưa tự tính được) của phòng: tường, cửa, đồ gắn tường. */
export function conThieu(p: Phong): { loai: 'tuong' | 'o' | 'vat'; id: string; ten: string; khoa: string[] }[] {
  const ds: { loai: 'tuong' | 'o' | 'vat'; id: string; ten: string; khoa: string[] }[] = [];
  p.tuong.forEach((t, i) => { if (!t.daDo) ds.push({ loai: 'tuong', id: t.id, ten: `Tường ${tenTuong(p, i)}`, khoa: ['dai'] }); });
  for (const o of p.o) {
    const i = p.tuong.findIndex(t => t.id === o.tuong);
    const ks: KhoaO[] = ['cachDau', 'rong', 'cachCuoi', 'cao'];
    if (o.loai === 'cuaSo' || o.loai === 'oThoang') ks.push('cachSan');
    const thieu = ks.filter(k => trangThaiO(o, k) === 'uoc');
    if (thieu.length) ds.push({ loai: 'o', id: o.id, ten: `${MAC_DINH_O[o.loai].ten} (tường ${tenTuong(p, i)})`, khoa: thieu });
  }
  for (const v of p.vat || []) {
    if (!v.tuong) continue;
    const i = p.tuong.findIndex(t => t.id === v.tuong);
    if (trangThaiVat(v, 'cachDau') === 'uoc') ds.push({ loai: 'vat', id: v.id, ten: `${MON[v.mon]?.ten || 'Đồ'} (tường ${tenTuong(p, i)})`, khoa: ['cachDau'] });
  }
  return ds;
}
export const CHU_THIEU: Record<string, string> = { dai: 'dài', cachDau: 'cách góc đầu', rong: 'rộng', cachCuoi: 'cách góc cuối', cao: 'cao', cachSan: 'cao bậu' };

export function tongKet(p: Phong, ds?: Phong[]) {
  const os = moiO(p, ds);
  const d = dinh(p);
  const daDo = p.tuong.filter(t => t.daDo).length;
  const [ex, ey] = saiKhep(p);
  return {
    soTuong: p.tuong.length, daDo,
    phanTram: p.tuong.length ? Math.round(daDo / p.tuong.length * 100) : 0,
    dienTich: p.khep ? Math.abs(dienTich(d)) / 1e6 : 0,
    chuVi: chuVi(p) / 1000,
    // Diện tích tường đã trừ mọi ô cửa (phần ô nằm dưới trần)
    tuongM2: Math.max(0, chuVi(p) * p.caoTran - os.reduce((s, o) => s + o.rong * Math.max(0, Math.min(p.caoTran, o.cachSan + o.cao) - Math.max(0, o.cachSan)), 0)) / 1e6,
    // Chân tường: chu vi trừ bề rộng cửa đi / ô trống sát sàn
    chanTuong: Math.max(0, chuVi(p) - os.filter(o => (o.loai === 'cuaDi' || o.loai === 'oTrong') && o.cachSan < 10).reduce((s, o) => s + o.rong, 0)) / 1000,
    lech: p.khep ? Math.hypot(ex, ey) : 0,
    loi: p.o.map(o => loiO(p, o)).filter(Boolean) as string[],
  };
}

// ---------- Đồ vật gắn tường ----------
const dongVat = (v: Vat) => v.rong;   // tuongRong: độ dài chiếm dọc tường

/** Khoảng cách từ góc đầu (cachDau) hoặc góc cuối (cachCuoi) tới vật: điểm thì tới tâm, có bề rộng thì tới mép. */
export function giaTriVat(p: Phong, v: Vat, k: KhoaVat, rongTheo = true): number {
  const L = p.tuong.find(t => t.id === v.tuong)?.dai ?? 0;
  const c = v.cach ?? 0;
  if (k === 'cachDau') return c;
  return rongTheo ? L - c - dongVat(v) : L - c;
}
export const trangThaiVat = (v: Vat, k: KhoaVat): 'do' | 'tinh' | 'uoc' => v.do === k ? 'do' : v.do ? 'tinh' : 'uoc';

/** Nhập khoảng cách tới một góc: số đó thành số đo, số kia tự tính. */
export function datSoVat(p: Phong, v: Vat, k: KhoaVat, so: number, diem: boolean) {
  const L = p.tuong.find(t => t.id === v.tuong)?.dai ?? 0;
  v.do = k; v.soDo = so;
  v.cach = k === 'cachDau' ? so : L - so - (diem ? 0 : v.rong);
}
export function chuanVat(p: Phong) {
  for (const v of p.vat || []) {
    if (v.do !== 'cachCuoi' || v.soDo === undefined || !v.tuong) continue;
    const L = p.tuong.find(t => t.id === v.tuong)?.dai ?? 0;
    const diem = MON[v.mon]?.kieu === 'tuongDiem';
    v.cach = L - v.soDo - (diem ? 0 : v.rong);
  }
}

/** Khối lượng hoàn thiện: ốp tường (m², trừ phần cửa trong vùng ốp), len chân (m), sàn (m²), đếm đồ theo nhóm. */
export function tinhHoanThien(p: Phong, ds?: Phong[]) {
  const os = moiO(p, ds);
  let op = 0;
  for (const t of p.tuong) for (const m of [t.opTrong, t.opNgoai]) {
    if (!m) continue;
    const cao = Math.min(m.cao, p.caoTran);
    let s = t.dai * cao;
    for (const o of os) if (o.tuong === t.id) s -= o.rong * Math.max(0, Math.min(cao, o.cachSan + o.cao) - Math.max(0, o.cachSan));
    op += Math.max(0, s);
  }
  const hoSan = os.filter(o => (o.loai === 'cuaDi' || o.loai === 'oTrong') && o.cachSan < 10).reduce((s, o) => s + o.rong, 0);
  const dem: Record<string, number> = {};
  for (const v of p.vat || []) { const m = MON[v.mon]; if (m) dem[m.nhom] = (dem[m.nhom] || 0) + 1; }
  return {
    op: op / 1e6,
    len: p.len ? Math.max(0, chuVi(p) - hoSan) / 1000 : 0,
    san: p.san && p.khep ? Math.abs(dienTich(dinh(p))) / 1e6 : 0,
    dem,
  };
}

// ---------- Điểm đo trên tường (tường không thẳng) ----------
/** Chèn một điểm đo cách đầu tường `cach` mm: tường tách làm 2 đoạn thẳng hàng, điểm sau đó nhập góc được. */
export function themDiem(p: Phong, idT: string, cach: number): string | null {
  const i = p.tuong.findIndex(t => t.id === idT);
  const t = p.tuong[i];
  if (!t || !(cach > 20 && cach < t.dai - 20)) return null;
  const t2: Tuong = { id: maMoi(), huong: t.huong, dai: t.dai - cach, daDo: t.daDo, diem: true, khoaGoc: true, re: 0 };
  t.dai = cach;
  p.tuong.splice(i + 1, 0, t2);
  for (const o of p.o) if (o.tuong === t.id && o.cach >= cach) { o.tuong = t2.id; o.cach -= cach; }
  for (const v of p.vat || []) if (v.tuong === t.id && (v.cach ?? 0) >= cach) { v.tuong = t2.id; v.cach = (v.cach ?? 0) - cach; }
  if (p.cotGoc) p.cotGoc.splice(i + 1, 0, null);
  return t2.id;
}
/** Bỏ điểm đo ở đỉnh đầu tường i: hai đoạn liền lại, giữ tổng số đo. */
export function xoaDiem(p: Phong, i: number) {
  const t2 = p.tuong[i], t = p.tuong[i - 1];
  if (!t2?.diem || !t) return;
  for (const o of p.o) if (o.tuong === t2.id) { o.tuong = t.id; o.cach += t.dai; }
  for (const v of p.vat || []) if (v.tuong === t2.id) { v.tuong = t.id; v.cach = (v.cach ?? 0) + t.dai; }
  t.dai += t2.dai; t.daDo = t.daDo && t2.daDo;
  p.tuong.splice(i, 1);
  if (p.cotGoc) p.cotGoc.splice(i, 1);
}

// ---------- Xoá một tường ----------
/**
 * Xoá tường idT. Phòng khép thì mở ra ngay chỗ đó: chuỗi mới bắt đầu ở đỉnh cuối tường bị xoá và
 * kết thúc ở đỉnh đầu của nó, để vẽ tiếp từ chỗ hở. Chuỗi hở chỉ xoá được tường đầu hoặc tường cuối.
 * Cửa và đồ gắn trên tường đó bị bỏ. Trả về false nếu không xoá được.
 */
export function xoaTuong(p: Phong, idT: string): boolean {
  const n = p.tuong.length, i = p.tuong.findIndex(t => t.id === idT);
  if (i < 0) return false;
  if (!p.khep && i !== 0 && i !== n - 1) return false;
  const d = dinh(p);
  const dau = (t: Tuong) => { delete t.khoaGoc; delete t.re; delete t.gocDo; delete t.diem; };
  p.o = p.o.filter(o => o.tuong !== idT);
  p.vat = (p.vat || []).filter(v => v.tuong !== idT);
  if (p.khep) {
    const k = (i + 1) % n;
    p.goc = [...d[k]] as Diem;
    p.tuong = [...p.tuong.slice(i + 1), ...p.tuong.slice(0, i)];
    if (p.cotGoc) { const c = p.cotGoc; p.cotGoc = Array.from({ length: n }, (_, j) => c[(k + j) % n] ?? null); }
    p.khep = false;
  } else if (i === 0) {
    p.goc = [...d[1]] as Diem;
    p.tuong.shift();
    p.cotGoc?.shift();
  } else {
    p.tuong.pop();
  }
  if (p.tuong[0]) dau(p.tuong[0]);
  return true;
}

// ---------- Cửa dùng chung qua vách ----------
/**
 * Hai phòng cùng tầng sát vách (mặt hai tường đối diện cách nhau không quá bề dày tường): cửa của phòng bên
 * cạnh đục lỗ xuyên qua vách chung. Trả về các ô ảo (chung = tên phòng có cửa) nằm trên tường của p.
 */
export function oChung(p: Phong, ds: Phong[]): O[] {
  if (!p.tuong.length) return [];
  const ra: O[] = [];
  const tuongCua = (q: Phong) => { const d = dinh(q), ch = chieu(q); return q.tuong.map((t, i) => ({ t, a: d[i], u: [Math.cos(t.huong), Math.sin(t.huong)] as Diem, no: phapNgoai(t.huong, ch) })); };
  const tp = tuongCua(p);
  for (const q of ds) {
    if (q.id === p.id || (q.tang || 0) !== (p.tang || 0) || !q.o.length) continue;
    const tq = tuongCua(q);
    for (const o of q.o) {
      if (o.chung) continue;
      const wq = tq.find(w => w.t.id === o.tuong); if (!wq) continue;
      for (const wp of tp) {
        if (wp.no[0] * wq.no[0] + wp.no[1] * wq.no[1] > -0.99) continue;          // phải quay mặt vào nhau
        const kc = (wq.a[0] - wp.a[0]) * wp.no[0] + (wq.a[1] - wp.a[1]) * wp.no[1];   // khe giữa hai mặt trong
        if (kc < -30 || kc > Math.max(p.day, q.day) + 30) continue;
        const X0: Diem = [wq.a[0] + wq.u[0] * o.cach, wq.a[1] + wq.u[1] * o.cach];
        const X1: Diem = [X0[0] + wq.u[0] * o.rong, X0[1] + wq.u[1] * o.rong];
        const t = (X: Diem) => (X[0] - wp.a[0]) * wp.u[0] + (X[1] - wp.a[1]) * wp.u[1];
        const t0 = Math.max(0, Math.min(t(X0), t(X1))), t1 = Math.min(wp.t.dai, Math.max(t(X0), t(X1)));
        if (t1 - t0 < 100) continue;
        // Phòng p đã tự đặt cửa ở đúng chỗ đó thì thôi
        if (p.o.some(x => x.tuong === wp.t.id && Math.min(x.cach + x.rong, t1) - Math.max(x.cach, t0) > (t1 - t0) / 2)) continue;
        ra.push({ ...o, id: 'chung:' + o.id, tuong: wp.t.id, cach: Math.round(t0), rong: Math.round(t1 - t0), vao: !o.vao, chung: q.ten, ma: maO(q, o), do: undefined, soDo: undefined });
        break;
      }
    }
  }
  return ra;
}
/** Mọi ô trên tường của p: ô của chính nó cộng lỗ cửa phòng bên cạnh đục qua vách chung. */
export const moiO = (p: Phong, ds?: Phong[]): O[] => (ds ? [...p.o, ...oChung(p, ds)] : p.o);

// ---------- Vẽ phác (nét tay) ----------
/** Rút gọn đường gấp khúc (Ramer–Douglas–Peucker). */
function rutGon(d: Diem[], eps: number): Diem[] {
  if (d.length < 3) return d.slice();
  const [a, b] = [d[0], d[d.length - 1]];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let xa = -1, kcMax = 0;
  for (let i = 1; i < d.length - 1; i++) {
    const k = L < 1e-9 ? Math.hypot(d[i][0] - a[0], d[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - d[i][1]) - (a[0] - d[i][0]) * (b[1] - a[1])) / L;
    if (k > kcMax) { kcMax = k; xa = i; }
  }
  if (kcMax <= eps) return [a, b];
  return [...rutGon(d.slice(0, xa + 1), eps).slice(0, -1), ...rutGon(d.slice(xa), eps)];
}

/**
 * Nắn một nét vẽ tay thành chuỗi tường: rút gọn thành các đoạn thẳng, nắn hướng về 90°/45°, gộp đoạn cùng
 * hướng, bỏ đoạn quá ngắn, làm tròn 10 mm. Đầu cuối gần đầu đầu (dưới `khepTu` mm) thì coi là phòng khép.
 */
export function nanNet(net: Diem[], khepTu: number): { goc: Diem; tuong: { huong: number; dai: number }[]; khep: boolean } | null {
  const sach: Diem[] = [];
  for (const q of net) if (!sach.length || Math.hypot(q[0] - sach[sach.length - 1][0], q[1] - sach[sach.length - 1][1]) > 5) sach.push(q);
  if (sach.length < 2) return null;
  const xs = sach.map(q => q[0]), ys = sach.map(q => q[1]);
  const cheo = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  if (cheo < 300) return null;
  const dau = sach[0], cuoi = sach[sach.length - 1];
  const khep = sach.length > 3 && Math.hypot(cuoi[0] - dau[0], cuoi[1] - dau[1]) < Math.max(khepTu, cheo * 0.12);
  let d = rutGon(sach, Math.max(120, cheo * 0.045));
  if (khep) d = d.slice(0, -1);
  const ngan = Math.max(200, cheo * 0.06);
  let ds = d.slice(1).map((q, i) => { const dx = q[0] - d[i][0], dy = q[1] - d[i][1]; return { huong: nanHuong(Math.atan2(dy, dx), 30, 12), dx, dy }; });
  // độ dài = hình chiếu lên hướng đã nắn; bỏ đoạn ngắn, gộp đoạn liền nhau cùng hướng
  let tuong: { huong: number; dai: number }[] = [];
  for (const s of ds) {
    const dai = s.dx * Math.cos(s.huong) + s.dy * Math.sin(s.huong);
    if (dai < ngan) continue;
    const truoc = tuong[tuong.length - 1];
    if (truoc && Math.abs(Math.atan2(Math.sin(truoc.huong - s.huong), Math.cos(truoc.huong - s.huong))) < 1e-6) truoc.dai += dai;
    else tuong.push({ huong: s.huong, dai });
  }
  if (khep && tuong.length >= 2) {   // đoạn cuối trùng hướng đoạn đầu thì gộp
    const a = tuong[0], b = tuong[tuong.length - 1];
    if (Math.abs(Math.atan2(Math.sin(a.huong - b.huong), Math.cos(a.huong - b.huong))) < 1e-6) { a.dai += b.dai; tuong.pop(); }
  }
  tuong = tuong.map(t => ({ huong: t.huong, dai: Math.round(t.dai / 10) * 10 }));
  void ds; ds = [];
  if (!tuong.length) return null;
  return { goc: [Math.round(d[0][0] / 10) * 10, Math.round(d[0][1] / 10) * 10], tuong, khep: khep && tuong.length >= 2 };
}
