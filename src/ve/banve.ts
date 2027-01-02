// Vùng vẽ SVG: vẽ tường bằng cách kéo, chọn, đặt cửa, số đo theo mức DIM. Toạ độ thế giới mm → màn hình px.
import { html } from 'htm/preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { MON, mauOp, mauSan, type Hinh } from './danhmuc.ts';
import { hinhCotGoc } from './cotgoc.ts';
import { hinhThang, khungVe, layThang, vachBac } from './thang.ts';
import { apSat, khoangCach, khungVat, quayTheoTuong, taoVat, trongKhung, type Khung } from './vat.ts';
import { giaTriVat, trangThaiVat, type KhoaVat, type Vat, chieu, dinh, giaTriO, gocTrong, kieuMoO, maO, rongCanhO, soCanhO, trangThaiO, type KhoaO, MAC_DINH_O, nanHuong, phapNgoai, tenGoc, type Diem, type LoaiO, type O, type Phong } from './mohinh.ts';

export type CongCu = 'chon' | 've' | 'dat' | 'cot' | 'do' | 'tong';
export type Chon = { kieu: 'tuong'; id: string } | { kieu: 'o'; id: string } | { kieu: 'vat'; id: string } | { kieu: 'phong' } | null;
export interface Bong { tuong: string; cach: number; loai: LoaiO; daGo?: boolean }

interface Props {
  p: Phong;
  oChung?: O[];      // lỗ cửa phòng bên cạnh đục qua vách chung
  congCu: CongCu;
  veKieu: 'tuong' | 'daGiac' | 'net';
  onNet?: (net: Diem[], khepTu: number) => void;   // vẽ phác: nét tay xong thì nắn thành tường
  hienGoc: boolean;
  onChamGoc: (i: number) => void;
  onChamSoO: (id: string, k: KhoaO) => void;
  dim: 0 | 1 | 2 | 3;
  chon: Chon;
  sangSo: string | null;                 // tường đang nhập số
  datMon: string;
  bongVat: Vat | null;
  onBongVat: (v: Vat | null) => void;
  onDoiVat: (id: string, v: Vat, xong: boolean) => void;
  onChamKc: (id: string, huong: Diem, kc: number) => void;
  onChamSoVat: (id: string, k: KhoaVat) => void;
  bong: Bong | null;
  onBong: (b: Bong | null) => void;
  onChon: (c: Chon) => void;
  onChamSo: (idTuong: string) => void;
  onChamSoNgoai?: (idTuong: string, ngoai: number) => void;   // DIM 3: gõ kích thước phủ bì
  onVe: (seg: { tu: Diem | null; huong: number; dai: number; khep: boolean }) => void;
  onDoiO: (id: string, cach: number, xong: boolean) => void;
  onNhac: (s: string) => void;
  vuaKhung: number;
  vienGiat?: number;                     // rộng viền trần giật cấp
  chamNen?: ((q: Diem) => void) | null;  // chế độ chạm nền (ghim, đo 2 điểm)
  ghim?: { id: string; x: number; y: number; so: number }[];
  onChamGhim?: (id: string) => void;
  doDiem?: Diem[];
  onChamCot?: (j: number) => void;     // công cụ Cột: chạm góc = đưa ra / thu cột góc
  mcThang?: { id: string; i: number | null } | null;   // đang xem mặt cắt gầm cầu thang: vẽ đường MC
  gocSang?: number | null;             // góc đang hỏi cột góc                      // đổi số này để ép vừa khung
}

type View = { s: number; tx: number; ty: number };
const R_CHAM = 26;                       // bán kính bắt điểm (px)

const cong = (a: Diem, b: Diem): Diem => [a[0] + b[0], a[1] + b[1]];
const nhan = (a: Diem, k: number): Diem => [a[0] * k, a[1] * k];
const dot = (a: Diem, b: Diem) => a[0] * b[0] + a[1] * b[1];
const huongV = (a: number): Diem => [Math.cos(a), Math.sin(a)];

/** Hình học vẽ của một phòng (mm). */
export function hinhPhong(p: Phong) {
  const d = dinh(p);
  const n = p.tuong.length;
  const ch = chieu(p);
  const tuong = p.tuong.map((t, i) => {
    const a = d[i];
    const u = huongV(t.huong);
    const b = cong(a, nhan(u, t.dai));
    const no = phapNgoai(t.huong, ch);
    return { t, i, a, b, u, no };
  });
  // Đỉnh ngoài tại mỗi góc nối hai tường (giao hai đường mép ngoài)
  const goc = d.map((v, j) => {
    const truoc = p.khep ? tuong[(j - 1 + n) % n] : tuong[j - 1];
    const sau = tuong[j];
    if (!truoc || !sau || n < 2) return null;
    const n1 = truoc.no, n2 = sau.no;
    const k = 1 + dot(n1, n2);
    if (k < 0.05) return null;
    const m = cong(v, nhan(cong(n1, n2), p.day / k));
    return { v, m, p1: cong(v, nhan(n1, p.day)), p2: cong(v, nhan(n2, p.day)), loi: dot(cong(n1, n2), [0, 0]) };
  });
  return { d, ch, tuong, goc };
}

