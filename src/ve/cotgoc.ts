// Cột góc đưa ra: mỗi góc phòng có thể có cột nhô vào trong (ngang theo tường đi ra, dọc theo tường đi vào).
import { dinh, type Diem, type Phong } from './mohinh.ts';

export const cotGoc = (p: Phong, j: number): [number, number] | null => {
  const c = p.cotGoc?.[j];
  return c && (c[0] > 0 || c[1] > 0) ? c : null;
};

/** Bề ngang cột góc che ở hai đầu mặt trong của tường i: [đầu, cuối]. */
export function cotGocCua(p: Phong, i: number): [number, number] {
  const n = p.tuong.length;
  const dau = cotGoc(p, i), cuoi = p.khep || i + 1 < n ? cotGoc(p, (i + 1) % n) : null;
  return [dau ? dau[0] : 0, cuoi ? cuoi[1] : 0];
}

/** Đa giác cột góc j (mm), nằm trong phòng. */
export function hinhCotGoc(p: Phong, j: number): Diem[] | null {
  const c = cotGoc(p, j);
  const n = p.tuong.length;
  if (!c || !p.khep || n < 3) return null;
  const v = dinh(p)[j];
  const ra = p.tuong[j].huong, vao = p.tuong[(j - 1 + n) % n].huong;
  const u: Diem = [Math.cos(ra), Math.sin(ra)], w: Diem = [-Math.cos(vao), -Math.sin(vao)];
  const [ng, dc] = c;
  return [v, [v[0] + u[0] * ng, v[1] + u[1] * ng], [v[0] + u[0] * ng + w[0] * dc, v[1] + u[1] * ng + w[1] * dc], [v[0] + w[0] * dc, v[1] + w[1] * dc]];
}
