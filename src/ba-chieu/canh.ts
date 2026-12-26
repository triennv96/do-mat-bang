// Dựng cảnh 3D một phòng từ mặt bằng: sàn, tường có lỗ cửa, tấm ốp, phào. Tải riêng khi mở màn 3D.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Diem, MatHang, Phong } from '../core/kieu.ts';
import { dinh, dsTuong } from '../core/hinh.ts';
import { quyCach } from '../core/vattu.ts';
import { anh } from '../data.ts';

const DAY = 0.1;          // tường dày 100 mm
const M = (mm: number) => mm / 1000;

function trongDaGiac(x: number, y: number, d: Diem[]) {
  let vao = false;
  for (let i = 0, j = d.length - 1; i < d.length; j = i++) {
    const [xi, yi] = d[i], [xj, yj] = d[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) vao = !vao;
  }
  return vao;
}

/** Màu thay thế khi chưa có ảnh, đoán theo nhóm màu Find Tiles. */
function mauTheoTen(h?: MatHang, macDinh = '#c9b79c') {
  const s = (h?.colorGroup || h?.color || '').toLowerCase();
  const bang: [RegExp, string][] = [[/trắng|kem/, '#ece8e1'], [/đen/, '#3a3533'], [/ghi|xám/, '#9b9a97'], [/óc chó|nâu đậm|nâu đen/, '#5b4233'],
    [/nâu/, '#8a6a4f'], [/vàng|sồi|be/, '#c8a978'], [/xanh/, '#6f8b86'], [/hồng/, '#d8b2a8']];
  return bang.find(([r]) => r.test(s))?.[1] || macDinh;
}

/** Ảnh mẫu làm vân: khớp tỷ lệ ảnh với khổ tấm thì một ảnh = một tấm, không thì một ảnh = ô 1,2 m. */
function vatLieu(h: MatHang | undefined, kho: [number, number] | null, macDinh: string, cho: Set<Promise<unknown>>) {
  const mat = new THREE.MeshStandardMaterial({ color: mauTheoTen(h, macDinh), roughness: 0.75, side: THREE.DoubleSide });
  if (!h?.image) return mat;
  const p = new THREE.TextureLoader().loadAsync(anh(h.image, 1024)).then(t0 => {
    let t: THREE.Texture<any> = t0;
    // Ảnh tấm ốp có nhãn hãng ở góc trên trái: chỉ lấy phần dưới phải
    if (h.muc === 'tuong') {
      const im = t0.image as HTMLImageElement;
      const c = document.createElement('canvas');
      const [sx, sy] = [Math.round(im.width * 0.35), Math.round(im.height * 0.3)];
      c.width = im.width - sx; c.height = im.height - sy;
      c.getContext('2d')!.drawImage(im, sx, sy, c.width, c.height, 0, 0, c.width, c.height);
      t = new THREE.CanvasTexture(c); t0.dispose();
    }
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    const img = t.image as { width: number; height: number };
    const tl = img.width / img.height;
    let [w, hh] = [1.2, 1.2 / tl];
    if (kho) {
      const [a, b] = kho;
      if (Math.abs(tl - a / b) / (a / b) < 0.35) [w, hh] = [a, b];
      else if (Math.abs(tl - b / a) / (b / a) < 0.35) [w, hh] = [b, a];
    }
    t.repeat.set(1 / w, 1 / hh);
    mat.map = t; mat.color.set('#ffffff'); mat.needsUpdate = true;
  }).catch(() => { /* ảnh lỗi: giữ màu đoán */ });
  cho.add(p);
  return mat;
}

interface Lo { x0: number; x1: number; y0: number; y1: number; kinh: boolean }

/** Chia dải [xa, xb] × [0, cao] thành các ô chữ nhật bỏ phần lỗ cửa. */
function catO(xa: number, xb: number, cao: number, os: Lo[]): [number, number, number, number][] {
  const mocX = [...new Set([xa, xb, ...os.flatMap(o => [o.x0, o.x1]).filter(x => x > xa && x < xb)])].sort((a, b) => a - b);
  const out: [number, number, number, number][] = [];
  for (let i = 0; i < mocX.length - 1; i++) {
    const [a, b] = [mocX[i], mocX[i + 1]];
    if (b - a < 1e-6) continue;
    const giua = (a + b) / 2;
    const lo = os.filter(o => o.x0 < giua && o.x1 > giua).map(o => [Math.max(0, o.y0), Math.min(cao, o.y1)]).filter(([y0, y1]) => y1 > y0).sort((p, q) => p[0] - q[0]);
    let y = 0;
    for (const [y0, y1] of lo) { if (y0 > y) out.push([a, b, y, y0]); y = Math.max(y, y1); }
    if (y < cao) out.push([a, b, y, cao]);
  }
  return out;
}

