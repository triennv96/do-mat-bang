import { html } from 'htm/preact';
import { useEffect, useRef } from 'preact/hooks';
import type { Phong } from './mohinh.ts';
import type { Canh } from './ba-chieu.ts';

export function Xem3D({ p, ten, dong }: { p: Phong; ten: string; dong: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const canh = useRef<Canh | null>(null);
  useEffect(() => {
    let huy = false;
    import('./ba-chieu.ts').then(m => { if (!huy && el.current) canh.current = m.dungCanh(el.current, p); });
    return () => { huy = true; canh.current?.huy(); };
  }, [p]);
  const c = () => canh.current;
  const luu = () => { const u = c()?.chup(); if (!u) return; const a = document.createElement('a'); a.href = u; a.download = `${ten} - ${p.ten} 3D.png`; a.click(); };
  return html`<div class="man3d">
    <header class="thanh-tren"><div class="tieu-de"><b>3D · ${ten}</b><small>Kéo trái = xoay · chuột phải/2 ngón kéo = dời · lăn/chụm = phóng</small></div>
      <div class="nhom-tren"><button class="nut-chu" onClick=${luu}>Lưu ảnh</button><button class="nut-ic" onClick=${dong}>✕</button></div></header>
    <div class="khung3d" ref=${el}></div>
    ${!p.khep && html`<div class="goi-y">Phòng chưa khép — sàn chưa hiện</div>`}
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
