import { html } from 'htm/preact';
import { useState } from 'preact/hooks';
import type { CongTrinh, MatHang } from '../core/kieu.ts';
import { docSo, docTien } from '../core/so.ts';
import { khoaVT } from '../core/vattu.ts';
import { maMoi, type DanhMuc } from '../data.ts';
import { fmt, tenLoai, type DongBanVT, type KetQua } from '../tinh.ts';
import { ChonHang } from './chon.ts';

type Sua = (f: (c: CongTrinh) => void) => void;

/** Ô số lượng: chỉ ghi khi rời ô / Enter để gõ dở không nhảy số. */
function OSo({ v, onV, rong = 72 }: { v: number; onV: (n: number) => void; rong?: number }) {
  return html`<input class="gia" style=${`width:${rong}px`} inputmode="decimal" value=${Number.isFinite(v) ? fmt(v, 2) : ''}
    onChange=${(e: any) => { const n = docSo(e.target.value); if (n >= 0) onV(n); else e.target.value = fmt(v, 2); }}
    onKeyDown=${(e: KeyboardEvent) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />`;
}

function DongTuNhap({ onThem, onHuy }: { onThem: (t: { ten: string; dvt: string; soLuong: number; donGia?: number }) => void; onHuy: () => void }) {
  const [ten, setTen] = useState(''); const [dvt, setDvt] = useState('cái');
  const [sl, setSl] = useState('1'); const [gia, setGia] = useState('');
  const n = docSo(sl);
  const ok = ten.trim() && dvt.trim() && n > 0;
  return html`<div class="the" style="margin-top:10px;background:var(--bg)">
    <div class="hai">
      <div><label>Tên vật tư</label><input value=${ten} onInput=${(e: any) => setTen(e.target.value)} placeholder="Keo, nẹp, công vận chuyển…" /></div>
      <div><label>Đơn vị</label><input value=${dvt} onInput=${(e: any) => setDvt(e.target.value)} /></div>
      <div><label>Số lượng</label><input inputmode="decimal" value=${sl} onInput=${(e: any) => setSl(e.target.value)} /></div>
      <div><label>Đơn giá (đ / ${dvt || 'đv'})</label><input inputmode="numeric" value=${gia} onInput=${(e: any) => setGia(e.target.value)} placeholder="có thể để trống" /></div>
    </div>
    <div class="chip-hang" style="margin-top:10px">
      <button disabled=${!ok} onClick=${() => onThem({ ten: ten.trim(), dvt: dvt.trim(), soLuong: n, donGia: docTien(gia) || undefined })}>Thêm dòng</button>
      <button class="nhe" onClick=${onHuy}>Huỷ</button>
    </div>
  </div>`;
}

