// Hình học đồ vật trong phòng: khung chiếm chỗ, áp sát tường, khoảng cách tới tường, rải đèn.
import { MON, type Mon } from './danhmuc.ts';
import { dinh, maMoi, type Diem, type Phong, type Vat } from './mohinh.ts';
import { apThang, thangMacDinh } from './thang.ts';

/** Hình tường dùng chung với bản vẽ (a, b: hai đầu mặt trong; u: hướng dọc; no: pháp tuyến ra ngoài). */
export interface TuongHinh { t: { id: string; dai: number }; a: Diem; b: Diem; u: Diem; no: Diem }

const cong = (a: Diem, b: Diem): Diem => [a[0] + b[0], a[1] + b[1]];
const nhan = (a: Diem, k: number): Diem => [a[0] * k, a[1] * k];
const dot = (a: Diem, b: Diem) => a[0] * b[0] + a[1] * b[1];

export interface Khung { tam: Diem; u: Diem; v: Diem; hr: number; hs: number; goc: Diem[] }

/**
 * Khung của vật: tâm, trục ngang u (theo bề rộng), trục v (theo bề sâu, hướng "ra trước").
 * Mặt sau (−v) là phía dựa tường: đầu giường, lưng sofa, lưng tủ.
 */
export function khungVat(ws: TuongHinh[], v: Vat): Khung | null {
  const hr = v.rong / 2, hs = Math.max(v.sau, 1) / 2;
  let tam: Diem, u: Diem, vv: Diem;
  if (v.tuong) {
    const w = ws.find(w => w.t.id === v.tuong);
    if (!w) return null;
    const vao = nhan(w.no, -1);
    const diem = MON[v.mon]?.kieu === 'tuongDiem';
    const doc = diem ? (v.cach ?? 0) : (v.cach ?? 0) + hr;
    tam = cong(cong(w.a, nhan(w.u, doc)), nhan(vao, hs));
    u = w.u; vv = vao;
  } else {
    const g = (v.goc || 0) * Math.PI / 180;
    tam = [v.x ?? 0, v.y ?? 0];
    u = [Math.cos(g), Math.sin(g)];
    vv = nhan([-Math.sin(g), Math.cos(g)], v.lat ? -1 : 1);
  }
  const goc = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => cong(tam, cong(nhan(u, a * hr), nhan(vv, b * hs))));
  return { tam, u, v: vv, hr, hs, goc };
}

/** Điểm q có nằm trong khung vật không (nới thêm `them` mm). */
export function trongKhung(k: Khung, q: Diem, them = 0) {
  const r: Diem = [q[0] - k.tam[0], q[1] - k.tam[1]];
  return Math.abs(dot(r, k.u)) <= k.hr + them && Math.abs(dot(r, k.v)) <= k.hs + them;
}

/** Tia từ p theo hướng d: khoảng cách tới mặt trong tường gần nhất. */
export function tia(ws: TuongHinh[], p: Diem, d: Diem): number | null { return tiaTuong(ws, p, d)?.t ?? null; }

/** Như tia nhưng trả cả id tường bị chạm. */
export function tiaTuong(ws: TuongHinh[], p: Diem, d: Diem): { t: number; id: string } | null {
  let tot: number | null = null, id = '';
  for (const w of ws) {
    const e: Diem = [w.b[0] - w.a[0], w.b[1] - w.a[1]];
    const den = d[0] * e[1] - d[1] * e[0];
    if (Math.abs(den) < 1e-9) continue;
    const ap: Diem = [w.a[0] - p[0], w.a[1] - p[1]];
    const t = (ap[0] * e[1] - ap[1] * e[0]) / den;
    const s = (ap[0] * d[1] - ap[1] * d[0]) / den;
    if (t > 1e-6 && s >= -1e-6 && s <= 1 + 1e-6 && (tot === null || t < tot)) { tot = t; id = w.t.id; }
  }
  return tot === null ? null : { t: tot, id };
}

/** Bốn khoảng cách từ mép vật tới tường theo trục của vật: trước, sau, phải, trái. */
export function khoangCach(ws: TuongHinh[], v: Vat) {
  const k = khungVat(ws, v);
  if (!k || v.tuong) return [];
  const huong: [Diem, number][] = [[k.v, k.hs], [nhan(k.v, -1), k.hs], [k.u, k.hr], [nhan(k.u, -1), k.hr]];
  return huong.map(([d, h], i) => {
    const r = tiaTuong(ws, k.tam, d);
    if (r === null || r.t < h) return null;
    const t = r.t;
    return { i, d, tu: cong(k.tam, nhan(d, h)), den: cong(k.tam, nhan(d, t)), kc: t - h, tuong: r.id };
  }).filter(Boolean) as { i: number; d: Diem; tu: Diem; den: Diem; kc: number; tuong: string }[];
}

