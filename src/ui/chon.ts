import { html } from 'htm/preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { MatHang, Muc } from '../core/kieu.ts';
import { anh } from '../data.ts';
import { fmt } from '../tinh.ts';

const boDau = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export function The({ h, ghiChu }: { h: MatHang; ghiChu?: string }) {
  const ton = h.stockBox;
  const dv = h.muc === 'pk' ? (h.unit || 'thanh').toLowerCase() : 'hộp';
  return html`<img src=${anh(h.image, 120)} alt="" loading="lazy" onError=${(e: Event) => ((e.target as HTMLImageElement).style.visibility = 'hidden')} />
    <div class="giua"><b>${h.code}</b>
      <span>${[h.line, h.color || h.design || h.colorGroup, h.pattern, h.size].filter(Boolean).join(' · ')}</span>
      ${ghiChu && html`<span>${ghiChu}</span>`}</div>
    ${ton != null && html`<div class=${'ton ' + (ton <= 0 ? 'het' : ton < 20 ? 'it' : '')}>${fmt(ton)} ${dv}</div>`}`;
}

export interface LocHang { muc: Muc; dong?: RegExp; tieuDe: string }

const TEN_MUC: Record<Muc, string> = { san: 'Sàn', tuong: 'Tấm ốp', pk: 'Phụ kiện' };

export function ChonHang({ ds, loc, onChon, onDong, doiMuc }: { ds: MatHang[]; loc: LocHang; onChon: (h: MatHang) => void; onDong: () => void; doiMuc?: boolean }) {
  const [q, setQ] = useState('');
  const [muc, setMuc] = useState<Muc>(loc.muc);
  const [conHang, setConHang] = useState(true);
  const o = useRef<HTMLInputElement>(null);
  useEffect(() => {
    o.current?.focus();
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onDong();
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  const ket = useMemo(() => {
    const t = boDau(q.trim());
    return ds.filter(h => h.muc === muc && (!loc.dong || loc.dong.test(h.line || ''))
      && (!conHang || (h.stockBox ?? 0) > 0)
      && (!t || boDau([h.code, h.line, h.color, h.design, h.colorGroup, h.pattern, h.brand, h.size].join(' ')).includes(t)))
      .sort((a, b) => (b.stockBox ?? 0) - (a.stockBox ?? 0));
  }, [q, conHang, ds, loc, muc]);
  return html`<div class="phu-man" onClick=${(e: Event) => e.target === e.currentTarget && onDong()}>
    <div role="dialog" aria-label=${loc.tieuDe}>
      <header><b>${loc.tieuDe}</b><button class="nhe" onClick=${onDong}>Đóng</button></header>
      <div class="cuon">
        ${doiMuc && html`<div class="chip-hang" style="margin-bottom:8px">${(Object.keys(TEN_MUC) as Muc[]).map(m => html`<button class=${'chip' + (m === muc ? ' on' : '')} onClick=${() => setMuc(m)}>${TEN_MUC[m]}</button>`)}</div>`}
        <input placeholder="Tìm mã, màu, dòng…" value=${q} onInput=${(e: any) => setQ(e.target.value)} ref=${o} />
        <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" style="width:auto" checked=${conHang} onChange=${(e: any) => setConHang(e.target.checked)} /> Chỉ mã còn hàng</label>
        <div class="mo nho" style="margin-bottom:6px">${ket.length} mã</div>
        <div class="hang-ds">
          ${ket.slice(0, 120).map(h => html`<button class="dong" key=${h.code} onClick=${() => onChon(h)}><${The} h=${h} /></button>`)}
        </div>
        ${ket.length > 120 && html`<div class="mo nho" style="margin-top:8px">Còn ${ket.length - 120} mã, gõ thêm để lọc.</div>`}
      </div>
    </div></div>`;
}