export interface Canh { huy(): void; chup(): string; daTai: Promise<unknown> }

export function dungCanh(el: HTMLElement, p: Phong, tim: (ma?: string) => MatHang | undefined): Canh {
  const d = dinh(p.hinh), ts = dsTuong(p.hinh);
  const H = M(p.caoTran);
  const xs = d.map(v => v[0]), ys = d.map(v => v[1]);
  const cx = M((Math.min(...xs) + Math.max(...xs)) / 2), cz = M((Math.min(...ys) + Math.max(...ys)) / 2);
  const coMax = M(Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)));
  const cho = new Set<Promise<unknown>>();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#eef1f4');
  scene.fog = new THREE.Fog('#eef1f4', coMax * 3, coMax * 9);
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);
  const cam = new THREE.PerspectiveCamera(50, 1, 0.05, 200);

  scene.add(new THREE.HemisphereLight('#ffffff', '#b9b2a6', 1.6));
  const den = new THREE.DirectionalLight('#ffffff', 1.4);
  den.position.set(cx - coMax, H * 3, cz - coMax * 0.6);
  scene.add(den);

  // Nền ngoài phòng cho dễ định hướng
  const nen = new THREE.Mesh(new THREE.CircleGeometry(coMax * 12, 64), new THREE.MeshStandardMaterial({ color: '#e3e6ea' }));
  nen.rotation.x = -Math.PI / 2; nen.position.set(cx, -0.002, cz);
  scene.add(nen);

  // Sàn: shape (x, -y) xoay -90° quanh X → (x, 0, y)
  const hs = tim(p.san?.ma);
  const qs = hs ? quyCach(hs) : null;
  const hinhSan = new THREE.Shape(d.map(([x, y]) => new THREE.Vector2(M(x), -M(y))));
  const san = new THREE.Mesh(new THREE.ShapeGeometry(hinhSan),
    vatLieu(hs, qs && qs.tamRong > 0 ? [M(qs.tamRong), M(qs.tamCao)] : null, '#cfc3ae', cho));
  san.rotation.x = -Math.PI / 2;
  scene.add(san);

  const huong = Math.sign(d.reduce((s, [x, y], i) => { const [x2, y2] = d[(i + 1) % d.length]; return s + (x * y2 - x2 * y); }, 0));
  const loi = (i: number) => {   // đỉnh lồi thì kéo dài tường ra để kín góc ngoài
    const a = d[(i - 1 + d.length) % d.length], b = d[i], c = d[(i + 1) % d.length];
    return Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) === huong;
  };

  const hop = tim(p.opTuong?.ma);
  const qo = hop ? quyCach(hop) : null;
  const matOp = p.opTuong ? vatLieu(hop, qo && qo.tamRong > 0 ? [M(qo.tamRong), M(qo.tamCao)] : null, '#a7a29a', cho) : null;
  const hph = tim(p.phao?.ma);
  const matPhao = new THREE.MeshStandardMaterial({ color: mauTheoTen(hph, '#cbbfae'), roughness: 0.6 });
  const matOpCon: THREE.MeshStandardMaterial[] = [];
  const matKinh = new THREE.MeshStandardMaterial({ color: '#9cc3d9', transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide });

  const nhomTuong: { g: THREE.Group; n: THREE.Vector3; giua: THREE.Vector3; mats: THREE.Material[]; phao: THREE.Object3D[] }[] = [];
  for (const t of ts) {
    const [ax, ay] = t.a, [bx, by] = t.b;
    const L = M(t.dai);
    const u = new THREE.Vector3(M(bx - ax) / L, 0, M(by - ay) / L);
    let n = new THREE.Vector3(-u.z, 0, u.x);
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    if (!trongDaGiac(mx + n.x * 20, my + n.z * 20, d)) n = n.negate();   // n: pháp tuyến hướng vào phòng
    // Hệ trục tường: X dọc tường, Y lên, Z = X × Y; zTrong = dấu của Z phía trong phòng
    const z = new THREE.Vector3().crossVectors(u, new THREE.Vector3(0, 1, 0));
    const zTrong = z.dot(n) > 0 ? 1 : -1;
    const g = new THREE.Group();
    g.matrixAutoUpdate = false;
    g.matrix.makeBasis(u, new THREE.Vector3(0, 1, 0), z).setPosition(M(ax), 0, M(ay));
    const os: Lo[] = p.o.filter(o => o.tuong === t.i).map(o => ({ x0: M(o.cachGoc), x1: M(o.cachGoc + o.rong), y0: M(o.cachSan), y1: M(o.cachSan + o.cao), kinh: o.loai === 'cuaSo' }));
    const mats: THREE.Material[] = [], phao: THREE.Object3D[] = [];

    // Thân tường: các khối quanh lỗ cửa, nằm phía ngoài cạnh mặt bằng
    const matTuong = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.9 });
    mats.push(matTuong);
    const e0 = loi(t.i) ? DAY : 0, e1 = loi((t.i + 1) % d.length) ? DAY : 0;
    for (const [x0, x1, y0, y1] of catO(-e0, L + e1, H, os)) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, DAY), matTuong);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, -zTrong * DAY / 2);
      g.add(m);
    }
    for (const o of os.filter(o => o.kinh)) {
      const mk = matKinh.clone(); mk.userData.op = 0.35; mats.push(mk);
      const k = new THREE.Mesh(new THREE.PlaneGeometry(o.x1 - o.x0, o.y1 - o.y0), mk);
      k.position.set((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, -zTrong * DAY / 2);
      g.add(k);
    }

    // Tấm ốp: các mảng phẳng sát mặt trong, UV theo mét nên vân liền mạch qua các mảng
    const coOp = !!(p.opTuong && matOp && p.opTuong.tuong.includes(t.i));
    if (coOp) {
      const hc = Math.min(H, M(p.opTuong!.cao));
      const om = matOp!.clone(); mats.push(om); matOpCon.push(om);
      for (const [x0, x1, y0, y1] of catO(0, L, hc, os)) {
        const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0);
        const uv = geo.attributes.uv as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, x0 + uv.getX(i) * (x1 - x0), y0 + uv.getY(i) * (y1 - y0));
        const m = new THREE.Mesh(geo, om);
        m.position.set((x0 + x1) / 2, (y0 + y1) / 2, zTrong * 0.008);
        g.add(m);
      }
    }

    // Phào: chạy dọc mặt trong, ngắt ở cửa đi và ô trống sát sàn
    if (p.phao) {
      const cat = os.filter(o => o.y0 < 0.001).map(o => [o.x0, o.x1]).sort((a, b) => a[0] - b[0]);
      let x = 0;
      const doan: [number, number][] = [];
      for (const [a, b] of cat) { if (a > x) doan.push([x, a]); x = Math.max(x, b); }
      if (x < L) doan.push([x, L]);
      for (const [a, b] of doan) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.08, 0.014), matPhao);
        m.position.set((a + b) / 2, 0.04, zTrong * ((coOp ? 0.008 : 0) + 0.007));
        g.add(m); phao.push(m);
      }
    }
    scene.add(g);
    nhomTuong.push({ g, n, giua: new THREE.Vector3(M(mx), H / 2, M(my)), mats, phao });
  }
  // Ảnh tấm ốp tải xong thì gán cho bản sao vật liệu từng tường
  cho.add(Promise.all([...cho]).then(() => {
    if (matOp?.map) for (const m of matOpCon) { m.map = matOp.map; m.color.set('#ffffff'); m.needsUpdate = true; }
  }));

  const ctl = new OrbitControls(cam, renderer.domElement);
  ctl.target.set(cx, Math.min(1, H / 2), cz);
  ctl.enableDamping = true;
  ctl.maxPolarAngle = Math.PI * 0.49;
  ctl.minDistance = 0.5; ctl.maxDistance = coMax * 6;
  const r0 = Math.max(coMax, H) * 1.5;
  cam.position.set(cx - r0 * 0.75, H + r0 * 0.7, cz + r0 * 0.85);

  // Tường nằm giữa camera và phòng thì làm mờ để nhìn vào trong
  const toTuong = () => {
    // Hướng nhìn nằm ngang; tường có pháp tuyến (hướng vào phòng) cùng chiều nhìn là tường chắn phía trước
    const v = new THREE.Vector3().subVectors(ctl.target, cam.position).setY(0);
    const xaNgang = v.length();
    v.normalize();
    for (const w of nhomTuong) {
      const che = xaNgang > 0.3 && w.n.dot(v) > 0.3;
      for (const m of w.mats as THREE.MeshStandardMaterial[]) {
        const goc = m.userData.op ?? 1;
        const tr = che || goc < 1;
        if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }   // đổi cờ trong suốt phải dựng lại shader
        m.opacity = che ? Math.min(goc, 0.12) : goc;
        m.depthWrite = !che;
      }
      w.phao.forEach(o => (o.visible = !che));
    }
  };

  const coGian = () => {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(coGian); ro.observe(el); coGian();
  let chay = true;
  const ve = () => { if (!chay) return; ctl.update(); toTuong(); renderer.render(scene, cam); requestAnimationFrame(ve); };
  ve();

  return {
    daTai: Promise.all([...cho]),
    chup: () => { renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png'); },
    huy: () => {
      chay = false; ro.disconnect(); ctl.dispose();
      scene.traverse(o => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const ms = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        ms.forEach(x => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); });
      });
      renderer.dispose(); renderer.domElement.remove();
    },
  };
}
