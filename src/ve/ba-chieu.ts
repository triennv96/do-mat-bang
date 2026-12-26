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

export function dungCanh(el: HTMLElement, p: Phong): Canh {
  const H = hinhPhong(p);
  const C = M(p.caoTran), D = M(p.day);
  const xs = H.d.map(v => v[0]), ys = H.d.map(v => v[1]);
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

  if (p.khep && H.d.length >= 3) {
    const shape = new THREE.Shape(H.d.map(([x, y]) => new THREE.Vector2(M(x), -M(y))));
    const san = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: p.san ? mauSan(p.san) : '#d9bf98', roughness: 0.8 }));
    san.rotation.x = -Math.PI / 2;
    scene.add(san);
  }

  const vatTuong = () => new THREE.MeshStandardMaterial({ color: '#e9e7e3', roughness: 0.95 });
  const nhom: { g: THREE.Group; no: THREE.Vector3; vat: THREE.MeshStandardMaterial[] }[] = [];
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
    if (!gc || !nhom[j]) return;
    const pts = [gc.v, gc.p1, gc.m, gc.p2].map(([x, y]) => new THREE.Vector2(M(x), -M(y)));
    if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse();   // mặt hướng ra ngoài, không bị khuất
    const sh = new THREE.Shape(pts);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: C, bevelEnabled: false }), nhom[j].vat[0]);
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
      // Bậc thang theo từng vế; chiếu nghỉ ở cao độ cuối vế trước
      const h = hinhThang(layThang(vt), k.hr, k.hs, p.caoTran);
      const q = ([a, b]: [number, number]) => new THREE.Vector2(M(k.tam[0] + k.u[0] * a + k.v[0] * b), -M(k.tam[1] + k.u[1] * a + k.v[1] * b));
      const mieng = (d: [number, number][], cao: number) => { const ps = d.map(q); if (THREE.ShapeUtils.isClockWise(ps)) ps.reverse(); add(0, cao, new THREE.Shape(ps)); };
      let truoc = 0;
      h.ve.forEach((ve, iv) => {
        for (let b = 0; b < ve.bac; b++) {
          const d0 = ve.dai * b / ve.bac, d1 = ve.dai * (b + 1) / ve.bac;
          const P = (d: number, w: number): [number, number] => [ve.goc[0] + ve.huong[0] * d + ve.ngang[0] * w, ve.goc[1] + ve.huong[1] * d + ve.ngang[1] * w];
          mieng([P(d0, 0), P(d1, 0), P(d1, ve.rong), P(d0, ve.rong)], M((truoc + b + 1) * h.caoBac));
        }
        truoc += ve.bac;
        if (h.nghi[iv]) mieng(h.nghi[iv], M(truoc * h.caoBac));
      });
      return;
    }
    if (m.hinh === 'sen' || m.hinh === 'thoat') { add(0.002, 0.004); return; }
    add(M(vt.cachSan), M(vt.cao) || 0.01);
  };
  for (const vt of p.vat || []) { const m = MON[vt.mon]; if (m) khoi(vt, m); }

  const ctr = new OrbitControls(cam, renderer.domElement);
  ctr.enableDamping = true;
  ctr.maxPolarAngle = Math.PI / 2 - 0.02;
  ctr.minDistance = 0.5; ctr.maxDistance = co * 8;
  const macDinh = () => {
    ctr.target.set(cx, C * 0.35, cz);
    cam.position.set(cx + co * 0.9, co * 1.15 + C, cz + co * 1.2);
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
