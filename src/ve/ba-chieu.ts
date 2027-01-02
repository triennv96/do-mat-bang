// Dựng 3D từ mặt bằng: tường xám nhạt có lỗ cửa, sàn gỗ sáng, tường gần mắt tự mờ.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { hinhPhong } from './banve.ts';
import type { Phong, Vat } from './mohinh.ts';
import { MON, mauOp, mauSan, type Mon } from './danhmuc.ts';
import { khungVat } from './vat.ts';
import { hinhThang, layThang } from './thang.ts';

const M = (mm: number) => mm / 1000;

export interface Canh { huy(): void; chup(): string; xoay(goc: number): void; phong(k: number): void; tren(): void; macDinh(): void }

/** Cắt một mặt tường dài L, cao H thành các hình chữ nhật đặc tránh các lỗ. */
function catO(L: number, H: number, lo: { a: number; b: number; d: number; t: number }[]) {
  const xs = [...new Set([0, L, ...lo.flatMap(o => [o.a, o.b])])].filter(x => x >= 0 && x <= L).sort((a, b) => a - b);
  const out: [number, number, number, number][] = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const [x0, x1] = [xs[i], xs[i + 1]];
    if (x1 - x0 < 1e-6) continue;
    const giua = (x0 + x1) / 2;
    const cat = lo.filter(o => o.a <= giua && o.b >= giua).sort((p, q) => p.d - q.d);
    let y = 0;
    for (const o of cat) { if (o.d > y) out.push([x0, x1, y, o.d]); y = Math.max(y, o.t); }
    if (y < H) out.push([x0, x1, y, H]);
  }
  return out;
}

