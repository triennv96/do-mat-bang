import { html } from 'htm/preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Phong } from './mohinh.ts';
import type { Canh } from './ba-chieu.ts';

export function Xem3D({ p, ds: dsVao, ten, dong, caTang = false }: { p: Phong; ds?: Phong[]; ten: string; dong: () => void; caTang?: boolean }) {
  // Chỉ dựng phòng đã khép (phòng trống/chưa khép không có sàn, làm hỏng khung nhìn)
  const ds = (dsVao || []).filter(x => x.khep && x.tuong.length >= 3);
  const dungDuoc = p.tuong.length >= 2;
  // Sắp xếp: dựng cả tầng theo vị trí các phòng đã sắp; tắt thì chỉ dựng phòng đang mở.
  // Phòng đang mở chưa vẽ được gì thì dựng cả tầng luôn.
  const [sx, setSx] = useState((caTang && ds.length > 1) || (!dungDuoc && ds.length > 0));
  const el = useRef<HTMLDivElement>(null);
  const canh = useRef<Canh | null>(null);
  useEffect(() => {
    let huy = false;
    import('./ba-chieu.ts').then(m => { if (!huy && el.current && (dungDuoc || (sx && ds.length))) canh.current = m.dungCanh(el.current, sx && ds.length ? ds : p); });
    return () => { huy = true; canh.current?.huy(); canh.current = null; };
  }, [p, JSON.stringify(ds), sx]);   // ds là mảng mới mỗi lần vẽ lại: so theo nội dung để khỏi dựng lại cảnh
  const c = () => canh.current;
  const luu = () => { const u = c()?.chup(); if (!u) return; const a = document.createElement('a'); a.href = u; a.download = `${ten} - ${sx ? 'ca tang' : p.ten} 3D.png`; a.click(); };
  return html`<div class="man3d">
    <header class="thanh-tren"><div class="tieu-de"><b>3D · ${ten}</b><small>Kéo trái = xoay · chuột phải/2 ngón kéo = dời · lăn/chụm = phóng</small></div>
      <div class="nhom-tren">${ds.length > 1 && html`<button class=${'nut-chu nut-sx3d' + (sx ? ' bat' : '')} title="Dựng cả tầng theo sắp xếp" onClick=${() => setSx(!sx)}>🧩 Sắp xếp</button>`}<button class="nut-chu an-dt" onClick=${luu}>Lưu ảnh</button><button class="nut-ic" onClick=${dong}>✕</button></div></header>
    <div class="khung3d" ref=${el}></div>
    ${sx && ds.length ? html`<div class="goi-y">🧩 Cả tầng · ${ds.length} phòng theo sắp xếp${!dungDuoc ? ` · ${p.ten} chưa vẽ` : ''}</div>` : !dungDuoc ? html`<div class="goi-y">${ds.length ? `${p.ten} chưa vẽ — bấm 🧩 Sắp xếp để xem cả tầng` : 'Chưa có phòng nào khép để dựng 3D — vẽ và khép phòng trước'}</div>` : !p.khep && html`<div class="goi-y">Phòng chưa khép — sàn chưa hiện</div>`}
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
