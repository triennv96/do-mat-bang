// Sắp xếp phòng: vẽ mọi phòng của một tầng, kéo phòng vào chỗ, tự hít chung vách với phòng bên cạnh.
import { html } from 'htm/preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { hinhPhong, vePhongTinh } from './banve.ts';
import { dienTich, dinh, gocTrong, oChung, tenGoc, type Diem, type Phong } from './mohinh.ts';

interface Props {
  ds: Phong[];                 // phòng của tầng đang xem
  idChon: string;
  onChon: (id: string) => void;
  onDoi: (id: string, goc: Diem) => void;
  onMo: (id: string) => void;
  dim: number;
}

type View = { s: number; tx: number; ty: number };
const dot = (a: Diem, b: Diem) => a[0] * b[0] + a[1] * b[1];

/** Mép ngoài từng tường của phòng (đã dời): a, b, pháp tuyến ra ngoài, hướng dọc. */
function mepNgoai(p: Phong, d: Diem) {
  const H = hinhPhong(p);
  return H.tuong.map(w => {
    const a: Diem = [w.a[0] + d[0] + w.no[0] * p.day, w.a[1] + d[1] + w.no[1] * p.day];
    const b: Diem = [w.b[0] + d[0] + w.no[0] * p.day, w.b[1] + d[1] + w.no[1] * p.day];
    const trongA: Diem = [w.a[0] + d[0], w.a[1] + d[1]], trongB: Diem = [w.b[0] + d[0], w.b[1] + d[1]];
    return { a, b, trongA, trongB, no: w.no, u: w.u, day: p.day };
  });
}

/** Tìm độ dời nhỏ để phòng p (đang dời d) hít vào phòng khác: mặt trong p trùng mặt ngoài phòng kia (chung một vách). */
export function hitVach(p: Phong, d: Diem, khac: Phong[], nguong: number): Diem {
  const ket: Diem = [d[0], d[1]];
  const daDung: Diem[] = [];
  for (let lan = 0; lan < 2; lan++) {
    const me = mepNgoai(p, ket);
    let tot: { c: number; n: Diem } | null = null;
    for (const q of khac) {
      for (const wq of mepNgoai(q, [0, 0])) {
        for (const w of me) {
          if (dot(w.no, wq.no) > -0.995) continue;                 // phải đối mặt nhau
          if (daDung.some(n => Math.abs(dot(n, wq.no)) > 0.9)) continue;
          // khoảng cách dọc pháp tuyến giữa mặt trong của p và mặt ngoài của q
          const c = dot([wq.a[0] - w.trongA[0], wq.a[1] - w.trongA[1]], wq.no);
          if (Math.abs(c) > nguong) continue;
          // hai đoạn phải chồng nhau theo chiều dọc
          const t0 = dot(w.trongA, wq.u), t1 = dot(w.trongB, wq.u), s0 = dot(wq.a, wq.u), s1 = dot(wq.b, wq.u);
          if (Math.min(Math.max(t0, t1), Math.max(s0, s1)) - Math.max(Math.min(t0, t1), Math.min(s0, s1)) < 50) continue;
          if (!tot || Math.abs(c) < Math.abs(tot.c)) tot = { c: -c, n: wq.no };
        }
      }
    }
    if (!tot) break;
    ket[0] -= tot.n[0] * tot.c; ket[1] -= tot.n[1] * tot.c;
    daDung.push(tot.n);
  }
  // Canh thẳng góc ngoài theo hướng còn lại nếu gần
  const goc = (ph: Phong, dd: Diem) => mepNgoai(ph, dd).map(w => w.a);
  const mine = goc(p, ket);
  let bx: number | null = null, by: number | null = null;
  for (const q of khac) for (const g of goc(q, [0, 0])) for (const m of mine) {
    const dx = g[0] - m[0], dy = g[1] - m[1];
    if (Math.abs(dx) < nguong && !daDung.some(n => Math.abs(n[0]) > 0.9) && (bx === null || Math.abs(dx) < Math.abs(bx))) bx = dx;
    if (Math.abs(dy) < nguong && !daDung.some(n => Math.abs(n[1]) > 0.9) && (by === null || Math.abs(dy) < Math.abs(by))) by = dy;
  }
  if (bx !== null) ket[0] += bx;
  if (by !== null) ket[1] += by;
  return ket;
}