/** Dời vật tự do để mép gần tường nhất áp sát nếu chỉ còn cách dưới `nguong` mm. */
export function apSat(ws: TuongHinh[], v: Vat, nguong = 150): Vat {
  let k = khungVat(ws, v);
  if (!k || v.tuong) return v;
  let x = v.x!, y = v.y!;
  for (let lan = 0; lan < 2; lan++) {           // hai lượt: góc phòng áp được cả hai tường
    let tot: { d: number; vao: Diem } | null = null;
    for (const w of ws) {
      const vao = nhan(w.no, -1);
      const doc = dot([k.tam[0] - w.a[0], k.tam[1] - w.a[1]], w.u);
      if (doc < -k.hr || doc > w.t.dai + k.hr) continue;
      const d = Math.min(...k.goc.map(c => dot([c[0] - w.a[0], c[1] - w.a[1]], vao)));
      if (d < nguong && d > -Math.max(k.hr, k.hs) && Math.abs(d) > 0.5 && (!tot || Math.abs(d) < Math.abs(tot.d))) tot = { d, vao };
    }
    if (!tot) break;
    x -= tot.vao[0] * tot.d; y -= tot.vao[1] * tot.d;
    k = khungVat(ws, { ...v, x, y })!;
  }
  return { ...v, x: Math.round(x), y: Math.round(y) };
}

/** Khi mới chạm đặt gần tường: xoay để lưng vật dựa vào tường đó. */
export function quayTheoTuong(ws: TuongHinh[], q: Diem, xa = 700): number | null {
  let tot: { d: number; w: TuongHinh } | null = null;
  for (const w of ws) {
    const doc = dot([q[0] - w.a[0], q[1] - w.a[1]], w.u);
    if (doc < 0 || doc > w.t.dai) continue;
    const d = -dot([q[0] - w.a[0], q[1] - w.a[1]], w.no);
    if (d >= 0 && d < xa && (!tot || d < tot.d)) tot = { d, w };
  }
  if (!tot) return null;
  const vao = nhan(tot.w.no, -1);
  return Math.round(Math.atan2(-vao[0], vao[1]) * 180 / Math.PI);
}

/** Tạo vật mới từ danh mục, kích thước và độ cao đã quy theo trần phòng. */
export function taoVat(mon: Mon, p: Phong, them: Partial<Vat>): Vat {
  let cao = mon.cao, cachSan = mon.cachSan;
  if (mon.hetTran) { cachSan = 0; cao = p.caoTran; }
  else if (mon.tran) cachSan = p.caoTran - cao;
  const v: Vat = { id: maMoi(), mon: mon.k, rong: mon.rong, sau: mon.sau, cao, cachSan, ...them };
  if (mon.hinh === 'cauThang' && !v.thang) apThang(v, thangMacDinh(mon.rong, mon.sau));
  return v;
}

const trongDaGiac = (d: Diem[], q: Diem) => {
  let c = false;
  for (let i = 0, j = d.length - 1; i < d.length; j = i++) {
    const [xi, yi] = d[i], [xj, yj] = d[j];
    if ((yi > q[1]) !== (yj > q[1]) && q[0] < (xj - xi) * (q[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const cachMep = (d: Diem[], q: Diem) => {
  let m = Infinity;
  for (let i = 0; i < d.length; i++) {
    const a = d[i], b = d[(i + 1) % d.length];
    const ab: Diem = [b[0] - a[0], b[1] - a[1]], L2 = dot(ab, ab) || 1;
    const t = Math.max(0, Math.min(1, dot([q[0] - a[0], q[1] - a[1]], ab) / L2));
    m = Math.min(m, Math.hypot(q[0] - a[0] - ab[0] * t, q[1] - a[1] - ab[1] * t));
  }
  return m;
};

/** Điểm rải đèn đều theo lưới trong lòng phòng, cách tường ít nhất nửa bước. */
export function diemRai(p: Phong, theo: 'soLuong' | 'khoangCach', so: number): Diem[] {
  const d = dinh(p);
  if (!p.khep || d.length < 3) return [];
  const xs = d.map(q => q[0]), ys = d.map(q => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const luoi = (b: number) => {
    const out: Diem[] = [];
    const nx = Math.max(1, Math.round((x1 - x0) / b)), ny = Math.max(1, Math.round((y1 - y0) / b));
    const bx = (x1 - x0) / nx, by = (y1 - y0) / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const q: Diem = [x0 + bx * (i + 0.5), y0 + by * (j + 0.5)];
      if (trongDaGiac(d, q) && cachMep(d, q) >= Math.min(bx, by) * 0.35) out.push([Math.round(q[0]), Math.round(q[1])]);
    }
    return out;
  };
  if (theo === 'khoangCach') return luoi(Math.max(300, so));
  // Tìm bước lưới cho số điểm gần nhất (không ít hơn) số đèn cần
  let tot = luoi(Math.max(x1 - x0, y1 - y0));
  for (let b = Math.max(x1 - x0, y1 - y0); b >= 250; b *= 0.96) {
    const l = luoi(b);
    if (l.length >= so) { tot = l; break; }
    tot = l;
  }
  return tot;
}