export function BanVe(pr: Props) {
  const { p, congCu, dim, chon } = pr;
  const svg = useRef<SVGSVGElement>(null);
  const [kt, setKt] = useState<[number, number]>([0, 0]);
  const [v, setV] = useState<View>({ s: 0.12, tx: 100, ty: 100 });
  const [ve, setVe] = useState<{ tu: Diem; den: Diem; khep: boolean; moi: boolean } | null>(null);
  const [net, setNet] = useState<Diem[] | null>(null);   // nét tay đang vẽ (vẽ phác)
  const netR = useRef<Diem[] | null>(null);
  const keoO = useRef<{ id: string; lech: number } | null>(null);
  const keoV = useRef<{ id: string; lech: Diem; dau: Vat; xoay?: { tam: Diem; g0: number; a0: number } } | null>(null);
  const tro = useRef(new Map<number, { x: number; y: number }>());
  const pan = useRef<{ x: number; y: number; v: View; kc?: number; tam?: Diem } | null>(null);
  const daKeo = useRef(false);
  const [dauDG, setDauDG] = useState<Diem | null>(null);   // điểm đầu đa giác khi phòng còn trống
  const [hover, setHover] = useState<Diem | null>(null);
  const daGiac = congCu === 've' && pr.veKieu === 'daGiac';
  useEffect(() => { setDauDG(null); setHover(null); }, [p.id, congCu, pr.veKieu, p.tuong.length === 0]);

  const S = (q: Diem): Diem => [q[0] * v.s + v.tx, q[1] * v.s + v.ty];
  const W = (x: number, y: number): Diem => [(x - v.tx) / v.s, (y - v.ty) / v.s];
  const toaDo = (e: PointerEvent | WheelEvent): [number, number] => {
    const r = svg.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => { const r = svg.current!.getBoundingClientRect(); setKt([r.width, r.height]); });
    ro.observe(svg.current!);
    return () => ro.disconnect();
  }, []);

  // Vừa khung: khi đổi phòng, khi được yêu cầu
  const vuaKhung = () => {
    const d = dinh(p);
    const [w, h] = kt;
    if (!w || !h) return;
    if (!d.length || (d.length === 1 && !p.tuong.length)) { setV({ s: 0.12, tx: w / 2 - p.goc[0] * 0.12, ty: h / 2 - p.goc[1] * 0.12 }); return; }
    const xs = d.map(q => q[0]), ys = d.map(q => q[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const le = 90, tren = 130, duoi = 110;           // chừa chỗ dòng gợi ý, thông báo, thanh dưới
    const s = Math.min((w - 2 * le) / Math.max(x1 - x0, 1500), (h - tren - duoi) / Math.max(y1 - y0, 1500), 0.5);
    setV({ s, tx: w / 2 - (x0 + x1) / 2 * s, ty: tren + (h - tren - duoi) / 2 - (y0 + y1) / 2 * s });
  };
  useEffect(vuaKhung, [p.id, kt[0] > 0 && kt[1] > 0, pr.vuaKhung]);

  const H = hinhPhong(p);
  const monDat = MON[pr.datMon] || MON.cuaDi;
  const loaiDat: LoaiO = monDat.loaiO || 'cuaDi';
  const vats = p.vat || [];
  const dCuoi = H.d[H.d.length - 1];
  const dau = p.goc;

  // ---------- Chạm & kéo ----------
  const tuongGan = (q: Diem): { i: number; cach: number } | null => {
    let tot: { i: number; cach: number; kc: number } | null = null;
    for (const w of H.tuong) {
      const rel: Diem = [q[0] - w.a[0], q[1] - w.a[1]];
      const doc = dot(rel, w.u);
      if (doc < -50 || doc > w.t.dai + 50) continue;
      const ngang = dot(rel, w.no);           // dương = phía ngoài
      const kc = ngang > 0 && ngang < p.day ? 0 : Math.min(Math.abs(ngang), Math.abs(ngang - p.day));
      if (kc * v.s < 18 && (!tot || kc < tot.kc)) tot = { i: w.i, cach: doc, kc };
    }
    return tot;
  };

  /** Đặt vật: chạm tạo bóng (hoặc nắm bóng đang có), kéo để dời. */
  const batDauDatVat = (q: Diem, x: number, y: number) => {
    const b = pr.bongVat;
    const kb = b && khungVat(H.tuong, b);
    if (b && kb && trongKhung(kb, q, 8 / v.s)) {
      keoV.current = { id: '__bong', lech: b.tuong ? [0, 0] : [q[0] - kb.tam[0], q[1] - kb.tam[1]], dau: b };
      return;
    }
    if (monDat.kieu === 'tuDo') {
      if (!p.khep) { pr.onNhac('Khép phòng trước rồi mới đặt đồ.'); return; }
      const goc = quayTheoTuong(H.tuong, q) ?? 0;
      const moi = apSat(H.tuong, taoVat(monDat, p, { id: '__bong', x: Math.round(q[0]), y: Math.round(q[1]), goc }));
      pr.onBongVat(moi);
      keoV.current = { id: '__bong', lech: [q[0] - moi.x!, q[1] - moi.y!], dau: moi };
      return;
    }
    const g = tuongGan(q);
    if (!g) { pr.onNhac('Chạm sát lên một bức tường'); pan.current = { x, y, v }; return; }
    const w = H.tuong[g.i];
    const moi = taoVat(monDat, p, { id: '__bong', tuong: w.t.id });
    if (monDat.hetTuong) { moi.rong = Math.round(w.t.dai); moi.cach = 0; }
    else moi.cach = viTriTuong(moi, w.t.dai, g.cach);
    pr.onBongVat(moi);
    keoV.current = { id: '__bong', lech: [0, 0], dau: moi };
  };
  /** Vị trí dọc tường (tâm với món điểm, mép gần với món có bề rộng), làm tròn 10 mm, cột góc hút về góc. */
  const viTriTuong = (vt: Vat, L: number, doc: number) => {
    const m = MON[vt.mon];
    if (m?.kieu === 'tuongDiem') return Math.round(Math.min(Math.max(0, doc), L) / 10) * 10;
    if (m?.gocTuong) return doc < L / 2 ? 0 : Math.max(0, Math.round(L - vt.rong));
    return Math.round(Math.min(Math.max(0, doc - vt.rong / 2), Math.max(0, L - vt.rong)) / 10) * 10;
  };
  const keoVatDen = (q: Diem) => {
    const k = keoV.current!;
    const goc = k.id === '__bong' ? pr.bongVat : vats.find(x => x.id === k.id);
    if (!goc) return;
    let moi: Vat;
    if (k.xoay) {
      const a = Math.atan2(q[1] - k.xoay.tam[1], q[0] - k.xoay.tam[0]) * 180 / Math.PI;
      moi = { ...goc, goc: ((Math.round((k.xoay.g0 + a - k.xoay.a0) / 5) * 5) % 360 + 360) % 360 };
    } else if (goc.tuong) {
      const w = H.tuong.find(w => w.t.id === goc.tuong);
      if (!w || MON[goc.mon]?.hetTuong) return;
      const doc = dot([q[0] - w.a[0], q[1] - w.a[1]], w.u);
      moi = { ...goc, cach: viTriTuong(goc, w.t.dai, doc), do: undefined, soDo: undefined };
    } else {
      moi = apSat(H.tuong, { ...goc, x: Math.round((q[0] - k.lech[0]) / 10) * 10, y: Math.round((q[1] - k.lech[1]) / 10) * 10 });
    }
    if (k.id === '__bong') pr.onBongVat(moi); else pr.onDoiVat(k.id, moi, false);
  };

  const xuong = (e: PointerEvent) => {
    try { (e.target as Element).setPointerCapture?.(e.pointerId); } catch { /* con trỏ đã nhả */ }
    const [x, y] = toaDo(e);
    if (e.isPrimary) tro.current.clear();   // ngón/chuột đầu tiên: bỏ các con trỏ kẹt (mất pointerup)
    tro.current.set(e.pointerId, { x, y });
    daKeo.current = false;
    if (tro.current.size === 2) {           // hai ngón: kéo + thu phóng
      setVe(null); setNet(null); netR.current = null;
      const [a, b] = [...tro.current.values()];
      pan.current = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v, kc: Math.hypot(a.x - b.x, a.y - b.y) };
      return;
    }
    if (e.button === 1 || e.button === 2) { pan.current = { x, y, v }; return; }
    const q = W(x, y);
    if (daGiac) {
      if (p.khep) pr.onNhac('Phòng đã khép. Bấm + Phòng để vẽ phòng khác, hoặc Xoá trắng để vẽ lại.');
      pan.current = { x, y, v };
      return;
    }
    if (congCu === 've' && pr.veKieu === 'net') {
      if (p.tuong.length) { pr.onNhac('Phòng đã có tường. Bấm + Phòng để phác phòng khác, hoặc Xoá trắng để phác lại.'); pan.current = { x, y, v }; return; }
      netR.current = [q]; setNet([q]); return;
    }
    if (congCu === 've') {
      if (!p.tuong.length) { setVe({ tu: q, den: q, khep: false, moi: true }); return; }
      if (p.khep) { pr.onNhac('Phòng đã khép. Bấm + Phòng để vẽ phòng khác, hoặc Xoá trắng để vẽ lại.'); pan.current = { x, y, v }; return; }
      const [cx, cy] = S(dCuoi);
      if (Math.hypot(cx - x, cy - y) <= R_CHAM) { setVe({ tu: dCuoi, den: dCuoi, khep: false, moi: false }); return; }
      pr.onNhac('Vẽ tiếp từ chấm cam ở đầu tường cuối.');
      pan.current = { x, y, v };
      return;
    }
    if (congCu === 'dat' && monDat.kieu !== 'o') { batDauDatVat(q, x, y); return; }
    if (congCu === 'dat') {
      const g = tuongGan(q);
      if (g) {
        const w = H.tuong[g.i];
        const r = MAC_DINH_O[loaiDat].rong;
        pr.onBong({ tuong: w.t.id, loai: loaiDat, cach: Math.round(Math.min(Math.max(0, g.cach - r / 2), Math.max(0, w.t.dai - r)) / 10) * 10 });
        keoO.current = { id: '__bong', lech: r / 2 };
        return;
      }
      pan.current = { x, y, v };
      return;
    }
    pan.current = { x, y, v };
  };

  const di = (e: PointerEvent) => {
    if (daGiac && !p.khep && e.pointerType === 'mouse') { const [hx, hy] = toaDo(e); setHover(W(hx, hy)); }
    if (!tro.current.has(e.pointerId)) return;
    const [x, y] = toaDo(e);
    const cu = tro.current.get(e.pointerId)!;
    if (Math.hypot(cu.x - x, cu.y - y) > 3) daKeo.current = true;
    tro.current.set(e.pointerId, { x, y });
    if (tro.current.size === 2 && pan.current?.kc) {
      const [a, b] = [...tro.current.values()];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const k = Math.hypot(a.x - b.x, a.y - b.y) / pan.current.kc;
      const v0 = pan.current.v, s = Math.min(2, Math.max(0.01, v0.s * k));
      const wx = (pan.current.x - v0.tx) / v0.s, wy = (pan.current.y - v0.ty) / v0.s;
      setV({ s, tx: mx - wx * s, ty: my - wy * s });
      return;
    }
    const q = W(x, y);
    if (netR.current) { netR.current.push(q); setNet(netR.current.slice()); return; }
    if (ve) {
      let den = q, khep = false;
      const [sx, sy] = S(dau);
      if (!ve.moi && p.tuong.length >= 2 && Math.hypot(sx - x, sy - y) <= R_CHAM) { den = dau; khep = true; }
      else {
        const dx = q[0] - ve.tu[0], dy = q[1] - ve.tu[1];
        const a = nanHuong(Math.atan2(dy, dx));
        const L = Math.round(Math.hypot(dx, dy) / 10) * 10;
        den = cong(ve.tu, nhan(huongV(a), L));
      }
      setVe({ ...ve, den, khep });
      return;
    }
    if (keoV.current) { keoVatDen(q); return; }
    if (keoO.current) {
      const id = keoO.current.id;
      const tid = id === '__bong' ? pr.bong?.tuong : p.o.find(o => o.id === id)?.tuong;
      const w = H.tuong.find(w => w.t.id === tid);
      const rong = id === '__bong' ? MAC_DINH_O[loaiDat].rong : p.o.find(o => o.id === id)?.rong || 0;
      if (w) {
        const doc = dot([q[0] - w.a[0], q[1] - w.a[1]], w.u) - keoO.current.lech;
        const cach = Math.round(Math.min(Math.max(0, doc), Math.max(0, w.t.dai - rong)) / 10) * 10;
        if (id === '__bong') pr.onBong({ ...pr.bong!, cach });
        else pr.onDoiO(id, cach, false);
      }
      return;
    }
    if (pan.current) {
      const v0 = pan.current.v;
      setV({ ...v0, tx: v0.tx + x - pan.current.x, ty: v0.ty + y - pan.current.y });
    }
  };

  const len = (e: PointerEvent) => {
    tro.current.delete(e.pointerId);
    if (daGiac && !daKeo.current && tro.current.size === 0 && !p.khep) {
      const [x, y] = toaDo(e);
      chamDaGiac(W(x, y), x, y);
      pan.current = null;
      return;
    }
    if (tro.current.size === 1) { const [a] = [...tro.current.values()]; pan.current = { x: a.x, y: a.y, v }; return; }
    if (netR.current) { const n = netR.current; netR.current = null; setNet(null); if (n.length > 3) pr.onNet?.(n, 40 / v.s); }
    if (ve) {
      const dx = ve.den[0] - ve.tu[0], dy = ve.den[1] - ve.tu[1];
      const L = Math.hypot(dx, dy);
      if (ve.khep) pr.onVe({ tu: null, huong: 0, dai: 0, khep: true });
      else if (L >= 100) pr.onVe({ tu: ve.moi ? ve.tu : null, huong: Math.atan2(dy, dx), dai: Math.round(L / 10) * 10, khep: false });
      else pr.onNhac('Kéo dài hơn để vẽ một bức tường.');
      setVe(null);
    }
    if (keoV.current) {
      const id = keoV.current.id;
      if (id !== '__bong') { const vt = vats.find(x => x.id === id); if (vt) pr.onDoiVat(id, vt, true); }
      keoV.current = null;
    }
    if (keoO.current) {
      const id = keoO.current.id;
      if (id !== '__bong') { const o = p.o.find(o => o.id === id); if (o) pr.onDoiO(id, o.cach, true); }
      keoO.current = null;
    }
    if (pan.current && !daKeo.current && congCu !== 've' && congCu !== 'dat' && (e.target === svg.current || (e.target as Element).closest?.('.luoi-g'))) pr.onChon(null);
    pan.current = null;
  };

  /** Điểm chạm của đa giác: nắn nhẹ về 0/45/90°, làm tròn 10 mm. */
  const chotDG = (tu: Diem, q: Diem): { den: Diem; huong: number; dai: number } => {
    const a = nanHuong(Math.atan2(q[1] - tu[1], q[0] - tu[0]), 4, 3);
    const dai = Math.round(Math.hypot(q[0] - tu[0], q[1] - tu[1]) / 10) * 10;
    return { den: cong(tu, nhan(huongV(a), dai)), huong: a, dai };
  };
  const ganDau = (x: number, y: number) => { const [sx, sy] = S(p.goc); return p.tuong.length >= 2 && Math.hypot(sx - x, sy - y) <= R_CHAM; };
  const chamDaGiac = (q: Diem, x: number, y: number) => {
    if (!p.tuong.length) {
      if (!dauDG) { setDauDG(q); return; }
      const c = chotDG(dauDG, q);
      if (c.dai < 100) return;
      pr.onVe({ tu: dauDG, huong: c.huong, dai: c.dai, khep: false });
      setDauDG(null);
      return;
    }
    if (ganDau(x, y)) { pr.onVe({ tu: null, huong: 0, dai: 0, khep: true }); return; }
    const c = chotDG(dCuoi, q);
    if (c.dai < 100) { pr.onNhac('Chạm xa hơn một chút để thêm đỉnh.'); return; }
    pr.onVe({ tu: null, huong: c.huong, dai: c.dai, khep: false });
  };

  const lan = (e: WheelEvent) => {
    e.preventDefault();
    const [x, y] = toaDo(e);
    const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
    setV(v0 => {
      const s = Math.min(2, Math.max(0.01, v0.s * k));
      const wx = (x - v0.tx) / v0.s, wy = (y - v0.ty) / v0.s;
      return { s, tx: x - wx * s, ty: y - wy * s };
    });
  };
  useEffect(() => {
    const el = svg.current!;
    el.addEventListener('wheel', lan, { passive: false });
    return () => el.removeEventListener('wheel', lan);
  }, []);

  // ---------- Vẽ ----------
  const pts = (a: Diem[]) => a.map(q => S(q).map(n => n.toFixed(1)).join(',')).join(' ');
  const daySo = (s: number) => s >= 1000 ? (s / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' m' : Math.round(s) + ' mm';

  // Thước tỷ lệ: chọn độ dài tròn gần 110 px
  const buoc = [100, 200, 500, 1000, 2000, 5000, 10000].find(m => m * v.s >= 80) || 10000;

  const el: any[] = [];
  const nen = H.d.length >= 3 && p.khep ? html`<polygon points=${pts(H.d)} class="nen-phong" style=${p.san ? { fill: mauSan(p.san), fillOpacity: 0.35 } : p.mau ? { fill: p.mau } : undefined} onPointerDown=${(e: PointerEvent) => { if (congCu === 'chon' || congCu === 'do' || congCu === 'tong') { e.stopPropagation(); pr.onChon({ kieu: 'phong' }); } }} />` : null;

  // Thân tường
  for (const w of H.tuong) {
    const ngoai = [w.a, w.b, cong(w.b, nhan(w.no, p.day)), cong(w.a, nhan(w.no, p.day))];
    const dangChon = chon?.kieu === 'tuong' && chon.id === w.t.id;
    el.push(html`<polygon key=${'t' + w.t.id} points=${pts(ngoai)} class=${'than-tuong' + (dangChon ? ' chon' : '')}
      onPointerDown=${(e: PointerEvent) => { if (congCu === 'chon' || congCu === 'do' || congCu === 'tong') { e.stopPropagation(); pr.onChon({ kieu: 'tuong', id: w.t.id }); } }} />`);
  }
  // Vạch ốp tường: dải màu sát mặt trong / mặt ngoài
  for (const w of H.tuong) for (const [op, k] of [[w.t.opTrong, -1], [w.t.opNgoai, 1]] as const) {
    if (!op) continue;
    const lech = k < 0 ? -3 / v.s : p.day + 3 / v.s;
    const [a, b] = [S(cong(w.a, nhan(w.no, lech))), S(cong(w.b, nhan(w.no, lech)))];
    el.push(html`<line key=${'op' + w.t.id + k} x1=${a[0]} y1=${a[1]} x2=${b[0]} y2=${b[1]} class="op-vach" style=${{ stroke: mauOp(op.vl) }} />`);
  }
  // Cột góc
  H.goc.forEach((g, j) => { if (g) el.push(html`<polygon key=${'g' + j} points=${pts([g.v, g.p1, g.m, g.p2])} class="cot-goc" />`); });
  // Đang chọn cả phòng: viền cam theo mép trong tường
  { const w = chon?.kieu === 'tuong' ? H.tuong.find(x => x.t.id === chon.id) : null;
    if (w) { const [a, bb] = [S(w.a), S(w.b)]; el.push(html`<line key="hao-tuong" x1=${a[0]} y1=${a[1]} x2=${bb[0]} y2=${bb[1]} class="hao-quang" filter="url(#mo-sang)" />`); } }
  if (pr.chon?.kieu === 'phong' && H.d.length >= 3 && p.khep) el.push(html`<polygon key="hao-chon" points=${pts(H.d)} class="hao-quang" filter="url(#mo-sang)" />`, html`<polygon key="vien-chon" points=${pts(H.d)} class="vien-phong-chon" />`);
  p.tuong.forEach((_, j) => { const c = hinhCotGoc(p, j); if (c) el.push(html`<polygon key=${'cg' + j} points=${pts(c)} class=${'cot-goc dua' + (pr.gocSang === j ? ' sang' : '')} />`); });
  if (pr.gocSang != null && H.d[pr.gocSang]) { const [x, y] = S(H.d[pr.gocSang]); el.push(html`<circle key="gsang" cx=${x} cy=${y} r="14" class="goc-sang" />`); }
  const tren: any[] = [];
  // Công cụ Cột: mỗi góc một nút vuông chạm được (cam đặc = đang có cột đưa ra)
  if (congCu === 'cot' && p.khep && H.d.length >= 3) p.tuong.forEach((_, j) => {
    const q = H.d[j]; if (!q) return;
    const g = gocTrong(p, j); if (g === null || Math.abs(g - 180) < 1) return;   // điểm thẳng không có cột góc
    const [x, y] = S(q), co = !!(p.cotGoc?.[j] && (p.cotGoc[j]![0] > 0 || p.cotGoc[j]![1] > 0));
    tren.push(html`<g key=${'nc' + j} class=${'nut-cot' + (co ? ' co' : '') + (pr.gocSang === j ? ' sang' : '')} transform=${`translate(${x} ${y})`}
      onPointerDown=${(e: PointerEvent) => { e.stopPropagation(); pr.onChamCot?.(j); }}>
      <rect x="-13" y="-13" width="26" height="26" rx="3" class="nut-cot-vien" />
      <rect x="-9" y="-9" width="8" height="8" /><rect x="1" y="-9" width="8" height="8" /><rect x="-9" y="1" width="8" height="8" /><rect x="1" y="1" width="8" height="8" /></g>`);
  });
  if (p.khep && p.tran === 'giat' && H.tuong.length >= 3) {
    // Viền trần giật cấp: dời mỗi tường vào trong rồi cắt các đường liền kề
    const dv = pr.vienGiat || 600, n = H.tuong.length;
    const dd: Diem[] = [];
    for (let k = 0; k < n; k++) {
      const a = H.tuong[(k - 1 + n) % n], b = H.tuong[k];
      const pa = cong(a.a, nhan(a.no, -dv)), pb = cong(b.a, nhan(b.no, -dv));
      const cr = a.u[0] * b.u[1] - a.u[1] * b.u[0];
      if (Math.abs(cr) < 1e-6) { dd.push(pb); continue; }
      const t = ((pb[0] - pa[0]) * b.u[1] - (pb[1] - pa[1]) * b.u[0]) / cr;
      dd.push(cong(pa, nhan(a.u, t)));
    }
    el.push(html`<polygon key="giat" points=${pts(dd)} class="vien-giat" />`);
  }
  for (const g of pr.ghim || []) { const [x, y] = S([g.x, g.y]); tren.push(html`<g key=${'gh' + g.id} class="ghim" transform=${`translate(${x} ${y})`} onPointerDown=${(e: PointerEvent) => { e.stopPropagation(); pr.onChamGhim?.(g.id); }}><path d="M0 0 C-9 -12 -11 -16 -11 -21 A11 11 0 1 1 11 -21 C11 -16 9 -12 0 0Z" /><text y="-17" text-anchor="middle">${g.so}</text></g>`); }
  if (pr.doDiem?.length) {
    const [a, b] = pr.doDiem.map(S);
    tren.push(html`<circle key="dd0" cx=${a[0]} cy=${a[1]} r="5" class="do-diem" />`);
    if (b) {
      const L = Math.hypot(pr.doDiem[1][0] - pr.doDiem[0][0], pr.doDiem[1][1] - pr.doDiem[0][1]);
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      tren.push(html`<line key="ddl" x1=${a[0]} y1=${a[1]} x2=${b[0]} y2=${b[1]} class="do-duong" /><circle key="dd1" cx=${b[0]} cy=${b[1]} r="5" class="do-diem" />
        <g key="ddt" transform=${`translate(${m[0]} ${m[1] - 14})`} class="do-nhan"><rect x="-34" y="-11" width="68" height="22" rx="11" /><text text-anchor="middle" y="4">${Math.round(L)}</text></g>`);
    }
  }
  // Mặt trong (nét đậm) và đường chọn
  for (const w of H.tuong) {
    const [a, b] = [S(w.a), S(w.b)];
    const dangChon = (chon?.kieu === 'tuong' && chon.id === w.t.id) || pr.sangSo === w.t.id;
    el.push(html`<line key=${'m' + w.t.id} x1=${a[0]} y1=${a[1]} x2=${b[0]} y2=${b[1]} class=${'mat-trong' + (dangChon ? ' chon' : '')} />`);
  }

  // Đồ vật
  const veVat = (vt: Vat, laBong: boolean) => {
    const m = MON[vt.mon];
    const k = khungVat(H.tuong, vt);
    if (!m || !k) return null;
    const dangChon = !laBong && chon?.kieu === 'vat' && chon.id === vt.id;
    const cls = 'vat h-' + m.hinh + ' n-' + m.nhom + (laBong ? ' bong' : '') + (dangChon ? ' chon' : '');
    const bam = (e: PointerEvent) => {
      if (laBong || congCu === 've' || congCu === 'dat') return;
      e.stopPropagation();
      pr.onChon({ kieu: 'vat', id: vt.id });
      const [x, y] = toaDo(e);
      const q = W(x, y);
      keoV.current = { id: vt.id, lech: [q[0] - k.tam[0], q[1] - k.tam[1]], dau: vt };
      (e.target as Element).setPointerCapture?.(e.pointerId);
      tro.current.set(e.pointerId, { x, y });
    };
    if (m.kieu === 'tuongDiem') {
      const w = H.tuong.find(w => w.t.id === vt.tuong)!;
      const [x, y] = S(cong(cong(w.a, nhan(w.u, vt.cach ?? 0)), nhan(w.no, -1 * 0)));
      const r = 8.5;
      const [ix, iy] = [-w.no[0] * (r + 1), -w.no[1] * (r + 1)];
      return html`<g key=${'v' + vt.id + (laBong ? 'b' : '')} class=${cls + ' diem'} transform=${`translate(${x + ix} ${y + iy})`} onPointerDown=${bam}>
        <circle r=${r} class="vat-diem" /><text text-anchor="middle" y="3.2" class="vat-ky">${m.ky || '•'}</text></g>`;
    }
    const [ex, ey] = S(k.tam);
    const tf = `matrix(${k.u[0] * v.s} ${k.u[1] * v.s} ${k.v[0] * v.s} ${k.v[1] * v.s} ${ex} ${ey})`;
    const nhanTen = (dangChon || laBong || ['hop', 'tu', 'tuBep', 'ke', 'ban', 'tuLanh', 'dieuHoa'].includes(m.hinh)) && k.hr * 2 * v.s > 46 && k.hs * 2 * v.s > 14;
    return html`<g key=${'v' + vt.id + (laBong ? 'b' : '')} class=${cls}>
      <g transform=${tf}>${m.hinh === 'cauThang' ? hinhCauThang(vt, k.hr, k.hs, p.caoTran) : hinhVat(m.hinh, k.hr, k.hs)}</g>
      <polygon points=${pts(k.goc)} class="vat-vien" onPointerDown=${bam} />
      ${m.hinh === 'cauThang' ? (() => { const n = hinhThang(layThang(vt), k.hr, k.hs, p.caoTran).bac; return html`<g class="nhan-thang" transform=${`translate(${ex} ${ey})`}><rect x="-30" y="-8" width="60" height="16" rx="3" /><text text-anchor="middle" y="4">LÊN ${n} bậc</text></g>`; })()
        : nhanTen && html`<text x=${ex} y=${ey + 3.5} text-anchor="middle" class="vat-ten">${m.ten.split(' (')[0]}</text>`}
      ${m.hinh === 'cauThang' && (dangChon || pr.mcThang?.id === vt.id) && duongThang(vt, k, pr.mcThang?.id === vt.id ? pr.mcThang.i : undefined, S, p.caoTran)}
      ${dangChon && !vt.tuong && m.kieu === 'tuDo' && (() => {
        const g0 = k.goc[0], d = nhan(cong(nhan(k.u, -1), nhan(k.v, -1)), 1 / Math.SQRT2);
        const [cx, cy] = S(g0);
        const hx = cx + d[0] * 40, hy = cy + d[1] * 40;   // cách góc 40 px bất kể thu phóng
        const xoay = (e: PointerEvent) => {
          e.stopPropagation();
          const [x, y] = toaDo(e), q = W(x, y);
          keoV.current = { id: vt.id, lech: [0, 0], dau: vt, xoay: { tam: k.tam, g0: vt.goc || 0, a0: Math.atan2(q[1] - k.tam[1], q[0] - k.tam[0]) * 180 / Math.PI } };
          (e.target as Element).setPointerCapture?.(e.pointerId);
          tro.current.set(e.pointerId, { x, y });
        };
        return html`<g class="tay-xoay"><line x1=${cx} y1=${cy} x2=${hx} y2=${hy} /><circle cx=${hx} cy=${hy} r="11" onPointerDown=${xoay} /><text x=${hx} y=${hy + 4} text-anchor="middle">↻</text></g>`;
      })()}
    </g>`;
  };

  // Ô cửa
  const veO = (o: O | Bong & { id?: string; rong?: number }, la: 'that' | 'bong') => {
    const w = H.tuong.find(w => w.t.id === o.tuong);
    if (!w) return null;
    const md = MAC_DINH_O[o.loai];
    const rong = (o as O).rong ?? md.rong;
    const a = cong(w.a, nhan(w.u, o.cach)), b = cong(w.a, nhan(w.u, o.cach + rong));
    const ra = (q: Diem, k: number) => cong(q, nhan(w.no, k));
    const khung = [a, b, ra(b, p.day), ra(a, p.day)];
    const id = (o as O).id;
    const dangChon = chon?.kieu === 'o' && chon.id === id;
    const cls = 'o ' + o.loai + (la === 'bong' ? ' bong' : '') + (dangChon ? ' chon' : '');
    const bam = (e: PointerEvent) => {
      if (la === 'bong' || congCu === 've') return;
      e.stopPropagation();
      if (congCu === 'dat') return;
      pr.onChon({ kieu: 'o', id: id! });
      const [x, y] = toaDo(e);
      const q = W(x, y);
      keoO.current = { id: id!, lech: dot([q[0] - w.a[0], q[1] - w.a[1]], w.u) - o.cach };
      (e.target as Element).setPointerCapture?.(e.pointerId);
      tro.current.set(e.pointerId, { x, y });
    };
    const phan: any[] = [html`<polygon points=${pts(khung)} class="o-nen" />`];
    const oo = o as O;
    const kieu = la === 'bong' ? (o.loai === 'cuaSo' ? 'truot' : 'quay') : kieuMoO(oo);
    const n = la === 'bong' ? (o.loai === 'cuaSo' ? 2 : 1) : soCanhO(oo);
    const mo = nhan(w.no, oo.vao ? 1 : -1);               // hướng cánh mở
    const tai = (k: number) => cong(w.a, nhan(w.u, o.cach + rong * k));   // điểm dọc ô, k ∈ [0,1]
    const line = (p1: Diem, p2: Diem, c: string) => { const [A, B] = [S(p1), S(p2)]; return html`<line x1=${A[0]} y1=${A[1]} x2=${B[0]} y2=${B[1]} class=${c} />`; };
    const canhQuay = (banLe: Diem, dauKia: Diem) => {
      const r = Math.hypot(dauKia[0] - banLe[0], dauKia[1] - banLe[1]);
      const mut = cong(banLe, nhan(mo, r));
      const [B, D, M] = [S(banLe), S(dauKia), S(mut)];
      const rp = r * v.s;
      // Cung đi từ đầu cánh (M) quanh bản lề (B) tới mép kia (D): sweep=1 khi góc M→D quay thuận chiều (y hướng xuống)
      const cw = ((M[0] - B[0]) * (D[1] - B[1]) - (M[1] - B[1]) * (D[0] - B[0])) > 0 ? 1 : 0;
      phan.push(line(banLe, mut, 'canh-cua'));
      phan.push(html`<path d=${`M ${M[0]} ${M[1]} A ${rp} ${rp} 0 0 ${cw} ${D[0]} ${D[1]}`} class="cung-cua" />`);
    };
    if ((o.loai === 'cuaDi' || o.loai === 'cuaSo') && kieu === 'quay') {
      if (o.loai === 'cuaSo') phan.push(line(ra(a, p.day / 2), ra(b, p.day / 2), 'kinh'));
      if (n === 1) { if (oo.lat) canhQuay(b, a); else canhQuay(a, b); }
      else {
        // Nửa đầu bản lề bên trái, nửa sau bên phải (gặp nhau ở giữa); cánh nhỏ ở cuối. Lật = soi gương.
        const ds = la === 'bong' ? Array(n).fill(rong / n) : rongCanhO(oo);
        const ws = oo.lat ? [...ds].reverse() : ds;
        const nTrai = oo.lat ? Math.floor(n / 2) : Math.ceil(n / 2);
        let x = 0;
        ws.forEach((wk, k) => {
          const [u0, u1] = [tai(x / rong), tai((x + wk) / rong)];
          x += wk;
          if (k < nTrai) canhQuay(u0, u1); else canhQuay(u1, u0);
        });
      }
    } else if ((o.loai === 'cuaDi' || o.loai === 'cuaSo') && kieu === 'truot') {
      // Các cánh trượt so le hai ray trong bề dày tường
      const chong = Math.min(60, rong / n / 4) / rong;
      for (let k = 0; k < n; k++) {
        const ray = k % 2 === 0 ? 0.33 : 0.67;
        const [u0, u1] = [tai(Math.max(0, k / n - chong)), tai(Math.min(1, (k + 1) / n + chong))];
        const dk = p.day * 0.16;
        phan.push(html`<polygon points=${pts([ra(u0, p.day * ray - dk / 2), ra(u1, p.day * ray - dk / 2), ra(u1, p.day * ray + dk / 2), ra(u0, p.day * ray + dk / 2)])} class="canh-truot" />`);
      }
      // mũi tên chỉ hướng đẩy
      const giua = tai(0.5), dau = tai(oo.lat ? 0.7 : 0.3);
      phan.push(line(ra(giua, -p.day * 0.9), ra(dau, -p.day * 0.9), 'mui-truot'));
    } else if (o.loai === 'cuaSo') {
      for (const k of [0.35, 0.65]) phan.push(line(ra(a, p.day * k), ra(b, p.day * k), 'kinh'));
    } else if (o.loai === 'oThoang') {
      phan.push(line(ra(a, p.day / 2), ra(b, p.day / 2), 'thoang'));
    }
    if (la === 'that') {
      const [mx, my] = S(ra(tai(0.5), p.day));
      const [nx, ny] = [w.no[0], w.no[1]];
      const ma = maO(p, oo);
      const [tx, ty] = [mx + nx * 12, my + ny * 12];
      phan.push(html`<g class="ma-o" transform=${`translate(${tx} ${ty})`}><rect x=${-ma.length * 3.6 - 4} y="-7" width=${ma.length * 7.2 + 8} height="14" rx="2" /><text text-anchor="middle" y="3.5">${ma}</text></g>`);
    }
    phan.push(html`<polygon points=${pts(khung)} class="o-vien" onPointerDown=${bam} />`);
    return html`<g key=${(id || 'bong') + la} class=${cls}>${phan}</g>`;
  };

  // Đồ vật: thảm dưới cùng, đồ treo trần trên cùng
  const thuTu = (x: Vat) => (MON[x.mon]?.hinh === 'tham' ? 0 : MON[x.mon]?.tran ? 2 : 1);
  for (const vt of [...vats].sort((a, b) => thuTu(a) - thuTu(b))) el.push(veVat(vt, false));
  if (pr.bongVat) el.push(veVat(pr.bongVat, true));
  // Cửa vẽ sau đồ vật để cánh + cung mở không bị che
  for (const o of p.o) el.push(veO(o, 'that'));
  for (const o of pr.oChung || []) el.push(veLoChung(p, H, o, S));
  if (pr.bong) el.push(veO(pr.bong, 'bong'));

  // Số đo
  const so: any[] = [];
  // Đường kích thước kiểu bản vẽ: đường gióng từ mép tường ra, gạch chéo ở hai đầu, số nằm trên đường
  const dongSo = (a0: Diem, b0: Diem, no: Diem, lechPx: number, chu: string, cls: string, bam?: () => void, key?: string, giongTu?: number) => {
    const a = S(a0), b = S(b0);
    const o: Diem = nhan(no, lechPx);
    const [p1, p2] = [cong(a, o), cong(b, o)];
    let goc = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180 / Math.PI;
    if (goc > 90) goc -= 180; if (goc <= -90) goc += 180;
    const [mx, my] = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    const dai = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    if (dai < 14) return;
    const u: Diem = [(p2[0] - p1[0]) / dai, (p2[1] - p1[1]) / dai];
    const g0 = giongTu ?? Math.max(0, lechPx - 6);
    const gi1 = cong(a, nhan(no, g0)), gi2 = cong(b, nhan(no, g0));
    const e1 = cong(p1, nhan(no, 5)), e2 = cong(p2, nhan(no, 5));
    const cheo = nhan([u[0] + no[0], u[1] + no[1]], 4 / Math.SQRT2);
    const gach = (q: Diem) => html`<line class="gach-so" x1=${q[0] - cheo[0]} y1=${q[1] - cheo[1]} x2=${q[0] + cheo[0]} y2=${q[1] + cheo[1]} />`;
    // chữ đặt phía ngoài đường (phía no)
    const trenNgoai = (no[0] * -Math.sin(goc * Math.PI / 180) + no[1] * Math.cos(goc * Math.PI / 180)) < 0;
    so.push(html`<g key=${key} class=${'so ' + cls}>
      <line x1=${p1[0] - u[0] * 4} y1=${p1[1] - u[1] * 4} x2=${p2[0] + u[0] * 4} y2=${p2[1] + u[1] * 4} />
      <line class="giong" x1=${gi1[0]} y1=${gi1[1]} x2=${e1[0]} y2=${e1[1]} />
      <line class="giong" x1=${gi2[0]} y1=${gi2[1]} x2=${e2[0]} y2=${e2[1]} />
      ${gach(p1)}${gach(p2)}
      <g transform=${`translate(${mx} ${my}) rotate(${goc})`}>
        ${bam && html`<rect x=${-Math.max(26, chu.length * 4.2)} y=${trenNgoai ? -15 : -1} width=${Math.max(52, chu.length * 8.4)} height="16" rx="4" class="o-so" onPointerDown=${(e: PointerEvent) => { e.stopPropagation(); bam(); }} />`}
        <text y=${trenNgoai ? -4 : 11} text-anchor="middle">${chu}</text>
      </g></g>`);
  };
  // Mốc chia đoạn trên một tường: cửa, ô trống, lỗ dùng chung, đồ gắn tường
  const mocTuong = (w: typeof H.tuong[0]) => {
    const m = new Set<number>();
    for (const o of [...p.o, ...(pr.oChung || [])]) if (o.tuong === w.t.id) { m.add(o.cach); m.add(o.cach + o.rong); }
    for (const vt of vats) if (vt.tuong === w.t.id) { const c = vt.cach ?? 0; m.add(c); if (MON[vt.mon]?.kieu !== 'tuongDiem') m.add(c + vt.rong); }
    const ds = [...m].filter(x => x > 1 && x < w.t.dai - 1).sort((x, y) => x - y);
    return ds.length ? [0, ...ds, w.t.dai] : null;
  };
  const goc0 = p.day * v.s + 14, lopDim = 20;
  if (dim === 0) {
    // DIM 0: chỉ ghi số lòng trong sát mép trong tường, không kẻ đường
    for (const w of H.tuong) {
      const [ax, ay] = S(w.a), [bx, by] = S(w.b);
      if (Math.hypot(bx - ax, by - ay) < 40) continue;
      let goc = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
      if (goc > 90) goc -= 180; if (goc <= -90) goc += 180;
      const [mx, my] = cong([(ax + bx) / 2, (ay + by) / 2], nhan(w.no, -13));
      const chu = (w.t.daDo ? '' : '≈') + Math.round(w.t.dai);
      so.push(html`<g key=${'d0' + w.t.id} class=${'so trong ' + (w.t.daDo ? 'do' : 'uoc') + (pr.sangSo === w.t.id ? ' sang' : '')} transform=${`translate(${mx} ${my}) rotate(${goc})`}>
        <rect x=${-Math.max(26, chu.length * 4.2)} y="-9" width=${Math.max(52, chu.length * 8.4)} height="16" rx="4" class="o-so" onPointerDown=${(e: PointerEvent) => { e.stopPropagation(); pr.onChamSo(w.t.id); }} />
        <text y="4" text-anchor="middle">${chu}</text></g>`);
    }
  }
  const lop: Record<string, number> = {};   // số lớp đã dùng ngoài mỗi tường
  if (dim > 0) {
    for (const w of H.tuong) {
      const chu = (w.t.daDo ? '' : '≈') + Math.round(w.t.dai);
      const cls = (w.t.daDo ? 'do' : 'uoc') + (pr.sangSo === w.t.id ? ' sang' : '');
      const moc = dim >= 2 ? mocTuong(w) : null;
      let k = 0;
      if (moc) {
        // DIM 2: chuỗi chia đoạn sát tường, tổng lòng trong ra ngoài một lớp
        for (let j = 0; j < moc.length - 1; j++) dongSo(cong(w.a, nhan(w.u, moc[j])), cong(w.a, nhan(w.u, moc[j + 1])), w.no, goc0, String(Math.round(moc[j + 1] - moc[j])), 'chuoi', undefined, `c${w.t.id}${j}`, p.day * v.s + 3);
        k = 1;
      }
      dongSo(w.a, w.b, w.no, goc0 + k * lopDim, chu, cls, () => pr.onChamSo(w.t.id), 's' + w.t.id, p.day * v.s + 3);
      lop[w.t.id] = k + 1;
    }
  }
  const oDangChon = chon?.kieu === 'o' ? p.o.find(o => o.id === chon.id) : undefined;
  if (dim >= 1 && oDangChon) {
    const w = H.tuong.find(w => w.t.id === oDangChon.tuong);
    if (w) {
      const ks: [KhoaO, number, number][] = [['cachDau', 0, oDangChon.cach], ['rong', oDangChon.cach, oDangChon.cach + oDangChon.rong], ['cachCuoi', oDangChon.cach + oDangChon.rong, w.t.dai]];
      for (const [k, m0, m1] of ks) {
        if (m1 - m0 < 1) continue;
        const st = trangThaiO(oDangChon, k);
        dongSo(cong(w.a, nhan(w.u, m0)), cong(w.a, nhan(w.u, m1)), nhan(w.no, -1), 18, (st === 'uoc' ? '≈' : '') + Math.round(giaTriO(p, oDangChon, k)), 'chuoi st-' + st, () => pr.onChamSoO(oDangChon.id, k), 'cs' + k);
      }
    }
  }
  const vDangChon = chon?.kieu === 'vat' ? vats.find(x => x.id === chon.id) : undefined;
  if (vDangChon && !vDangChon.tuong) {
    for (const kc of khoangCach(H.tuong, vDangChon)) {
      if (kc.kc < 1) continue;
      const [a, b] = [S(kc.tu), S(kc.den)];
      const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const chu = String(Math.round(kc.kc));
      so.push(html`<g key=${'kv' + kc.i} class="kc-vat">
        <line x1=${a[0]} y1=${a[1]} x2=${b[0]} y2=${b[1]} />
        <g transform=${`translate(${mx} ${my})`} onPointerDown=${(e: PointerEvent) => { e.stopPropagation(); pr.onChamKc(vDangChon.id, kc.d, kc.kc); }}>
          <rect x=${-chu.length * 3.6 - 5} y="-8" width=${chu.length * 7.2 + 10} height="16" rx="3" /><text text-anchor="middle" y="4">${chu}</text></g></g>`);
    }
  }
  if (vDangChon?.tuong && dim >= 1) {
    const w = H.tuong.find(w => w.t.id === vDangChon.tuong);
    const diem = MON[vDangChon.mon]?.kieu === 'tuongDiem';
    if (w) {
      const c = vDangChon.cach ?? 0, r = diem ? 0 : vDangChon.rong;
      const ks: [KhoaVat | null, number, number][] = [['cachDau', 0, c], [null, c, c + r], ['cachCuoi', c + r, w.t.dai]];
      for (const [kk, m0, m1] of ks) {
        if (m1 - m0 < 1) continue;
        const st = kk ? trangThaiVat(vDangChon, kk) : 'do';
        const val = kk ? giaTriVat(p, vDangChon, kk, !diem) : m1 - m0;
        dongSo(cong(w.a, nhan(w.u, m0)), cong(w.a, nhan(w.u, m1)), nhan(w.no, -1), 18 + (diem ? 0 : vDangChon.sau * v.s), (st === 'uoc' ? '≈' : '') + Math.round(val), 'chuoi st-' + (kk ? st : 'tinh'), kk ? () => pr.onChamSoVat(vDangChon.id, kk) : undefined, 'vs' + m0);
      }
    }
  }
  if (dim >= 3 && p.khep) {
    // DIM 3: kích thước phủ bì (mép ngoài) ngoài cùng, chạm để gõ — phần chênh dồn vào lòng trong
    H.tuong.forEach((w, i) => {
      const g1 = H.goc[i], g2 = H.goc[(i + 1) % H.tuong.length];
      if (!g1 || !g2) return;
      const L = Math.hypot(g2.m[0] - g1.m[0], g2.m[1] - g1.m[1]);
      // chiếu hai góc ngoài lên đường tường để đường gióng song song
      const ch = (q: Diem): Diem => { const t = dot([q[0] - w.a[0], q[1] - w.a[1]], w.u); return cong(w.a, nhan(w.u, t)); };
      dongSo(ch(g1.m), ch(g2.m), w.no, goc0 + (lop[w.t.id] || 1) * lopDim, (w.t.daDo ? '' : '≈') + Math.round(L), 'ngoai' + (w.t.daDo ? ' do' : ' uoc'), pr.onChamSoNgoai ? () => pr.onChamSoNgoai!(w.t.id, L) : undefined, 'n' + w.t.id, p.day * v.s + 3);
    });
    if (H.d.length >= 3) {
      const cx = H.d.reduce((t, q) => t + q[0], 0) / H.d.length, cy = H.d.reduce((t, q) => t + q[1], 0) / H.d.length;
      const [x, y] = S([cx, cy]);
      so.push(html`<text key="tran" x=${x} y=${y + 4} text-anchor="middle" class="chu-tran">⇕ trần ${p.caoTran}</text>`);
    }
  }

  // Chữ góc
  const chuGoc = !p.tuong.length ? [] : H.d.map((q, j) => {
    const g = H.goc[j];
    let huong: Diem;
    if (g) { const dx = g.m[0] - q[0], dy = g.m[1] - q[1]; const l = Math.hypot(dx, dy) || 1; huong = [dx / l, dy / l]; }
    else { const w = H.tuong[Math.min(j, H.tuong.length - 1)]; huong = w ? w.no : [0, -1]; }
    const [x, y] = cong(S(q), nhan(huong, p.day * v.s * 1.4 + 14));
    return html`<text key=${'c' + j} x=${x} y=${y + 4} class="chu-goc" text-anchor="middle">${tenGoc(j, p)}</text>`;
  });

  // Góc trong ở mỗi đỉnh: hiện khi phòng có tường xiên, khi bật "hiện góc", hoặc DIM 2+
  const laGocVuong = (g: number) => Math.abs(g - 90) < 0.05 || Math.abs(g - 270) < 0.05;
  const dsGoc = p.tuong.map((_, j) => gocTrong(p, j));
  const coXien = dsGoc.some(g => g !== null && !laGocVuong(g));
  const nhanGoc = congCu !== 'cot' && dim > 0 && p.tuong.length >= 2 && (coXien || pr.hienGoc || dim >= 2) ? H.d.map((q, j) => {
    const g = dsGoc[j];
    if (g === null || j >= p.tuong.length) return null;
    const truoc = H.tuong[(j - 1 + H.tuong.length) % H.tuong.length], sau = H.tuong[j];
    let b: Diem = [-(truoc.no[0] + sau.no[0]), -(truoc.no[1] + sau.no[1])];
    const l = Math.hypot(b[0], b[1]);
    b = l < 1e-6 ? nhan(sau.no, -1) : nhan(b, 1 / l);
    const [x, y] = cong(S(q), nhan(b, 30));
    const t = p.tuong[j];
    const chu = (t.khoaGoc ? '' : '≈') + (Math.round(g * 10) / 10).toLocaleString('vi-VN') + '°';
    return html`<g key=${'a' + j} class=${'nhan-goc' + (t.khoaGoc ? ' khoa' : '') + (t.gocDo ? ' do' : '')} transform=${`translate(${x} ${y})`}
      onPointerDown=${(e: PointerEvent) => { if (congCu === 've' || congCu === 'dat') return; e.stopPropagation(); pr.onChamGoc(j); }}>
      <rect x=${-chu.length * 3.6 - 5} y="-9" width=${chu.length * 7.2 + 10} height="17" rx="8.5" /><text text-anchor="middle" y="4">${chu}</text></g>`;
  }) : [];

  // Đang vẽ
  const veDo: any[] = [];
  if (daGiac && !p.khep) {
    const tu = p.tuong.length ? dCuoi : dauDG;
    if (tu && hover) {
      const [hx, hy] = S(hover);
      const khep = !!p.tuong.length && ganDau(hx, hy);
      const c = khep ? { den: p.goc, dai: Math.hypot(p.goc[0] - tu[0], p.goc[1] - tu[1]) } : chotDG(tu, hover);
      const [a, b] = [S(tu), S(c.den)];
      veDo.push(html`<line x1=${a[0]} y1=${a[1]} x2=${b[0]} y2=${b[1]} class=${'dang-ve net-dut' + (khep ? ' khep' : '')} />`);
      if (c.dai > 0) veDo.push(html`<g transform=${`translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 - 14})`}><rect x="-34" y="-12" width="68" height="20" rx="10" class="nhan-ve" /><text text-anchor="middle" y="3" class="chu-ve">${khep ? 'khép' : '≈' + Math.round(c.dai)}</text></g>`);
    }
    if (dauDG && !p.tuong.length) { const [x, y] = S(dauDG); veDo.push(html`<circle cx=${x} cy=${y} r="7" class="cham-cam" />`); }
  }
  if (congCu === 've' && !p.khep && p.tuong.length) {
    const [cx, cy] = S(dCuoi);
    veDo.push(html`<circle cx=${cx} cy=${cy} r="7" class="cham-cam" />`);
    if (p.tuong.length >= 2) { const [sx, sy] = S(dau); veDo.push(html`<circle cx=${sx} cy=${sy} r="13" class="vong-xanh" />`); }
  }
  if (net && net.length > 1) veDo.push(html`<polyline points=${pts(net)} class="net-tay" />`);
  if (ve) {
    const [a, b] = [S(ve.tu), S(ve.den)];
    const L = Math.hypot(ve.den[0] - ve.tu[0], ve.den[1] - ve.tu[1]);
    veDo.push(html`<line x1=${a[0]} y1=${a[1]} x2=${b[0]} y2=${b[1]} class=${'dang-ve' + (ve.khep ? ' khep' : '')} />`);
    veDo.push(html`<circle cx=${a[0]} cy=${a[1]} r="5" class="cham-cam" />`);
    if (L > 0) veDo.push(html`<g transform=${`translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 - 14})`}><rect x="-34" y="-12" width="68" height="20" rx="10" class="nhan-ve" /><text text-anchor="middle" y="3" class="chu-ve">${ve.khep ? 'khép' : '≈' + Math.round(L)}</text></g>`);
  }

  // Khoảng cách bóng vật gắn tường tới góc đầu
  if (pr.bongVat?.tuong) {
    const w = H.tuong.find(w => w.t.id === pr.bongVat!.tuong);
    const c = pr.bongVat.cach ?? 0;
    if (w && c > 0) {
      const [p1, p2] = [S(w.a), S(cong(w.a, nhan(w.u, c)))];
      const lech = nhan(w.no, -(18 + pr.bongVat.sau * v.s));
      const [q1, q2] = [cong(p1, lech), cong(p2, lech)];
      so.push(html`<g class="so-bong"><line x1=${q1[0]} y1=${q1[1]} x2=${q2[0]} y2=${q2[1]} /><text x=${(q1[0] + q2[0]) / 2} y=${(q1[1] + q2[1]) / 2 - 5} text-anchor="middle">≈${c}</text></g>`);
    }
  }
  // Khoảng cách bóng cửa tới góc
  let nhanBong: any = null;
  if (pr.bong) {
    const w = H.tuong.find(w => w.t.id === pr.bong!.tuong);
    if (w && pr.bong.cach > 0) {
      const a = w.a, b = cong(w.a, nhan(w.u, pr.bong.cach));
      const [p1, p2] = [S(cong(a, nhan(w.no, -1 * 0))), S(b)];
      const lech = nhan(w.no, -18);
      const [q1, q2] = [cong(p1, lech), cong(p2, lech)];
      nhanBong = html`<g class="so-bong"><line x1=${q1[0]} y1=${q1[1]} x2=${q2[0]} y2=${q2[1]} /><text x=${(q1[0] + q2[0]) / 2} y=${(q1[1] + q2[1]) / 2 - 5} text-anchor="middle">${pr.bong.cach}</text></g>`;
    }
  }

  // Lưới
  const luoi: any[] = [];
  const buocLuoi = [500, 1000, 2000, 5000].find(m => m * v.s >= 40) || 5000;
  const [w0, h0] = kt;
  const [gx0, gy0] = W(0, 0), [gx1, gy1] = W(w0, h0);
  for (let x = Math.floor(gx0 / buocLuoi) * buocLuoi; x <= gx1; x += buocLuoi) { const sx = x * v.s + v.tx; luoi.push(html`<line x1=${sx} y1="0" x2=${sx} y2=${h0} class=${x % (buocLuoi * 5) === 0 ? 'luoi dam' : 'luoi'} />`); }
  for (let y = Math.floor(gy0 / buocLuoi) * buocLuoi; y <= gy1; y += buocLuoi) { const sy = y * v.s + v.ty; luoi.push(html`<line x1="0" y1=${sy} x2=${w0} y2=${sy} class=${y % (buocLuoi * 5) === 0 ? 'luoi dam' : 'luoi'} />`); }

  return html`<svg ref=${svg} class=${'ban-ve cc-' + congCu} onPointerDownCapture=${(e: PointerEvent) => {
        if (!pr.chamNen || e.button !== 0 || (e.target as Element).closest?.('.ghim')) return;
        e.stopPropagation();
        const [x, y] = toaDo(e);
        let bat: Diem = W(x, y);
        for (const g of H.d) { const [gx, gy] = S(g); if (Math.hypot(gx - x, gy - y) <= R_CHAM) bat = g; }
        pr.chamNen(bat);
      }}
      onPointerDown=${xuong} onPointerMove=${di} onPointerUp=${len} onPointerCancel=${len}
      onContextMenu=${(e: Event) => e.preventDefault()}>
    <defs><filter id="sang" filterUnits="userSpaceOnUse" x="-20000" y="-20000" width="40000" height="40000"><feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="m" /><feFlood flood-color="#ff8a3d" flood-opacity="0.45" /><feComposite in2="m" operator="in" result="v" /><feMerge><feMergeNode in="v" /><feMergeNode in="v" /><feMergeNode in="SourceGraphic" /></feMerge></filter><filter id="mo-sang" filterUnits="userSpaceOnUse" x="-20000" y="-20000" width="40000" height="40000"><feGaussianBlur stdDeviation="2.5" /></filter><pattern id="gach" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" class="gach" /></pattern></defs>
    <g class="luoi-g">${luoi}</g>
    ${nen}
    ${el}
    ${so}
    ${chuGoc}
    ${nhanGoc}
    ${nhanBong}
    ${veDo}
    ${tren}
    <g transform=${`translate(16 ${h0 - 18})`} class="thuoc"><line x1="0" y1="0" x2=${buoc * v.s} y2="0" /><line x1="0" y1="-4" x2="0" y2="4" /><line x1=${buoc * v.s} y1="-4" x2=${buoc * v.s} y2="4" /><text x="0" y="-7">${daySo(buoc)}</text></g>
  </svg>`;
}

