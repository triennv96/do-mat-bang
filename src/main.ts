import './style.css';
import { html } from 'htm/preact';
import { render } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { CongTrinh, Phong } from './core/kieu.ts';
import { danhMucDaLuu, docGiaVatTu, dsCongTrinh, luuCongTrinh, luuGiaVatTu, maMoi, taiDanhMuc, taiXa, type DanhMuc, type Tinh } from './data.ts';
import { docTien } from './core/so.ts';
import { fmt, tenLoai, tinhCongTrinh, type KetQua } from './tinh.ts';
import { SuaPhong } from './ui/phong.ts';
import { ChonViTri } from './ui/vitri.ts';
import { ManBaoGia } from './ui/baogia.ts';

const phongMoi = (n: number): Phong => ({ id: maMoi(), ten: 'Phòng ' + n, hinh: { kieu: 'chuNhat', dai: 4000, rong: 3000 }, caoTran: 2700, o: [] });
const congTrinhMoi = (): CongTrinh => {
  const t = new Date().toISOString();
  return { id: maMoi(), khach: '', ten: '', ghiChu: '', phong: [phongMoi(1)], ngayTao: t, suaLuc: t };
};

type Tab = 'ct' | 'phong' | 'vt' | 'bg';

function ManCongTrinh({ ct, ds, xa, kq, sua, mo, moi, xoa }: { ct: CongTrinh; ds: CongTrinh[]; xa: Tinh[] | null; kq: KetQua; sua: (f: (c: CongTrinh) => void) => void; mo: (id: string) => void; moi: () => void; xoa: (id: string) => void }) {
  return html`<div class="luoi2">
    <div class="the">
      <h2>Công trình</h2>
      <div class="hai">
        <div><label>Khách hàng</label><input value=${ct.khach} onInput=${(e: any) => sua(c => { c.khach = e.target.value; })} placeholder="Tên khách / đơn vị" /></div>
        <div><label>Công trình</label><input value=${ct.ten} onInput=${(e: any) => sua(c => { c.ten = e.target.value; })} placeholder="Nhà anh A, tầng 2" /></div>
      </div>
      <h3>Vị trí</h3>
      <${ChonViTri} xa=${xa} v=${ct.viTri} km=${kq.km} vung=${kq.vung} onV=${(v: any) => sua(c => { c.viTri = v; })} />
    </div>
    <div class="the">
      <div class="muc-hd"><h2>Đã lưu trên máy</h2><button class="phu" onClick=${moi}>+ Công trình mới</button></div>
      <div class="hang-ds">
        ${ds.map(c => html`<div class="dong" key=${c.id} style=${c.id === ct.id ? 'border-color:var(--brand)' : ''}>
          <div class="giua" style="cursor:pointer" onClick=${() => mo(c.id)}><b>${c.khach || c.ten || 'Chưa đặt tên'}</b>
            <span>${[c.ten, c.viTri?.tinh, c.phong.length + ' phòng', 'sửa ' + new Date(c.suaLuc).toLocaleDateString('vi-VN')].filter(Boolean).join(' · ')}</span></div>
          ${ds.length > 1 && html`<button class="nhe" onClick=${() => confirm(`Xoá "${c.khach || c.ten || 'Chưa đặt tên'}"? Không khôi phục được.`) && xoa(c.id)}>Xoá</button>`}
        </div>`)}
      </div>
      <div class="mo nho" style="margin-top:8px">Công trình chỉ lưu trong trình duyệt này, chưa đồng bộ sang máy khác.</div>
    </div>
  </div>`;
}