export function SapXep(pr: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const [kt, setKt] = useState<[number, number]>([0, 0]);
  const [v, setV] = useState<View>({ s: 0.1, tx: 100, ty: 100 });
  const [keo, setKeo] = useState<{ id: string; tu: Diem; d: Diem; hit?: string } | null>(null);
  const pan = useRef<{ x: number; y: number; v: View } | null>(null);
  const S = (q: Diem): Diem => [q[0] * v.s + v.tx, q[1] * v.s + v.ty];
  const Wd = (x: number, y: number): Diem => [(x - v.tx) / v.s, (y - v.ty) / v.s];
  const toaDo = (e: PointerEvent | WheelEvent): [number, number] => { const r = svg.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => { const r = svg.current!.getBoundingClientRect(); setKt([r.width, r.height]); });
    ro.observe(svg.current!);
    return () => ro.disconnect();
  }, []);
  const vua = () => {
    const pts = pr.ds.flatMap(p => p.tuong.length ? dinh(p) : []);
    const [w, h] = kt;
    if (!w || !h || !pts.length) return;
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs) - 600, Math.max(...xs) + 600, Math.min(...ys) - 600, Math.max(...ys) + 600];
    const s = Math.min(w / (x1 - x0), (h - 120) / (y1 - y0), 0.4);
    setV({ s, tx: w / 2 - (x0 + x1) / 2 * s, ty: (h - 70) / 2 - (y0 + y1) / 2 * s });
  };
  useEffect(vua, [kt[0] > 0, pr.ds.length]);

  const xuong = (e: PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const [x, y] = toaDo(e);
    pan.current = { x, y, v };
  };
  const di = (e: PointerEvent) => {
    const [x, y] = toaDo(e);
    if (keo) {
      const q = Wd(x, y);
      const tho: Diem = [q[0] - keo.tu[0], q[1] - keo.tu[1]];
      const p = pr.ds.find(r => r.id === keo.id)!;
      const khac = pr.ds.filter(r => r.id !== keo.id && r.khep);
      const d = hitVach(p, tho, khac, 14 / v.s + 40);
      let hit: string | undefined;
      if (Math.hypot(d[0] - tho[0], d[1] - tho[1]) > 0.5) {
        // phòng gần nhất (theo khung bao) là phòng vừa hít
        const kc = (q: Phong) => { const a = dinh(p).map(x => [x[0] + d[0], x[1] + d[1]]), b = dinh(q); let m = Infinity; for (const x of a) for (const y of b) m = Math.min(m, Math.hypot(x[0] - y[0], x[1] - y[1])); return m; };
        hit = khac.slice().sort((a, b) => kc(a) - kc(b))[0]?.ten;
      }
      setKeo({ ...keo, d: [Math.round(d[0]), Math.round(d[1])], hit });
      return;
    }
    if (pan.current) { const P = pan.current; setV({ ...P.v, tx: P.v.tx + x - P.x, ty: P.v.ty + y - P.y }); }
  };
  const len = () => {
    if (keo) {
      const p = pr.ds.find(r => r.id === keo.id)!;
      if (Math.hypot(keo.d[0], keo.d[1]) > 1) pr.onDoi(keo.id, [p.goc[0] + keo.d[0], p.goc[1] + keo.d[1]]);
      setKeo(null);
    }
    pan.current = null;
  };
  const lan = (e: WheelEvent) => {
    e.preventDefault();
    const [x, y] = toaDo(e);
    const k = Math.exp(-e.deltaY * 0.0015), s = Math.max(0.01, Math.min(2, v.s * k));
    setV({ s, tx: x - (x - v.tx) * s / v.s, ty: y - (y - v.ty) * s / v.s });
  };
  useEffect(() => { const el = svg.current!; el.addEventListener('wheel', lan, { passive: false }); return () => el.removeEventListener('wheel', lan); });

  const P = (d: Diem[]) => d.map(q => S(q).join(',')).join(' ');
  const el: any[] = [], tren: any[] = [];
  const xoayChu = (u: Diem) => { const ang = Math.atan2(u[1], u[0]) * 180 / Math.PI; return ang > 90 || ang < -90 ? ang + 180 : ang; };
  // Phòng đang chọn vẽ sau cùng để số đo nằm trên
  for (const p of [...pr.ds].sort((a, b) => (a.id === pr.idChon ? 1 : 0) - (b.id === pr.idChon ? 1 : 0))) {
    if (!p.tuong.length) continue;
    const d: Diem = keo?.id === p.id ? keo.d : [0, 0];
    const H = hinhPhong(p);
    const dd = (q: Diem): Diem => [q[0] + d[0], q[1] + d[1]];
    const Sd = (q: Diem) => S(dd(q));
    const chon = p.id === pr.idChon;
    const bam = (e: PointerEvent) => {
      e.stopPropagation();
      (e.target as Element).setPointerCapture?.(e.pointerId);
      pr.onChon(p.id);
      const [x, y] = toaDo(e);
      setKeo({ id: p.id, tu: Wd(x, y), d: [0, 0] });
    };
    const ao = oChung(p, pr.ds);
    const g: any[] = [...vePhongTinh(p, Sd, v.s, chon ? 'nen-phong' : 'nen-phong sx-mo', ao)];
    // Lớp bắt chạm: sàn + thân tường
    if (p.khep) g.push(html`<polygon points=${P(H.d.map(dd))} class="sx-bat" onPointerDown=${bam} onDblClick=${() => pr.onMo(p.id)} />`);
    for (const w of H.tuong) g.push(html`<polygon points=${P(([w.a, w.b, [w.b[0] + w.no[0] * p.day, w.b[1] + w.no[1] * p.day], [w.a[0] + w.no[0] * p.day, w.a[1] + w.no[1] * p.day]] as Diem[]).map(dd))} class="sx-bat" onPointerDown=${bam} onDblClick=${() => pr.onMo(p.id)} />`);
    const xs = H.d.map(q => q[0] + d[0]), ys = H.d.map(q => q[1] + d[1]);
    const c = S([(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]);
    if (p.khep) g.push(html`<text x=${c[0]} y=${c[1] - 2} text-anchor="middle" class=${'sx-ten' + (chon ? '' : ' mo')}>${p.ten}</text><text x=${c[0]} y=${c[1] + 13} text-anchor="middle" class="sx-dt">${(Math.abs(dienTich(H.d)) / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} m²</text>`);
    if (chon) {
      const so: any[] = [];
      H.tuong.forEach((w, j) => {
        const a = dd(w.a), b = dd(w.b), rot = xoayChu(w.u);
        const oa: Diem = [a[0] + w.no[0] * p.day, a[1] + w.no[1] * p.day], ob: Diem = [b[0] + w.no[0] * p.day, b[1] + w.no[1] * p.day];
        if (pr.dim > 0) {
          const [nx, ny] = [w.no[0] * 5, w.no[1] * 5], [ux, uy] = [w.u[0] * 5, w.u[1] * 5];
          const vach = (Q: Diem) => html`<line x1=${Q[0] - nx - ux} y1=${Q[1] - ny - uy} x2=${Q[0] + nx + ux} y2=${Q[1] + ny + uy} class="sx-dim" />`;
          const chu = (A: Diem, B: Diem, lechPx: number, txt: string, cls: string) => html`<text transform=${`translate(${(A[0] + B[0]) / 2 + w.no[0] * lechPx} ${(A[1] + B[1]) / 2 + w.no[1] * lechPx}) rotate(${rot})`} text-anchor="middle" y="3.5" class=${'sx-so ' + cls}>${txt}</text>`;
          // Ngoài: tổng chiều dài mặt ngoài của cả bức tường (tính tới góc ngoài, kể cả phần có cửa)
          const i = p.tuong.findIndex(t => t.id === w.t.id), n = p.tuong.length;
          const keo = (g: number | null) => (g === null || Math.abs(g - 180) < 0.5 ? 0 : p.day / Math.tan(g * Math.PI / 360));
          const e0 = keo(gocTrong(p, i)), e1 = keo(p.khep || i < n - 1 ? gocTrong(p, (i + 1) % n) : null);
          const lech = 26 / v.s;
          const A = S([oa[0] + w.no[0] * lech - w.u[0] * e0, oa[1] + w.no[1] * lech - w.u[1] * e0]);
          const B = S([ob[0] + w.no[0] * lech + w.u[0] * e1, ob[1] + w.no[1] * lech + w.u[1] * e1]);
          so.push(html`<line x1=${A[0]} y1=${A[1]} x2=${B[0]} y2=${B[1]} class="sx-dim" />${vach(A)}${vach(B)}${chu(A, B, 9, (w.t.daDo ? '' : '≈') + Math.round(w.t.dai + e0 + e1), 'ngoai')}`);
          // Trong: chuỗi cách góc → rộng cửa → … → cách góc cuối; tường không có cửa ghi chiều dài mặt trong
          const os = [...p.o, ...ao].filter(o => o.tuong === w.t.id).sort((x, y) => x.cach - y.cach);
          const moc = [0, ...os.flatMap(o => [o.cach, o.cach + o.rong]), w.t.dai].filter((x, k, arr) => k === 0 || x - arr[k - 1] > 0.5);
          const li = 16 / v.s;
          const T = (t: number) => S([a[0] - w.no[0] * li + w.u[0] * t, a[1] - w.no[1] * li + w.u[1] * t]);
          if (os.length) so.push(html`<line x1=${T(0)[0]} y1=${T(0)[1]} x2=${T(w.t.dai)[0]} y2=${T(w.t.dai)[1]} class="sx-dim" />`);
          moc.forEach((t, k) => {
            if (os.length) so.push(vach(T(t)));
            if (k === 0) return;
            const doan = t - moc[k - 1], laCua = os.some(o => Math.abs(o.cach - moc[k - 1]) < 1 && Math.abs(o.cach + o.rong - t) < 1);
            if (doan * v.s < 16) return;
            so.push(chu(T(moc[k - 1]), T(t), os.length ? -8 : 0, (os.length ? '' : (w.t.daDo ? '' : '≈')) + Math.round(doan), laCua ? 'cua' : ''));
          });
        }
        // Chữ góc
        const goc = S(dd(H.d[j] || w.a));
        const huong = [w.no[0] - w.u[0], w.no[1] - w.u[1]], l = Math.hypot(huong[0], huong[1]) || 1;
        so.push(html`<text x=${goc[0] + huong[0] / l * 22} y=${goc[1] + huong[1] / l * 22 + 4} text-anchor="middle" class="sx-goc">${tenGoc(j, p)}</text>`);
      });
      tren.push(html`<g key=${'so' + p.id}>${so}</g>`);
    }
    el.push(html`<g key=${p.id} class=${'sx-phong' + (chon ? ' chon' : '')}>${g}</g>`);
  }
  return html`<svg ref=${svg} class="ban-ve sx" onPointerDown=${xuong} onPointerMove=${di} onPointerUp=${len} onPointerCancel=${len}>
    <defs><pattern id="gach" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" class="gach" /></pattern><pattern id="luoi-sx" width=${1000 * v.s} height=${1000 * v.s} patternUnits="userSpaceOnUse" x=${v.tx} y=${v.ty}><path d=${`M ${1000 * v.s} 0 L 0 0 0 ${1000 * v.s}`} fill="none" stroke="#e9eaec" stroke-width="1" /></pattern></defs>
    <rect width="100%" height="100%" fill="url(#luoi-sx)" />
    ${el}
    ${tren}
    ${!pr.ds.some(p => p.tuong.length) && html`<text x=${kt[0] / 2} y=${kt[1] / 2} text-anchor="middle" class="sx-trong">Tầng này chưa có phòng · bấm + Phòng để vẽ</text>`}
  </svg>
  ${keo?.hit && html`<div class="sx-hit">Hít: thẳng mép với ${keo.hit}</div>`}`;
}