/** Ký hiệu từng loại đồ, toạ độ mm của khung vật: x ∈ [−hr, hr], y ∈ [−hs, hs], mặt sau ở y = −hs. */
/** Cầu thang đang chọn: số rộng từng vế; khi xem mặt cắt: đường MC đỏ qua tim mỗi vế (toạ độ màn hình). */
function duongThang(vt: Vat, k: Khung, mc: number | null | undefined, S: (q: Diem) => [number, number], caoTran: number): any {
  const h = hinhThang(layThang(vt), k.hr, k.hs, caoTran);
  const W = ([a, b]: [number, number]): [number, number] => S([k.tam[0] + k.u[0] * a + k.v[0] * b, k.tam[1] + k.u[1] * a + k.v[1] * b]);
  const out: any[] = [];
  h.ve.forEach((ve, j) => {
    const P = (d: number, w: number): [number, number] => [ve.goc[0] + ve.huong[0] * d + ve.ngang[0] * w, ve.goc[1] + ve.huong[1] * d + ve.ngang[1] * w];
    if (mc === undefined) {
      // số rộng vế ngay sau mép bậc đầu
      const [x, y] = W(P(Math.min(260, ve.dai / 2), ve.rong / 2));
      out.push(html`<g class="so-rong-ve" transform=${`translate(${x} ${y})`}><rect x="-17" y="-7" width="34" height="14" rx="3" /><text text-anchor="middle" y="3.5">${Math.round(ve.rong)}</text></g>`);
      return;
    }
    const a = W(P(-220, ve.rong / 2)), b = W(P(ve.dai + 220, ve.rong / 2));
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * 9, ny = dx / l * 9;
    const cls = 'duong-mc' + (mc === j ? ' dang' : '');
    out.push(html`<g class=${cls}><line x1=${a[0]} y1=${a[1]} x2=${b[0]} y2=${b[1]} />
      <line x1=${a[0]} y1=${a[1]} x2=${a[0] + nx} y2=${a[1] + ny} /><line x1=${b[0]} y1=${b[1]} x2=${b[0] + nx} y2=${b[1] + ny} />
      <text x=${a[0] - dx / l * 14} y=${a[1] - dy / l * 14 + 4} text-anchor="middle">MC${j + 1}</text></g>`);
  });
  return out;
}

