import type { Diem, HinhPhong, O, Phong } from './kieu.ts';

/** Đỉnh phòng theo chiều kim đồng hồ trên màn hình (y hướng xuống), bắt đầu góc trên trái. */
export function dinh(h: HinhPhong): Diem[] {
  if (h.kieu === 'chuNhat') return [[0, 0], [h.dai, 0], [h.dai, h.rong], [0, h.rong]];
  const { dai, rong, catDai, catRong } = h;
  return [[0, 0], [dai - catDai, 0], [dai - catDai, catRong], [dai, catRong], [dai, rong], [0, rong]];
}

export function hinhHopLe(h: HinhPhong): string | null {
  if (!(h.dai > 0 && h.rong > 0)) return 'Nhập chiều dài và rộng phòng.';
  if (h.kieu === 'chuL' && !(h.catDai > 0 && h.catDai < h.dai && h.catRong > 0 && h.catRong < h.rong))
    return 'Phần cắt góc chữ L phải nhỏ hơn kích thước phòng.';
  return null;
}

export interface Tuong { i: number; a: Diem; b: Diem; dai: number; ten: string }

const CHU = 'ABCDEFGHIJKLMNOP';
export function dsTuong(h: HinhPhong): Tuong[] {
  const d = dinh(h);
  return d.map((a, i) => {
    const b = d[(i + 1) % d.length];
    return { i, a, b, dai: Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])), ten: CHU[i] + '–' + CHU[(i + 1) % d.length] };
  });
}

/** Diện tích (mm²) theo công thức dây giày. */
export function dienTich(d: Diem[]): number {
  let s = 0;
  for (let i = 0; i < d.length; i++) {
    const [x1, y1] = d[i], [x2, y2] = d[(i + 1) % d.length];
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s) / 2;
}

export const chuVi = (h: HinhPhong) => dsTuong(h).reduce((s, t) => s + t.dai, 0);

/** Phần diện tích ô (mm²) rơi vào dải ốp [0, caoOp] của tường dài L. */
export function phanOTrongDaiOp(o: O, daiTuong: number, caoOp: number): number {
  const x = Math.max(0, Math.min(daiTuong, o.cachGoc + o.rong) - Math.max(0, o.cachGoc));
  const y = Math.max(0, Math.min(caoOp, o.cachSan + o.cao) - Math.max(0, o.cachSan));
  return x * y;
}

/** Chiều rộng ô sát sàn (cửa đi, ô trống) trên một tường: không chạy phào qua chỗ này. */
export const rongSatSan = (p: Phong, tuong?: number) =>
  p.o.filter(o => o.cachSan === 0 && o.loai !== 'cuaSo' && (tuong === undefined || o.tuong === tuong))
    .reduce((s, o) => s + o.rong, 0);

/** Kiểm tra ô có nằm gọn trên tường và trong chiều cao trần không. */
export function loiO(o: O, p: Phong): string | null {
  const t = dsTuong(p.hinh)[o.tuong];
  if (!t) return 'Tường không còn tồn tại.';
  if (!(o.rong > 0 && o.cao > 0)) return 'Nhập rộng và cao.';
  if (o.cachGoc < 0 || o.cachGoc + o.rong > t.dai) return `Ô vượt quá tường ${t.ten} (dài ${t.dai} mm).`;
  if (o.cachSan + o.cao > p.caoTran) return 'Ô cao quá trần.';
  return null;
}