function ManVatTu({ kq, gia, datGia, dm, taiLai, dangTai }: { kq: KetQua; gia: Record<string, number>; datGia: (ma: string, g: number) => void; dm: DanhMuc | null; taiLai: () => void; dangTai: boolean }) {
  return html`<div class="the">
    <div class="muc-hd"><h2>Vật tư cả công trình</h2>
      <button class="nhe" onClick=${taiLai} disabled=${dangTai}>${dangTai ? 'Đang tải…' : 'Tải lại tồn kho'}</button></div>
    ${dm && html`<div class="mo nho">Tồn kho Find Tiles cập nhật ${dm.capNhat.san || '?'} · tải lúc ${new Date(dm.layLuc).toLocaleString('vi-VN')}</div>`}
    ${!kq.vatTu.length ? html`<div class="mo" style="margin-top:10px">Chưa chọn vật tư. Vào tab Phòng để chọn sàn, phào, tấm ốp.</div>` : html`
    <table class="bang" style="margin-top:8px"><thead><tr><th>Mã</th><th class="s">Cần</th><th class="s">Xuất</th><th class="s">Tồn</th><th class="s">Đơn giá bán</th><th class="s">Thành tiền</th></tr></thead><tbody>
      ${kq.vatTu.map(d => html`<tr key=${d.loai + d.ma}>
        <td><b>${d.ma}</b><div class="mo nho">${tenLoai[d.loai]} · ${d.phong.join(', ')}</div>${d.loi && html`<div class="ghi loi">${d.loi}</div>`}</td>
        <td class="s" data-n="Cần (thực tế)">${fmt(d.canThuc, 2)} ${d.dvtCan === 'm' ? 'm' : 'm²'}${d.loai !== 'opTuong' && html`<div class="mo nho">gồm hao hụt ${fmt(d.canGomHH, 2)}</div>`}</td>
        <td class="s" data-n="Xuất"><b>${fmt(d.soLuong)} ${d.dvt}</b>${d.soTam != null && html`<div class="mo nho">${fmt(d.soTam)} tấm${d.m2Cap ? ' · ' + fmt(d.m2Cap, 2) + ' m²' : ''}</div>`}</td>
        <td class="s" data-n="Tồn kho">${d.ton == null ? '–' : html`<span class=${'ton ' + (d.thieu ? 'het' : '')}>${fmt(d.ton)}${d.thieu ? ` · thiếu ${fmt(d.thieu)}` : ''}</span>`}</td>
        <td class="s" data-n=${'Đơn giá / ' + d.dvtGia}><input class="gia" inputmode="numeric" placeholder="chưa có" value=${gia[d.ma] ? fmt(gia[d.ma]) : ''}
          onChange=${(e: any) => datGia(d.ma, docTien(e.target.value))} /><div class="mo nho">đ / ${d.dvtGia}</div></td>
        <td class="s" data-n="Thành tiền">${d.thanhTien != null ? fmt(d.thanhTien) : html`<span class="ton it">chưa có giá</span>`}</td>
      </tr>`)}
    </tbody></table>
    <div class="mo nho" style="margin-top:6px">Sàn tính tiền trên m² của số hộp xuất, tấm ốp trên m² của số tấm, phào theo thanh. Đơn giá nhớ theo mã trên máy này. Dòng chưa có giá không cộng vào tổng.</div>`}
  </div>`;
}