/** Cầu thang trên mặt bằng: các vế có vạch bậc, chiếu nghỉ, mũi tên "LÊN n bậc". */
function hinhCauThang(vt: Vat, hr: number, hs: number, caoTran: number): any {
  const t = layThang(vt);
  const h = hinhThang(t, hr, hs, caoTran);
  const P = (d: [number, number][]) => d.map(q => q.join(',')).join(' ');
  const out: any[] = [];
  for (const ve of h.ve) {
    out.push(html`<polygon points=${P(khungVe(ve))} class="nen" vector-effect="non-scaling-stroke" />`);
    for (const [a, b] of vachBac(ve)) out.push(html`<line x1=${a[0]} y1=${a[1]} x2=${b[0]} y2=${b[1]} class="mo" vector-effect="non-scaling-stroke" />`);
  }
  for (const nhom of h.oNghi) if (nhom) for (const o of nhom) out.push(html`<polygon points=${P(o.d)} class="nen nghi" vector-effect="non-scaling-stroke" />`);
  if (h.xoan) {
    const { R, rc, a0, da } = h.xoan;
    out.push(html`<circle r=${R} class="nen" vector-effect="non-scaling-stroke" />`);
    const soVach = Math.min(h.bac, Math.ceil((2 * Math.PI) / Math.abs(da)));
    for (let b = 0; b <= soVach; b++) { const a = a0 + b * da; out.push(html`<line x1=${Math.cos(a) * rc} y1=${Math.sin(a) * rc} x2=${Math.cos(a) * R} y2=${Math.sin(a) * R} class="mo" vector-effect="non-scaling-stroke" />`); }
    out.push(html`<circle r=${rc} class="dac" />`);
  }
  out.push(html`<polyline points=${P(h.muiTen)} class="mui-thang" vector-effect="non-scaling-stroke" />`);
  const [ex, ey] = h.muiTen[h.muiTen.length - 1], [fx, fy] = h.muiTen[h.muiTen.length - 2];
  const L = Math.hypot(ex - fx, ey - fy) || 1, ux = (ex - fx) / L, uy = (ey - fy) / L, k = Math.min(140, hr * 0.4);
  out.push(html`<polygon points=${P([[ex, ey], [ex - ux * k - uy * k * 0.5, ey - uy * k + ux * k * 0.5], [ex - ux * k + uy * k * 0.5, ey - uy * k - ux * k * 0.5]])} class="dac" />`);
  const [sx, sy] = h.muiTen[0];
  out.push(html`<circle cx=${sx} cy=${sy} r=${Math.min(60, hr * 0.15)} class="dac" />`);
  return out;
}

