import { html } from 'htm/preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Phong } from './mohinh.ts';
import type { Canh } from './ba-chieu.ts';

export function Xem3D({ p, ds, ten, dong, caTang = false }: { p: Phong; ds?: Phong[]; ten: string; dong: () => void; caTang?: boolean }) {
  // Sắp xếp: dựng cả tầng theo vị trí các phòng đã sắp; tắt thì chỉ dựng phòng đang mở
  const [sx, setSx] = useState(caTang && (ds?.length || 0) > 1);
  const el = useRef<HTMLDivElement>(null);
  const canh = useRef<Canh | null>(null);
  useEffect(() => {
    let huy = false;
    import('./ba-chieu.ts').then(m => { if (!huy && el.current) canh.current = m.dungCanh(el.current, sx && ds?.length ? ds : p); });
    return () => { huy = true; canh.current?.huy(); };
  }, [p, ds, sx]);
  const c = () => canh.current;
  const luu = () => { const u = c()?.chup(); if (!u) return; const a = document.createElement('a'); a.href = u; a.download = `${ten} - ${sx ? 'ca tang' : p.ten} 3D.png`; a.click(); };
  return html`<div class="man3d">
    <header class="thanh-tren"><div class="tieu-de"><b>3D · ${ten}</b><small>Kéo trái = xoay · chuột phải/2 ngón kéo = dời · lăn/chụm = phóng</small></div>
      <div class="nhom-tren">${(ds?.length || 0) > 1 && html`<button class=${'nut-chu nut-sx3d' + (sx ? ' bat' : '')} title="Dựng cả tầng theo sắp xếp" onClick=${() => setSx(!sx)}>🧩 Sắp xếp</button>`}<button class="nut-chu an-dt" onClick=${luu}>Lưu ảnh</button><button class="nut-ic" onClick=${dong}>✕</button></div></header>
    <div class="khung3d" ref=${el}></div>
    ${sx ? html`<div class="goi-y">🧩 Cả tầng · ${ds!.length} phòng theo sắp xếp</div>` : !p.khep && html`<div class="goi-y">Phòng chưa khép — sàn chưa hiện</div>`}
    <div class="nut-doc">
      <button onClick=${dong}>2D</button>
      <button title="Xoay trái" onClick=${() => c()?.xoay(Math.PI / 8)}>⟲</button>
      <button title="Xoay phải" onClick=${() => c()?.xoay(-Math.PI / 8)}>⟳</button>
      <button title="Phóng to" onClick=${() => c()?.phong(0.8)}>＋</button>
      <button title="Thu nhỏ" onClick=${() => c()?.phong(1.25)}>−</button>
      <button onClick=${() => c()?.tren()}>Trên</button>
      <button title="Về mặc định" onClick=${() => c()?.macDinh()}>⌂</button>
    </div>
  </div>`;
}