/** Dựng một phòng, hoặc cả tầng (nhiều phòng theo vị trí đã sắp xếp) trong cùng một cảnh. */
export function dungCanh(el: HTMLElement, dsVao: Phong | Phong[]): Canh {
  const dsP = Array.isArray(dsVao) ? dsVao : [dsVao];
  const C = M(Math.max(...dsP.map(x => x.caoTran)));
  const tatCa = dsP.flatMap(x => hinhPhong(x).d);
  const xs = tatCa.map(v => v[0]), ys = tatCa.map(v => v[1]);
  const cx = M((Math.min(...xs) + Math.max(...xs)) / 2), cz = M((Math.min(...ys) + Math.max(...ys)) / 2);
  const co = Math.max(M(Math.max(...xs) - Math.min(...xs)), M(Math.max(...ys) - Math.min(...ys)), 2);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f3f4f6');
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);
  const cam = new THREE.PerspectiveCamera(45, 1, 0.05, 300);
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9c3b8', 1.6));
  scene.add(new THREE.AmbientLight('#ffffff', 1.1));
  const den2 = new THREE.DirectionalLight('#ffffff', 0.9);
  den2.position.set(cx + co, C * 3, cz + co * 1.3);
  scene.add(den2);
  const den = new THREE.DirectionalLight('#ffffff', 1.1);
  den.position.set(cx - co, C * 4, cz - co * 0.7);
  scene.add(den);

  const nen = new THREE.Mesh(new THREE.CircleGeometry(co * 10, 64), new THREE.MeshStandardMaterial({ color: '#e8eaed' }));
  nen.rotation.x = -Math.PI / 2; nen.position.set(cx, -0.003, cz);
  scene.add(nen);

  const nhom: { g: THREE.Group; no: THREE.Vector3; vat: THREE.MeshStandardMaterial[] }[] = [];
  const dungPhong = (p: Phong) => {
  const H = hinhPhong(p);
  const C = M(p.caoTran), D = M(p.day);
  if (p.khep && H.d.length >= 3) {
    const shape = new THREE.Shape(H.d.map(([x, y]) => new THREE.Vector2(M(x), -M(y))));
    const san = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: p.san ? mauSan(p.san) : '#d9bf98', roughness: 0.8 }));
    san.rotation.x = -Math.PI / 2;
    scene.add(san);
  }

  const vatTuong = () => new THREE.MeshStandardMaterial({ color: '#e9e7e3', roughness: 0.95 });
  const dau = nhom.length;
  for (const w of H.tuong) {
    const g = new THREE.Group();
    const L = M(w.t.dai);
    // Hệ trục tường: x dọc tường, y lên, z ra ngoài
    const ux = new THREE.Vector3(w.u[0], 0, w.u[1]), uz = new THREE.Vector3(w.no[0], 0, w.no[1]);
    g.matrixAutoUpdate = false;
    // Trục z phải theo quy tắc tay phải (x × y), nếu không mặt bị lật và ánh sáng sai
    const zz = new THREE.Vector3().crossVectors(ux, new THREE.Vector3(0, 1, 0));
    const ra = zz.dot(uz) > 0 ? 1 : -1;               // phía ngoài là +z hay −z
    g.matrix.makeBasis(ux, new THREE.Vector3(0, 1, 0), zz).setPosition(M(w.a[0]), 0, M(w.a[1]));
    const lo = p.o.filter(o => o.tuong === w.t.id).map(o => ({ a: M(o.cach), b: M(o.cach + o.rong), d: M(o.cachSan), t: M(o.cachSan + o.cao), o }));
    const vat = [vatTuong()];
    for (const [x0, x1, y0, y1] of catO(L, C, lo)) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, D), vat[0]);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, ra * D / 2);
      g.add(m);
    }
    for (const l of lo) {
      if (l.o.loai === 'cuaSo') {
        const kinh = new THREE.MeshStandardMaterial({ color: '#9ec9e6', transparent: true, opacity: 0.45 });
        vat.push(kinh);
        const k = new THREE.Mesh(new THREE.BoxGeometry(l.b - l.a, l.t - l.d, 0.01), kinh);
        k.position.set((l.a + l.b) / 2, (l.d + l.t) / 2, ra * D / 2); g.add(k);
      } else if (l.o.loai === 'cuaDi') {
        const go = new THREE.MeshStandardMaterial({ color: '#a77b52', transparent: true });
        vat.push(go);
        const c = new THREE.Mesh(new THREE.BoxGeometry(l.b - l.a, l.t - l.d, 0.04), go);
        c.position.set((l.a + l.b) / 2, (l.d + l.t) / 2, ra * D * 0.25); g.add(c);
      }
    }
    // Mảng ốp: tấm mỏng sát mặt trong / mặt ngoài, chừa lỗ cửa
    for (const [op, z] of [[w.t.opTrong, -0.004], [w.t.opNgoai, D + 0.004]] as const) {
      if (!op) continue;
      const vl = new THREE.MeshStandardMaterial({ color: mauOp(op.vl), roughness: 0.7, transparent: true });
      vat.push(vl);
      for (const [x0, x1, y0, y1] of catO(L, Math.min(M(op.cao), C), lo)) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.006), vl);
        m.position.set((x0 + x1) / 2, (y0 + y1) / 2, ra * z); g.add(m);
      }
    }
    g.updateMatrixWorld(true);
    scene.add(g);
    nhom.push({ g, no: uz, vat });
  }

  // Khối góc nối hai tường, lấy đúng hình góc trên mặt bằng nên góc xiên cũng kín
  H.goc.forEach((gc, j) => {
    if (!gc || !nhom[dau + j]) return;
    const pts = [gc.v, gc.p1, gc.m, gc.p2].map(([x, y]) => new THREE.Vector2(M(x), -M(y)));
    if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();   // mặt hướng ra ngoài, không bị khuất
    const sh = new THREE.Shape(pts);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: C, bevelEnabled: false }), nhom[dau + j].vat[0]);
    m.rotation.x = -Math.PI / 2;
    scene.add(m);
  });

  // Đồ vật: khối đùn từ khung trên mặt bằng, đặt theo cao độ
  const mauVat = (m: Mon) => ({
    cot: '#d5d0c8', dam: '#d8d3cb', tham: '#c9a7a0', cay: '#6aa56a', tivi: '#26292d', tranh: '#7f98a8', rem: '#eadfca',
    giuong: '#c8b49a', sofa: '#8d97a3', ghe: '#a77b52', tuLanh: '#e4e6e8', mayGiat: '#eef0f2', bonCau: '#fafafa', lavabo: '#fafafa', bonTam: '#fafafa', chau: '#cfd3d6', bep: '#2e3135',
  } as Record<string, string>)[m.hinh] || ({ dien: '#fff3c4', nuoc: '#a9d2ee', ketCau: '#d5d0c8', noiThat: '#b48a63', thietBi: '#e9ebee', trangTri: '#cbb8a0' } as Record<string, string>)[m.nhom];
  const khoi = (vt: Vat, m: Mon) => {
    const k = khungVat(H.tuong, vt);
    if (!k) return;
    const pts = k.goc.map(([x, y]) => new THREE.Vector2(M(x), -M(y)));
    if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();
    const vl = new THREE.MeshStandardMaterial({ color: mauVat(m), roughness: 0.75 });
    const add = (y0: number, cao: number, sh = new THREE.Shape(pts)) => {
      const me = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: Math.max(cao, 0.008), bevelEnabled: false }), vl);
      me.rotation.x = -Math.PI / 2; me.position.y = y0; scene.add(me);
    };
    if (m.hinh === 'cauThang') {
      // Cầu thang khối liền ốp gỗ, lan can kính tay vịn gỗ (hoặc song đứng), chiếu nghỉ đặc
      const th = layThang(vt);
      const h = hinhThang(th, k.hr, k.hs, p.caoTran);
      const vlGo = new THREE.MeshStandardMaterial({ color: '#c99d6e', roughness: 0.7, side: THREE.DoubleSide });
      const vlVin = new THREE.MeshStandardMaterial({ color: '#8b5a33', roughness: 0.55, side: THREE.DoubleSide });
      const vlKinh = new THREE.MeshStandardMaterial({ color: '#9ec9e6', roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
      const the = ([a, b]: [number, number]): [number, number] => [k.tam[0] + k.u[0] * a + k.v[0] * b, k.tam[1] + k.u[1] * a + k.v[1] * b];
      const q = (d: [number, number]) => { const [x, y] = the(d); return new THREE.Vector2(M(x), -M(y)); };
      const phien = (d: [number, number][], y0: number, cao: number, vl: THREE.Material) => {
        const ps = d.map(q); if (THREE.ShapeUtils.isClockWise(ps)) ps.reverse();
        const me = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(ps), { depth: cao, bevelEnabled: false }), vl);
        me.rotation.x = -Math.PI / 2; me.position.y = y0; scene.add(me);
      };
      const rongM = (ve: { rong: number }) => M(ve.rong);
      const huong3 = (v: [number, number]) => { const x = k.u[0] * v[0] + k.v[0] * v[1], y = k.u[1] * v[0] + k.v[1] * v[1]; return new THREE.Vector3(x, 0, y).normalize(); };
      // Tấm đứng theo vế: hình 2D (dọc vế d mét, cao y mét), dày theo phương ngang vế
      const tamDung = (ve: typeof h.ve[0], w: number, hinh: [number, number][], day: number, vl: THREE.Material) => {
        const sh = new THREE.Shape(hinh.map(([d, y]) => new THREE.Vector2(d, y)));
        const geo = new THREE.ExtrudeGeometry(sh, { depth: day, bevelEnabled: false });
        const me = new THREE.Mesh(geo, vl);
        const [ox, oy] = the([ve.goc[0] + ve.ngang[0] * w, ve.goc[1] + ve.ngang[1] * w]);
        const mt = new THREE.Matrix4().makeBasis(huong3(ve.huong as [number, number]), new THREE.Vector3(0, 1, 0), huong3(ve.ngang as [number, number]));
        mt.setPosition(M(ox), 0, M(oy));
        me.applyMatrix4(mt); scene.add(me);
      };
      // Kiểu thang khối liền (bê tông ốp gỗ): mỗi vế một khối đặc — mặt trên bậc, bụng dưới phẳng nghiêng
      const vlThan = new THREE.MeshStandardMaterial({ color: '#c9b08f', roughness: 0.85, side: THREE.DoubleSide });
      const TB = 0.03, CAO_LC = 0.9, DAY_BUNG = 0.15;
      const vlSong = new THREE.MeshStandardMaterial({ color: '#1f2123', roughness: 0.5, side: THREE.DoubleSide });
      // Mép (toạ độ cục bộ, mm) nằm sát một tường của phòng thì không làm lan can
      const kcDoan = (pt: [number, number], a: number[], b: number[]) => {
        const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / l2));
        return Math.hypot(pt[0] - a[0] - t * dx, pt[1] - a[1] - t * dy);
      };
      const satTuong = (A: [number, number], B: [number, number]) => H.tuong.some(tw =>
        [0.15, 0.5, 0.85].every(f => kcDoan(the([A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]), tw.a, tw.b) < 150));
      // Lan can ngang quanh chiếu nghỉ: mỗi cạnh trừ phần nối với vế và phần sát tường
      const trongDa = (pt: [number, number], d: [number, number][]) => { let c = false; for (let a = 0, b = d.length - 1; a < d.length; b = a++) if ((d[a][1] > pt[1]) !== (d[b][1] > pt[1]) && pt[0] < (d[b][0] - d[a][0]) * (pt[1] - d[a][1]) / (d[b][1] - d[a][1]) + d[a][0]) c = !c; return c; };
      const lanCanNghi = (ng: [number, number][], cac: { d: [number, number][]; cao: number }[]) => {
        const cx = ng.reduce((s2, x) => s2 + x[0], 0) / ng.length, cy = ng.reduce((s2, x) => s2 + x[1], 0) / ng.length;
        const mepVe = h.ve.flatMap(v => {
          const Q = (d: number, w2: number): [number, number] => [v.goc[0] + v.huong[0] * d + v.ngang[0] * w2, v.goc[1] + v.huong[1] * d + v.ngang[1] * w2];
          return [[Q(0, 0), Q(0, v.rong)], [Q(v.dai, 0), Q(v.dai, v.rong)]] as [number, number][][];
        });
        ng.forEach((A, ia) => {
          const B = ng[(ia + 1) % ng.length];
          const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy);
          if (l < 1) return;
          const hu: [number, number] = [dx / l, dy / l];
          let ngg: [number, number] = [-hu[1], hu[0]];
          if ((cx - A[0]) * ngg[0] + (cy - A[1]) * ngg[1] < 0) ngg = [hu[1], -hu[0]];
          // Bỏ các đoạn trùng mép đầu/cuối vế (chỗ đi lên xuống)
          let khoang: [number, number][] = [[0, l]];
          for (const [e1, e2] of mepVe) {
            const lech = (pt: [number, number]) => Math.abs((pt[0] - A[0]) * ngg[0] + (pt[1] - A[1]) * ngg[1]);
            if (lech(e1) > 2 || lech(e2) > 2) continue;
            const t1 = (e1[0] - A[0]) * hu[0] + (e1[1] - A[1]) * hu[1], t2 = (e2[0] - A[0]) * hu[0] + (e2[1] - A[1]) * hu[1];
            const lo = Math.min(t1, t2), hi = Math.max(t1, t2);
            khoang = khoang.flatMap(([x0, x1]) => hi <= x0 || lo >= x1 ? [[x0, x1]] : [...(lo > x0 ? [[x0, lo]] : []), ...(hi < x1 ? [[hi, x1]] : [])] as [number, number][]);
          }
          // Cắt mỗi đoạn theo ô chiếu nghỉ (ô bậc xòe/chéo cao khác nhau): mỗi khúc một độ cao
          const caoTai = (t: number) => { const pt: [number, number] = [A[0] + hu[0] * t + ngg[0] * 60, A[1] + hu[1] * t + ngg[1] * 60]; const o = cac.find(c => trongDa(pt, c.d)) || cac[0]; return M(o.cao); };
          const khuc: [number, number, number][] = [];
          for (const [x0, x1] of khoang) {
            let a0 = x0, y0k = caoTai(x0 + 1);
            for (let t = x0 + 20; t < x1; t += 20) { const y = caoTai(t); if (Math.abs(y - y0k) > 0.001) { khuc.push([a0, t, y0k]); a0 = t; y0k = y; } }
            khuc.push([a0, x1, y0k]);
          }
          for (const [x0, x1, yN] of khuc) {
            if (x1 - x0 < 40) continue;
            const g0: [number, number] = [A[0] + hu[0] * x0, A[1] + hu[1] * x0], g1: [number, number] = [A[0] + hu[0] * x1, A[1] + hu[1] * x1];
            if (satTuong(g0, g1)) continue;
            const gv = { goc: g0, huong: hu, ngang: ngg, dai: x1 - x0, rong: 0, bac: 1 } as typeof h.ve[0];
            const Lm = M(x1 - x0), o = (dayMm: number) => 35 - dayMm / 2;
            const ngangY = (d0: number, d1: number, y1: number, y2: number): [number, number][] => [[d0, y1], [d1, y1], [d1, y2], [d0, y2]];
            if (th.lanCan === 'kinh') tamDung(gv, o(12), ngangY(0, Lm, yN + 0.02, yN + CAO_LC - 0.05), 0.012, vlKinh);
            else {
              const soSong = Math.max(1, Math.round(Lm / 0.12));
              for (let k2 = 1; k2 < soSong; k2++) { const d = Lm * k2 / soSong; tamDung(gv, o(24), ngangY(d - 0.012, d + 0.012, yN, yN + CAO_LC - 0.03), 0.024, vlSong); }
              for (const d of [0.035, Lm - 0.035]) tamDung(gv, o(70), ngangY(d - 0.035, d + 0.035, yN, yN + CAO_LC + 0.05), 0.07, vlVin);
            }
            tamDung(gv, o(60), ngangY(0, Lm, yN + CAO_LC - 0.05, yN + CAO_LC + 0.01), 0.06, vlVin);
          }
        });
      };
      h.ve.forEach((ve, iv) => {
        const L = M(ve.dai), n = ve.bac, sb = L / n, cb = M(h.caoBac), y0 = (ve.dau || 0) * cb;
        const P = (d: number, w: number): [number, number] => [ve.goc[0] + ve.huong[0] * d + ve.ngang[0] * w, ve.goc[1] + ve.huong[1] * d + ve.ngang[1] * w];
        // Mặt cắt dọc vế: bậc răng cưa ở trên (chừa lớp ốp gỗ), bụng song song đường mũi bậc
        const tan = cb / sb, cos = Math.cos(Math.atan(tan));
        const w = cb + DAY_BUNG / cos;                           // khoảng đứng từ đường mũi bậc xuống bụng
        const bung = (d: number) => y0 + cb + d * tan - w;
        const dChan = Math.min(L, Math.max(0, (w - cb) / tan));  // chỗ bụng chạm sàn / chiếu nghỉ
        // Vế xuất phát từ chiếu nghỉ: kéo bụng lùi 1 bậc vào trong chiếu nghỉ để gặp đúng đáy ô chiếu nghỉ cuối
        const tuNghi = (ve.dau || 0) > 0;
        const mc: [number, number][] = tuNghi ? [[-sb, y0 - TB], [0, y0 - TB]] : [[0, y0]];
        for (let b = 0; b < n; b++) mc.push([b * sb, y0 + (b + 1) * cb - TB], [(b + 1) * sb, y0 + (b + 1) * cb - TB]);
        mc.push([L, Math.max(y0, bung(L))]);
        if (tuNghi) mc.push([-sb, y0 - w]);
        else if (dChan > 0) mc.push([dChan, y0]);
        tamDung(ve, 0, mc, rongM(ve), vlThan);
        // Mặt bậc ốp gỗ, mũi nhô 20 mm
        for (let b = 0; b < n; b++) {
          const d0 = Math.max(0, ve.dai * b / n - 20), d1 = ve.dai * (b + 1) / n;
          phien([P(d0, 0), P(d1, 0), P(d1, ve.rong), P(d0, ve.rong)], y0 + (b + 1) * cb - TB, TB, vlGo);
        }
        // Lan can: mỗi bên vế, trừ bên sát tường
        if (th.lanCan !== 'khong') {
          // Đường mũi bậc: (b·sb, y0+(b+1)·cb), b = 0..n-1; tới mũi bậc cuối thì đi ngang hết vế
          const dM = h.nghi[iv] ? L : (n - 1) * sb, yM = (d: number) => y0 + cb + Math.min(d, dM) * tan;
          const duong = (dy: number): [number, number][] => dM > 0.001 && dM < L - 0.001 ? [[0, yM(0) + dy], [dM, yM(dM) + dy], [L, yM(L) + dy]] : [[0, yM(0) + dy], [L, yM(L) + dy]];
          const dai = (duoi: number, tren: number) => [...duong(duoi), ...duong(tren).reverse()];
          for (const ben of [0, 1]) {
            const wB = ben ? ve.rong : 0;
            if (satTuong(P(0, wB), P(ve.dai, wB))) continue;
            const tim = ben ? ve.rong - 35 : 35;                      // tim lan can cách mép vế 35 mm
            const o = (dayMm: number) => tim - dayMm / 2;            // w để khối dày dayMm nằm giữa tim
            if (th.lanCan === 'kinh') tamDung(ve, o(12), dai(0.02, CAO_LC - 0.05), 0.012, vlKinh);
            else {
              // Song đứng đen: 2 song mỗi bậc, chân trên mặt bậc, đầu chạm tay vịn
              for (let b = 0; b < n; b++) for (const f of [0.28, 0.72]) {
                const d = (b + f) * sb, yChan = y0 + (b + 1) * cb, yDau = yM(d) + CAO_LC - 0.03;
                tamDung(ve, o(24), [[d - 0.012, yChan], [d + 0.012, yChan], [d + 0.012, yDau], [d - 0.012, yDau]], 0.024, vlSong);
              }
              // Trụ gỗ đầu và cuối vế
              for (const d of [0.035, L - 0.035]) {
                const b = Math.min(n - 1, Math.floor(d / sb)), yChan = y0 + (b + 1) * cb;
                tamDung(ve, o(70), [[d - 0.035, yChan], [d + 0.035, yChan], [d + 0.035, yM(d) + CAO_LC + 0.05], [d - 0.035, yM(d) + CAO_LC + 0.05]], 0.07, vlVin);
              }
            }
            tamDung(ve, o(60), dai(CAO_LC - 0.05, CAO_LC + 0.01), 0.06, vlVin);
          }
        }
        // Chiếu nghỉ: tấm đặc dày như sàn, mặt ốp gỗ
        if (h.oNghi[iv]) {
                    // Các ô chiếu nghỉ là khối đặc chung một đáy phẳng = mặt ô đầu − w (gặp đúng bụng vế đến):
          // ô cao hơn (chéo / xòe quạt) đặc kín từ đáy lên, không hở khe giữa các ô
          const yDay = M(h.oNghi[iv][0].cao) - w;
          for (const o of h.oNghi[iv]) { const yo = M(o.cao); phien(o.d, yDay, yo - TB - yDay, vlThan); phien(o.d, yo - TB, TB, vlGo); }
          if (th.lanCan !== 'khong') lanCanNghi(h.nghi[iv], h.oNghi[iv]);
        }
      });
      // Thang xoắn ốc: bậc rẻ quạt quanh trụ giữa, lan can song theo mép ngoài
      if (h.xoan) {
        const { R, rc, a0, da } = h.xoan, cb = M(h.caoBac);
        const Pc = (a: number, rr: number): [number, number] => [Math.cos(a) * rr, Math.sin(a) * rr];
        const W3 = (q: [number, number], y: number) => { const [x, z] = the(q); return new THREE.Vector3(M(x), y, M(z)); };
        const ong = (a: THREE.Vector3, b: THREE.Vector3, rr: number, vl: THREE.Material) => {
          const d = new THREE.Vector3().subVectors(b, a);
          const me = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, d.length(), 10), vl);
          me.position.copy(a).addScaledVector(d, 0.5);
          me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
          scene.add(me);
        };
        const dinh: THREE.Vector3[] = [];
        for (let b = 0; b < h.bac; b++) {
          const a1 = a0 + b * da, a2 = a1 + da, y = (b + 1) * cb, d: [number, number][] = [];
          for (let k2 = 0; k2 <= 6; k2++) d.push(Pc(a1 + (a2 - a1) * k2 / 6, R));
          d.push(Pc(a2, rc), Pc(a1, rc));
          phien(d, y - 0.06, 0.06, vlGo);
          if (th.lanCan !== 'khong') {
            const am = (a1 + a2) / 2, q = Pc(am, R - 45);
            ong(W3(q, y), W3(q, y + CAO_LC), 0.012, vlSong);
            dinh.push(W3(q, y + CAO_LC));
          }
        }
        ong(W3([0, 0], 0), W3([0, 0], M(p.caoTran)), M(rc), vlVin);
        for (let k2 = 1; k2 < dinh.length; k2++) ong(dinh[k2 - 1], dinh[k2], 0.025, vlVin);
      }
      return;
    }
    if (m.hinh === 'sen' || m.hinh === 'thoat') { add(0.002, 0.004); return; }
    add(M(vt.cachSan), M(vt.cao) || 0.01);
  };
  for (const vt of p.vat || []) { const m = MON[vt.mon]; if (m) khoi(vt, m); }
  };
  for (const ph of dsP) dungPhong(ph);

  const ctr = new OrbitControls(cam, renderer.domElement);
  ctr.enableDamping = true;
  ctr.maxPolarAngle = Math.PI / 2 - 0.02;
  ctr.minDistance = 0.5; ctr.maxDistance = co * 8;
  const macDinh = () => {
    ctr.target.set(cx, C * 0.35, cz);
    // màn dọc (điện thoại) thì lùi xa hơn để thấy trọn bề ngang
    const tl = el.clientWidth && el.clientHeight ? el.clientWidth / el.clientHeight : 1.5;
    const k = Math.max(1, Math.min(3, 1.5 / tl));
    cam.position.set(cx + co * 0.9 * k, (co * 1.15 + C) * k, cz + co * 1.2 * k);
    ctr.update();
  };
  macDinh();

  const co2 = () => {
    const { clientWidth: w, clientHeight: h } = el;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    cam.aspect = w / Math.max(h, 1); cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(co2); ro.observe(el); co2();

  let chay = true;
  const nhin = new THREE.Vector3();
  const vong = () => {
    if (!chay) return;
    ctr.update();
    nhin.subVectors(ctr.target, cam.position).setY(0).normalize();
    for (const n of nhom) {
      const mo = nhin.dot(n.no) < -0.3;        // tường giữa mắt và phòng
      for (const v of n.vat) {
        const op = mo ? 0.18 : (v.color.getHex() === 0x9ec9e6 ? 0.45 : 1);
        if (v.opacity !== op || v.transparent !== (op < 1)) { v.opacity = op; v.transparent = op < 1; v.depthWrite = op >= 1; v.needsUpdate = true; }
      }
    }
    renderer.render(scene, cam);
    requestAnimationFrame(vong);
  };
  vong();

  const quay = (goc: number) => {
    const v = cam.position.clone().sub(ctr.target);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), goc);
    cam.position.copy(ctr.target).add(v);
  };
  return {
    huy() { chay = false; ro.disconnect(); ctr.dispose(); renderer.dispose(); renderer.domElement.remove(); },
    chup() { renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png'); },
    xoay: quay,
    phong(k: number) { const v = cam.position.clone().sub(ctr.target).multiplyScalar(k); cam.position.copy(ctr.target).add(v); },
    tren() { cam.position.set(cx, co * 1.9 + C, cz + 0.001); ctr.target.set(cx, 0, cz); },
    macDinh,
  };
}