function hinhVat(h: Hinh, hr: number, hs: number): any {
  const W = hr * 2, D = hs * 2;
  const R = (x: number, y: number, w: number, d: number, c = 'n', rx = 0) => html`<rect x=${x} y=${y} width=${Math.max(w, 1)} height=${Math.max(d, 1)} rx=${rx} class=${c} vector-effect="non-scaling-stroke" />`;
  const L = (x1: number, y1: number, x2: number, y2: number, c = 'n') => html`<line x1=${x1} y1=${y1} x2=${x2} y2=${y2} class=${c} vector-effect="non-scaling-stroke" />`;
  const C = (x: number, y: number, r: number, c = 'n') => html`<circle cx=${x} cy=${y} r=${Math.max(r, 1)} class=${c} vector-effect="non-scaling-stroke" />`;
  const E = (x: number, y: number, rx: number, ry: number, c = 'n') => html`<ellipse cx=${x} cy=${y} rx=${rx} ry=${ry} class=${c} vector-effect="non-scaling-stroke" />`;
  const khung = R(-hr, -hs, W, D, 'nen');
  const r = Math.min(hr, hs);
  switch (h) {
    case 'giuong': {
      const dau = Math.min(D * 0.08, 120), goi = Math.min(D * 0.2, 450);
      const n = W >= 1100 ? 2 : 1, gw = (W - 120 - (n - 1) * 60) / n;
      const chan = -hs + dau + goi + 120;
      return [khung, L(-hr, -hs + dau, hr, -hs + dau),
        ...Array.from({ length: n }, (_, i) => R(-hr + 60 + i * (gw + 60), -hs + dau + 60, gw, goi, 'n', 60)),
        L(-hr, chan, hr, chan), L(hr, chan + (hs - chan) * 0.1, -hr * 0.3, hs)];
    }
    case 'tap': return [khung, C(0, 0, r * 0.45)];
    case 'tu': return [khung, L(-hr, hs - 40, hr, hs - 40), L(-hr, -hs, hr, hs - 40, 'mo'), L(0, -hs, 0, hs - 40, 'mo')];
    case 'tuBep': return [khung, L(-hr, hs - 50, hr, hs - 50), ...Array.from({ length: Math.max(0, Math.floor(W / 600) - 1) }, (_, i) => L(-hr + (i + 1) * W / Math.floor(W / 600), -hs, -hr + (i + 1) * W / Math.floor(W / 600), hs - 50, 'mo'))];
    case 'ban': return [R(-hr, -hs, W, D, 'nen', Math.min(r * 0.3, 60)), R(-hr + 50, -hs + 50, W - 100, D - 100, 'mo', Math.min(r * 0.2, 40))];
    case 'ghe': return [R(-hr, -hs, W, D, 'nen', 40), R(-hr + 30, -hs + 10, W - 60, D * 0.18, 'n', 20)];
    case 'sofa': {
      const lung = D * 0.25, tay = Math.min(W * 0.1, 220), ns = Math.max(1, Math.round((W - 2 * tay) / 700));
      return [R(-hr, -hs, W, D, 'nen', 60), R(-hr, -hs, W, lung, 'n', 40), R(-hr, -hs, tay, D, 'n', 40), R(hr - tay, -hs, tay, D, 'n', 40),
        ...Array.from({ length: ns - 1 }, (_, i) => L(-hr + tay + (i + 1) * (W - 2 * tay) / ns, -hs + lung, -hr + tay + (i + 1) * (W - 2 * tay) / ns, hs))];
    }
    case 'ke': return [khung, ...Array.from({ length: Math.max(1, Math.round(W / 500)) - 1 }, (_, i) => L(-hr + (i + 1) * W / Math.max(1, Math.round(W / 500)), -hs, -hr + (i + 1) * W / Math.max(1, Math.round(W / 500)), hs, 'mo'))];
    case 'tuLanh': return [khung, L(-hr, hs - 50, hr, hs - 50), L(W > 800 ? 0 : -hr, -hs, W > 800 ? 0 : -hr, hs - 50), L(-hr, -hs, hr, hs - 50, 'mo')];
    case 'bep': return [khung, C(-hr * 0.5, 0, r * 0.55), C(hr * 0.5, 0, r * 0.55), C(-hr * 0.5, 0, r * 0.2, 'mo'), C(hr * 0.5, 0, r * 0.2, 'mo')];
    case 'mayGiat': return [khung, C(0, hs * 0.1, r * 0.65), C(0, hs * 0.1, r * 0.4, 'mo')];
    case 'chau': return [khung, R(-hr + 60, -hs + 60, W - 120, D - 120, 'n', 50), C(0, -hs + 40, 20)];
    case 'bonCau': return [R(-hr * 0.9, -hs, W * 0.9, D * 0.28, 'nen', 30), E(0, hs * 0.18, hr * 0.85, hs * 0.62, 'nen'), E(0, hs * 0.22, hr * 0.55, hs * 0.42, 'mo')];
    case 'lavabo': return [R(-hr, -hs, W, D, 'nen', 40), E(0, hs * 0.1, hr * 0.7, hs * 0.6), C(0, -hs + 50, 20)];
    case 'sen': return [R(-hr, -hs, W, D, 'nen net-dut'), L(-hr, -hs, hr, hs, 'mo'), L(hr, -hs, -hr, hs, 'mo'), C(0, 0, 60)];
    case 'bonTam': return [R(-hr, -hs, W, D, 'nen', 80), R(-hr + 70, -hs + 70, W - 140, D - 140, 'n', 160), C(hr - 220, 0, 35)];
    case 'tham': return [R(-hr, -hs, W, D, 'nen net-dut'), R(-hr + 80, -hs + 80, W - 160, D - 160, 'mo net-dut')];
    case 'cay': return [C(0, 0, r, 'nen'), ...[0, 60, 120].map(a => { const c = Math.cos(a * Math.PI / 180) * r * 0.8, s2 = Math.sin(a * Math.PI / 180) * r * 0.8; return L(-c, -s2, c, s2, 'la'); })];
    case 'den': return [C(0, 0, r, 'nen'), L(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7), L(r * 0.7, -r * 0.7, -r * 0.7, r * 0.7)];
    case 'denRoi': return [C(0, 0, r, 'nen'), C(0, 0, r * 0.45, 'dac')];
    case 'denHat': return [R(-hr, -hs, W, D, 'nen net-dut')];
    case 'denChum': return [C(0, 0, r, 'nen'), C(0, 0, r * 0.35), ...[0, 60, 120].map(a => { const c = Math.cos(a * Math.PI / 180) * r, s2 = Math.sin(a * Math.PI / 180) * r; return L(-c, -s2, c, s2, 'mo'); })];
    case 'quat': return [C(0, 0, r, 'mo net-dut'), C(0, 0, r * 0.1, 'dac'), ...[0, 120, 240].map(a => { const g = a * Math.PI / 180; return html`<ellipse cx=${Math.cos(g) * r * 0.55} cy=${Math.sin(g) * r * 0.55} rx=${r * 0.42} ry=${r * 0.09} transform=${`rotate(${a} ${Math.cos(g) * r * 0.55} ${Math.sin(g) * r * 0.55})`} class="nen" vector-effect="non-scaling-stroke" />`; })];
    case 'thoat': return W >= 140 ? [R(-hr, -hs, W, D, 'nen'), L(-hr, 0, hr, 0, 'mo'), L(0, -hs, 0, hs, 'mo')] : [C(0, 0, r, 'nen'), C(0, 0, r * 0.4, 'dac')];
    case 'binh': return [khung, C(0, 0, r * 0.8)];
    case 'cot': return [R(-hr, -hs, W, D, 'cot-vat')];
    case 'dam': return [R(-hr, -hs, W, D, 'dam-vat')];
    case 'cauThang': {
      const n = Math.max(2, Math.round(D / 250)), b = D / n;
      return [khung, ...Array.from({ length: n - 1 }, (_, i) => L(-hr, -hs + (i + 1) * b, hr, -hs + (i + 1) * b, 'mo')),
        L(0, hs - b * 0.5, 0, -hs + b * 0.6, 'mui'), L(0, -hs + b * 0.6, -Math.min(hr * 0.35, 120), -hs + b * 0.6 + Math.min(hr * 0.35, 120), 'mui'), L(0, -hs + b * 0.6, Math.min(hr * 0.35, 120), -hs + b * 0.6 + Math.min(hr * 0.35, 120), 'mui')];
    }
    case 'tivi': return [R(-hr, -hs, W, D, 'dac')];
    case 'dieuHoa': return [khung, ...[0.35, 0.6, 0.85].map(t => L(-hr + 40, -hs + D * t, hr - 40, -hs + D * t, 'mo'))];
    case 'rem': { const n = Math.max(4, Math.round(W / 120)); return [html`<polyline points=${Array.from({ length: n + 1 }, (_, i) => `${-hr + i * W / n},${i % 2 ? hs * 0.6 : -hs * 0.6}`).join(' ')} class="n" vector-effect="non-scaling-stroke" />`]; }
    case 'tranh': return [R(-hr, -hs, W, D, 'dac')];
    default: return [khung, L(-hr, -hs, hr, hs, 'mo'), L(hr, -hs, -hr, hs, 'mo')];
  }
}