export function ManVatTu({ ct, sua, kq, gia, datGia, dm, taiLai, dangTai }: { ct: CongTrinh; sua: Sua; kq: KetQua; gia: Record<string, number>;
  datGia: (ma: string, g: number) => void; dm: DanhMuc | null; taiLai: () => void; dangTai: boolean }) {
  const [chon, setChon] = useState(false);
  const [tuNhap, setTuNhap] = useState(false);
  const hang = dm?.hang || [];

  const datSL = (d: DongBanVT, n: number) => sua(c => {
    if (d.idThem) { const t = c.vtThem!.find(x => x.id === d.idThem); if (t) t.soLuong = n; return; }
    const k = khoaVT(d), goc = d.soLuongTinh ?? d.soLuong;
    c.vtSua = { ...c.vtSua };
    if (n === goc) delete c.vtSua[k]; else c.vtSua[k] = n;
  });
  const veSoTinh = (d: DongBanVT) => sua(c => { if (c.vtSua) { c.vtSua = { ...c.vtSua }; delete c.vtSua[khoaVT(d)]; } });
  const datDonGia = (d: DongBanVT, g: number) => {
    if (d.idThem && !d.hang) sua(c => { const t = c.vtThem!.find(x => x.id === d.idThem); if (t) t.donGia = g > 0 ? g : undefined; });
    else datGia(d.ma, g);
  };
  const xoaThem = (id: string) => sua(c => { c.vtThem = (c.vtThem || []).filter(t => t.id !== id); });
  const themTuDanhMuc = (h: MatHang) => {
    sua(c => {
      c.vtThem = [...(c.vtThem || [])];
      const co = c.vtThem.find(t => t.ma === h.code);
      if (co) co.soLuong += 1;
      else c.vtThem.push({ id: maMoi(), ma: h.code, ten: h.code, dvt: h.muc === 'pk' ? (h.unit || 'cái').toLowerCase() : 'hộp', soLuong: 1 });
    });
    setChon(false);
  };
  const soSua = Object.keys(ct.vtSua || {}).length;

  return html`<div class="the">
    <div class="muc-hd"><h2>Vật tư cả công trình</h2>
      <button class="nhe" onClick=${taiLai} disabled=${dangTai}>${dangTai ? 'Đang tải…' : 'Tải lại tồn kho'}</button></div>
    ${dm && html`<div class="mo nho">Tồn kho Find Tiles cập nhật ${dm.capNhat.san || '?'} · tải lúc ${new Date(dm.layLuc).toLocaleString('vi-VN')}</div>`}
    ${!kq.vatTu.length ? html`<div class="mo" style="margin-top:10px">Chưa có vật tư. Chọn sàn, phào, tấm ốp ở tab Phòng, hoặc thêm vật tư bên dưới.</div>` : html`
    <table class="bang" style="margin-top:8px"><thead><tr><th>Mã</th><th class="s">Cần</th><th class="s">Xuất</th><th class="s">Tồn</th><th class="s">Đơn giá bán</th><th class="s">Thành tiền</th></tr></thead><tbody>
      ${kq.vatTu.map(d => html`<tr key=${d.idThem || khoaVT(d)}>
        <td><b>${d.idThem && !d.hang ? d.ten : d.ma}</b>
          <div class="mo nho">${d.idThem ? (d.hang ? 'Thêm từ danh mục' : 'Tự nhập') : tenLoai[d.loai] + ' · ' + d.phong.join(', ')}</div>
          ${d.loi && html`<div class="ghi loi">${d.loi}</div>`}
          ${d.idThem && html`<button class="nhe nho" style="padding:2px 0;color:var(--bad)" onClick=${() => xoaThem(d.idThem!)}>Xoá dòng</button>`}</td>
        <td class="s" data-n="Cần (thực tế)">${d.idThem ? '–' : html`${fmt(d.canThuc, 2)} ${d.dvtCan === 'm' ? 'm' : 'm²'}${d.loai !== 'opTuong' && html`<div class="mo nho">gồm hao hụt ${fmt(d.canGomHH, 2)}</div>`}`}</td>
        <td class="s" data-n="Xuất">${d.loi && !d.idThem ? '–' : html`<span class="sl-o"><${OSo} v=${d.soLuong} onV=${(n: number) => datSL(d, n)} /> ${d.dvt}</span>
          ${d.soTam != null && html`<div class="mo nho">${fmt(d.soTam)} tấm${d.m2Cap ? ' · ' + fmt(d.m2Cap, 2) + ' m²' : ''}</div>`}
          ${d.soLuongTinh != null && html`<div class="nho" style="color:var(--warn)">đã sửa, tính ra ${fmt(d.soLuongTinh)} · <button class="nhe nho" style="padding:0" onClick=${() => veSoTinh(d)}>về số tính</button></div>`}`}</td>
        <td class="s" data-n="Tồn kho">${d.ton == null ? '–' : html`<span class=${'ton ' + (d.thieu ? 'het' : '')}>${fmt(d.ton)}${d.thieu ? ` · thiếu ${fmt(d.thieu)}` : ''}</span>`}</td>
        <td class="s" data-n=${'Đơn giá / ' + d.dvtGia}><input class="gia" inputmode="numeric" placeholder="chưa có" value=${d.donGia ? fmt(d.donGia) : ''}
          onChange=${(e: any) => datDonGia(d, docTien(e.target.value))} /><div class="mo nho">đ / ${d.dvtGia}</div></td>
        <td class="s" data-n="Thành tiền">${d.thanhTien != null ? fmt(d.thanhTien) : d.loi ? '–' : html`<span class="ton it">chưa có giá</span>`}</td>
      </tr>`)}
    </tbody></table>`}
    <div class="chip-hang" style="margin-top:12px">
      <button class="phu" onClick=${() => setChon(true)} disabled=${!hang.length}>+ Thêm từ danh mục</button>
      <button class="phu" onClick=${() => setTuNhap(true)}>+ Tự nhập dòng</button>
      ${soSua > 0 && html`<button class="nhe" onClick=${() => confirm('Đưa mọi số lượng đã sửa về số app tính?') && sua(c => { delete c.vtSua; })}>Về số tính cả bảng (${soSua})</button>`}
    </div>
    ${tuNhap && html`<${DongTuNhap} onHuy=${() => setTuNhap(false)} onThem=${(t: any) => { sua(c => { c.vtThem = [...(c.vtThem || []), { id: maMoi(), ...t }]; }); setTuNhap(false); }} />`}
    <div class="mo nho" style="margin-top:8px">Sửa ô Xuất nếu muốn lấy nhiều hoặc ít hơn số tính, tiền và công ốp tấm tính lại theo số mới. Sàn và tấm tính tiền trên m² của số hộp xuất, phào và phụ kiện theo đơn vị. Đơn giá nhớ theo mã trên máy này. Dòng chưa có giá không cộng vào tổng.</div>
    ${chon && html`<${ChonHang} ds=${hang} loc=${{ muc: 'pk', tieuDe: 'Thêm vật tư' }} doiMuc onChon=${themTuDanhMuc} onDong=${() => setChon(false)} />`}
  </div>`;
}
