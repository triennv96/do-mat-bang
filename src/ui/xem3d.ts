import { html } from 'htm/preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { MatHang, Phong } from '../core/kieu.ts';
import type { Canh } from '../ba-chieu/canh.ts';

export function Xem3D({ p, tim, onDong }: { p: Phong; tim: (ma?: string) => MatHang | undefined; onDong: () => void }) {
  const khung = useRef<HTMLDivElement>(null);
  const canh = useRef<Canh | null>(null);
  const [tt, setTt] = useState<'tai' | 'xong' | 'loi'>('tai');

  useEffect(() => {
    let huy = false;
    import('../ba-chieu/canh.ts').then(m => {
      if (huy || !khung.current) return;
      canh.current = m.dungCanh(khung.current, p, tim);
      canh.current.daTai.finally(() => !huy && setTt('xong'));
    }).catch(() => setTt('loi'));
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onDong();
    addEventListener('keydown', k);
    return () => { huy = true; removeEventListener('keydown', k); canh.current?.huy(); };
  }, []);

  const luuAnh = () => {
    if (!canh.current) return;
    const a = document.createElement('a');
    a.href = canh.current.chup();
    a.download = (p.ten || 'phong').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/[^\w]+/g, '-') + '-3d.png';
    a.click();
  };

  return html`<div class="man3d" role="dialog" aria-label=${'Xem 3D ' + p.ten}>
    <header><b>${p.ten} · 3D</b>
      <button class="nhe" onClick=${luuAnh} disabled=${tt !== 'xong'}>Lưu ảnh</button>
      <button onClick=${onDong}>Đóng</button></header>
    <div class="khung3d" ref=${khung}>
      ${tt === 'tai' && html`<div class="ghi tin noi">Đang dựng phòng và tải vân vật liệu…</div>`}
      ${tt === 'loi' && html`<div class="ghi loi noi">Không mở được 3D trên máy này.</div>`}
    </div>
    <div class="mo nho chan">Kéo để xoay, chụm hai ngón hoặc lăn chuột để phóng to, hai ngón kéo để dời. Tường phía trước tự mờ đi. Vân sàn và tấm lấy từ ảnh mẫu Find Tiles, chỉ để hình dung.</div>
  </div>`;
}