/** Lỗ cửa phòng bên cạnh đục qua vách chung: khoảng trống trên tường, viền nét đứt, nhãn "↔ D1". */
function veLoChung(p: Phong, H: ReturnType<typeof hinhPhong>, o: O, S: (q: Diem) => Diem): any {
  const w = H.tuong.find(w => w.t.id === o.tuong); if (!w) return null;
  const pts = (a: Diem[]) => a.map(q => S(q).map(n => n.toFixed(1)).join(',')).join(' ');
  const a = cong(w.a, nhan(w.u, o.cach)), b = cong(w.a, nhan(w.u, o.cach + o.rong));
  const k = [a, b, cong(b, nhan(w.no, p.day)), cong(a, nhan(w.no, p.day))];
  const [mx, my] = S(cong(cong(w.a, nhan(w.u, o.cach + o.rong / 2)), nhan(w.no, -1)));
  const chu = '↔ ' + (o.ma || '');
  return html`<g class="o lo-chung"><title>Cửa ${o.ma || ''} của ${o.chung} dùng chung vách</title><polygon points=${pts(k)} class="o-nen" /><polygon points=${pts(k)} class="vien-chung" />
    <g class="ma-o chung" transform=${`translate(${mx - w.no[0] * 12} ${my - w.no[1] * 12})`}><rect x=${-chu.length * 3.4 - 4} y="-7" width=${chu.length * 6.8 + 8} height="14" rx="2" /><text text-anchor="middle" y="3.5">${chu}</text></g></g>`;
}