function App() {
  const [ds, setDs] = useState<CongTrinh[]>(() => { const d = dsCongTrinh(); return d.length ? d : [congTrinhMoi()]; });
  const [idCt, setIdCt] = useState(() => ds.slice().sort((a, b) => b.suaLuc.localeCompare(a.suaLuc))[0].id);
  const [tab, setTab] = useState<Tab>('phong');
  const [idPhong, setIdPhong] = useState<string | null>(null);
  const [dm, setDm] = useState<DanhMuc | null>(danhMucDaLuu);
  const [loiDm, setLoiDm] = useState('');
  const [dangTai, setDangTai] = useState(false);
  const [xa, setXa] = useState<Tinh[] | null>(null);
  const [gia, setGia] = useState(docGiaVatTu);

  const taiLai = () => {
    setDangTai(true);
    taiDanhMuc().then(d => { setDm(d); setLoiDm(''); })
      .catch(e => setLoiDm((dm ? 'Đang dùng danh mục đã lưu. ' : '') + 'Không tải được Find Tiles: ' + e.message))
      .finally(() => setDangTai(false));
  };
  useEffect(() => { taiLai(); taiXa().then(setXa).catch(() => setXa([])); }, []);
  useEffect(() => { luuCongTrinh(ds); }, [ds]);

  const ct = ds.find(c => c.id === idCt) || ds[0];
  const sua = (f: (c: CongTrinh) => void) => setDs(all => all.map(c => {
    if (c.id !== ct.id) return c;
    const n = structuredClone(c); f(n); n.suaLuc = new Date().toISOString(); return n;
  }));
  const hang = dm?.hang || [];
  const tim = useMemo(() => { const m = new Map(hang.map(h => [h.code, h])); return (ma: string) => m.get(ma); }, [dm]);
  const kq = useMemo(() => tinhCongTrinh(ct, tim, gia), [ct, tim, gia]);
  const phong = ct.phong.find(p => p.id === idPhong) || ct.phong[0];

  const datGia = (ma: string, g: number) => setGia(old => {
    const n = { ...old };
    if (g > 0) n[ma] = g; else delete n[ma];
    luuGiaVatTu(n); return n;
  });
  const moi = () => { const c = congTrinhMoi(); setDs(a => [...a, c]); setIdCt(c.id); setIdPhong(null); setTab('ct'); };

  const tabs: [Tab, string, number][] = [['ct', 'Công trình', kq.vung ? 0 : 1], ['phong', 'Phòng', 0], ['vt', 'Vật tư', kq.thieuGia.length], ['bg', 'Báo giá', 0]];
  return html`
    <div class="dau">
      <div class="dau-1"><b>Đo & Báo giá</b><span class="ten">${ct.khach || ct.ten || 'Công trình chưa đặt tên'}</span>
        <b style="font-size:14px">${fmt(kq.tongVT + kq.tongTC)} đ</b></div>
      <nav class="tab">${tabs.map(([k, t, n]) => html`<button class=${tab === k ? 'on' : ''} onClick=${() => setTab(k)}>${t}${n > 0 && html`<i>${n}</i>`}</button>`)}</nav>
    </div>
    <main>
      ${loiDm && html`<div class="ghi canh">${loiDm}</div>`}
      ${!dm && !loiDm && html`<div class="ghi tin">Đang tải danh mục và tồn kho từ Find Tiles…</div>`}
      ${tab === 'ct' && html`<${ManCongTrinh} ct=${ct} ds=${ds} xa=${xa} kq=${kq} sua=${sua} moi=${moi}
        mo=${(id: string) => { setIdCt(id); setIdPhong(null); setTab('phong'); }}
        xoa=${(id: string) => { const con = ds.filter(c => c.id !== id); setDs(con); if (id === ct.id) setIdCt(con[0].id); }} />`}
      ${tab === 'phong' && html`
        <div class="chip-hang">
          ${ct.phong.map(p => html`<button class=${'chip' + (p.id === phong?.id ? ' on' : '')} onClick=${() => setIdPhong(p.id)}>${p.ten || 'Phòng'}</button>`)}
          <button class="chip" onClick=${() => { const p = phongMoi(ct.phong.length + 1); sua(c => { c.phong.push(p); }); setIdPhong(p.id); }}>+ Phòng</button>
        </div>
        ${phong ? html`<${SuaPhong} key=${phong.id} p=${phong} ds=${hang}
          sua=${(f: (p: Phong) => void) => sua(c => f(c.phong.find(x => x.id === phong.id)!))}
          xoa=${() => { if (confirm(`Xoá ${phong.ten}?`)) { sua(c => { c.phong = c.phong.filter(x => x.id !== phong.id); }); setIdPhong(null); } }} />`
        : html`<div class="the mo">Chưa có phòng. Bấm + Phòng.</div>`}`}
      ${tab === 'vt' && html`<${ManVatTu} kq=${kq} gia=${gia} datGia=${datGia} dm=${dm} taiLai=${taiLai} dangTai=${dangTai} />`}
      ${tab === 'bg' && html`<${ManBaoGia} ct=${ct} kq=${kq} sua=${sua} />`}
    </main>`;
}

render(html`<${App} />`, document.getElementById('app')!);