/**
 * Vẽ tĩnh một phòng như mặt bằng (tường gạch chéo, cột góc, đồ vật, cửa có cánh + cung mở), không bắt sự kiện.
 * Dùng cho chế độ Sắp xếp. S: thế giới (mm) → màn hình (px), s: px/mm.
 */
export function vePhongTinh(p: Phong, S: (q: Diem) => Diem, s: number, nenCls = 'nen-phong', oChung: O[] = []): any[] {
  const H = hinhPhong(p);
  const pts = (a: Diem[]) => a.map(q => S(q).map(n => n.toFixed(1)).join(',')).join(' ');
  const el: any[] = [];
  if (H.d.length >= 3 && p.khep) el.push(html`<polygon points=${pts(H.d)} class=${nenCls} style=${p.san ? { fill: mauSan(p.san), fillOpacity: 0.35 } : p.mau ? { fill: p.mau } : undefined} />`);
  for (const w of H.tuong) el.push(html`<polygon points=${pts([w.a, w.b, cong(w.b, nhan(w.no, p.day)), cong(w.a, nhan(w.no, p.day))])} class="than-tuong tinh" />`);
  H.goc.forEach(g => { if (g) el.push(html`<polygon points=${pts([g.v, g.p1, g.m, g.p2])} class="cot-goc" />`); });
  p.tuong.forEach((_, j) => { const c = hinhCotGoc(p, j); if (c) el.push(html`<polygon points=${pts(c)} class="cot-goc dua" />`); });
  for (const w of H.tuong) { const [a, b] = [S(w.a), S(w.b)]; el.push(html`<line x1=${a[0]} y1=${a[1]} x2=${b[0]} y2=${b[1]} class="mat-trong" />`); }
  // Đồ vật
  const thuTu = (x: Vat) => (MON[x.mon]?.hinh === 'tham' ? 0 : MON[x.mon]?.tran ? 2 : 1);
  for (const vt of [...(p.vat || [])].sort((a, b) => thuTu(a) - thuTu(b))) {
    const m = MON[vt.mon]; const k = khungVat(H.tuong, vt);
    if (!m || !k) continue;
    const cls = 'vat h-' + m.hinh + ' n-' + m.nhom;
    if (m.kieu === 'tuongDiem') {
      const w = H.tuong.find(w => w.t.id === vt.tuong); if (!w) continue;
      const [x, y] = S(cong(w.a, nhan(w.u, vt.cach ?? 0)));
      const r = 8.5;
      el.push(html`<g class=${cls + ' diem'} transform=${`translate(${x - w.no[0] * (r + 1)} ${y - w.no[1] * (r + 1)})`}><circle r=${r} class="vat-diem" /><text text-anchor="middle" y="3.2" class="vat-ky">${m.ky || '•'}</text></g>`);
      continue;
    }
    const [ex, ey] = S(k.tam);
    const tf = `matrix(${k.u[0] * s} ${k.u[1] * s} ${k.v[0] * s} ${k.v[1] * s} ${ex} ${ey})`;
    el.push(html`<g class=${cls}><g transform=${tf}>${m.hinh === 'cauThang' ? hinhCauThang(vt, k.hr, k.hs, p.caoTran) : hinhVat(m.hinh, k.hr, k.hs)}</g></g>`);
  }
  // Cửa
  for (const o of p.o) {
    const w = H.tuong.find(w => w.t.id === o.tuong); if (!w) continue;
    const rong = o.rong;
    const tai = (k: number) => cong(w.a, nhan(w.u, o.cach + rong * k));
    const ra = (q: Diem, k: number) => cong(q, nhan(w.no, k));
    const a = tai(0), b = tai(1);
    const phan: any[] = [html`<polygon points=${pts([a, b, ra(b, p.day), ra(a, p.day)])} class="o-nen" />`];
    const line = (p1: Diem, p2: Diem, c: string) => { const [A, B] = [S(p1), S(p2)]; return html`<line x1=${A[0]} y1=${A[1]} x2=${B[0]} y2=${B[1]} class=${c} />`; };
    const mo = nhan(w.no, o.vao ? 1 : -1);
    const canhQuay = (banLe: Diem, dauKia: Diem) => {
      const r = Math.hypot(dauKia[0] - banLe[0], dauKia[1] - banLe[1]);
      const mut = cong(banLe, nhan(mo, r));
      const [B, D, M] = [S(banLe), S(dauKia), S(mut)];
      const cw = ((M[0] - B[0]) * (D[1] - B[1]) - (M[1] - B[1]) * (D[0] - B[0])) > 0 ? 1 : 0;
      phan.push(line(banLe, mut, 'canh-cua'));
      phan.push(html`<path d=${`M ${M[0]} ${M[1]} A ${r * s} ${r * s} 0 0 ${cw} ${D[0]} ${D[1]}`} class="cung-cua" />`);
    };
    const kieu = kieuMoO(o), n = soCanhO(o);
    if ((o.loai === 'cuaDi' || o.loai === 'cuaSo') && kieu === 'quay') {
      if (o.loai === 'cuaSo') phan.push(line(ra(a, p.day / 2), ra(b, p.day / 2), 'kinh'));
      if (n === 1) { if (o.lat) canhQuay(b, a); else canhQuay(a, b); }
      else {
        const ds = rongCanhO(o), ws = o.lat ? [...ds].reverse() : ds;
        const nTrai = o.lat ? Math.floor(n / 2) : Math.ceil(n / 2);
        let x = 0;
        ws.forEach((wk, k) => { const [u0, u1] = [tai(x / rong), tai((x + wk) / rong)]; x += wk; if (k < nTrai) canhQuay(u0, u1); else canhQuay(u1, u0); });
      }
    } else if ((o.loai === 'cuaDi' || o.loai === 'cuaSo') && kieu === 'truot') {
      const chong = Math.min(60, rong / n / 4) / rong, dk = p.day * 0.16;
      for (let k = 0; k < n; k++) {
        const ray = k % 2 === 0 ? 0.33 : 0.67;
        const [u0, u1] = [tai(Math.max(0, k / n - chong)), tai(Math.min(1, (k + 1) / n + chong))];
        phan.push(html`<polygon points=${pts([ra(u0, p.day * ray - dk / 2), ra(u1, p.day * ray - dk / 2), ra(u1, p.day * ray + dk / 2), ra(u0, p.day * ray + dk / 2)])} class="canh-truot" />`);
      }
    } else if (o.loai === 'cuaSo') {
      for (const k of [0.35, 0.65]) phan.push(line(ra(a, p.day * k), ra(b, p.day * k), 'kinh'));
    } else if (o.loai === 'oThoang') phan.push(line(ra(a, p.day / 2), ra(b, p.day / 2), 'thoang'));
    phan.push(html`<polygon points=${pts([a, b, ra(b, p.day), ra(a, p.day)])} class="o-vien tinh" />`);
    const [mx, my] = S(ra(tai(0.5), p.day)), ma = maO(p, o);
    phan.push(html`<g class="ma-o" transform=${`translate(${mx + w.no[0] * 12} ${my + w.no[1] * 12})`}><rect x=${-ma.length * 3.6 - 4} y="-7" width=${ma.length * 7.2 + 8} height="14" rx="2" /><text text-anchor="middle" y="3.5">${ma}</text></g>`);
    el.push(html`<g class=${'o ' + o.loai}>${phan}</g>`);
  }
  for (const o of oChung) el.push(veLoChung(p, H, o, S));
  return el;
}
