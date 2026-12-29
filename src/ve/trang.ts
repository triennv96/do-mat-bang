// Các trang phụ mở toàn màn: Cài đặt, Dự toán, Bảng giá, Hoàn thiện cả công trình, Đính kèm, Danh sách công trình.
import { html } from 'htm/preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { DS_MON, MAU_SAN, MON, NHOM, TEN_NHOM, VL_OP } from './danhmuc.ts';
import { ghiMedia, layMedia, xoaMedia } from './kho-media.ts';
import { MAC_DINH_O, giaTriO, kieuMoO, maO, rongCanhO, soCanhO, trangThaiO, chuVi, dienTich, dinh, maMoi, tenTuong, tinhHoanThien, moiO, type CongTrinh, type DinhKem, type LoaiO, type Phong } from './mohinh.ts';

type Sua = (f: (c: CongTrinh) => void) => void;
const vnd = (v: number) => Math.round(v).toLocaleString('vi-VN');
const so = (v: number, d = 2) => v.toLocaleString('vi-VN', { maximumFractionDigits: d });

// ---------- Giá cơ bản ----------
export const TRAN_VL: [string, string][] = [['phang', 'Thạch cao phẳng'], ['giat', 'Thạch cao giật cấp']];
const GIA_GOC: Record<string, { dvt: string; gia: number }> = {
  'o:cuaDi': { dvt: 'm²', gia: 2200000 }, 'o:cuaSo': { dvt: 'm²', gia: 1800000 }, 'o:oThoang': { dvt: 'm²', gia: 1200000 }, 'o:oTrong': { dvt: 'm²', gia: 0 },
  'san:go': { dvt: 'm²', gia: 350000 }, 'san:spc': { dvt: 'm²', gia: 420000 }, 'san:gach': { dvt: 'm²', gia: 450000 }, 'san:da': { dvt: 'm²', gia: 1200000 },
  'op:Nano': { dvt: 'm²', gia: 450000 }, 'op:PVC vân đá': { dvt: 'm²', gia: 550000 }, 'op:Lam sóng': { dvt: 'm²', gia: 650000 }, 'op:Gỗ': { dvt: 'm²', gia: 950000 }, 'op:Gạch': { dvt: 'm²', gia: 400000 }, 'op:Sơn': { dvt: 'm²', gia: 90000 },
  'tran:phang': { dvt: 'm²', gia: 180000 }, 'len': { dvt: 'm dài', gia: 85000 },
  'mon:oDien': { dvt: 'cái', gia: 150000 }, 'mon:congTac': { dvt: 'cái', gia: 120000 }, 'mon:denRoi': { dvt: 'cái', gia: 180000 }, 'mon:denTran': { dvt: 'cái', gia: 450000 },
  'mon:denHat': { dvt: 'm dài', gia: 120000 }, 'mon:dieuHoa': { dvt: 'bộ', gia: 9500000 }, 'mon:quat': { dvt: 'cái', gia: 1500000 }, 'mon:camera': { dvt: 'cái', gia: 900000 },
};
export const giaCua = (ct: CongTrinh, k: string) => {
  const g = GIA_GOC[k] || { dvt: k.startsWith('mon:') ? 'cái' : 'm²', gia: 0 };
  const r = ct.gia?.[k];
  return { dvt: r?.dvt || g.dvt, gia: r?.gia ?? g.gia };
};
export const boiGiat = (ct: CongTrinh) => (ct.gia?.['tran:boiGiat']?.gia ?? 130) / 100;

/** Vật liệu thêm của người dùng nhập vào danh mục chung (ốp tường, sàn). */
export function apVatLieuThem(ct: CongTrinh) {
  for (const vl of ct.vlThem?.op || []) if (!VL_OP.some(x => x[0] === vl)) VL_OP.push([vl, '#d8cdb9']);
  for (const vl of ct.vlThem?.san || []) if (!MAU_SAN.some(x => x[1] === vl)) MAU_SAN.push(['vl:' + vl, vl, '#d9cfbf']);
}

// ---------- Cỡ mặc định ----------
const GOC_O = JSON.parse(JSON.stringify(MAC_DINH_O));
const GOC_MON = Object.fromEntries(DS_MON.map(m => [m.k, { rong: m.rong, sau: m.sau, cao: m.cao, cachSan: m.cachSan }]));
/** Áp cỡ mặc định trong Cài đặt vào danh mục để đặt món mới dùng luôn. */
export function apMacDinh(ct: CongTrinh) {
  for (const k of Object.keys(MAC_DINH_O) as LoaiO[]) Object.assign(MAC_DINH_O[k], GOC_O[k], ct.macDinh?.['o:' + k] || {});
  for (const m of DS_MON) Object.assign(m, GOC_MON[m.k], ct.macDinh?.['mon:' + m.k] || {});
}

// ---------- Dự toán ----------
export interface Hang { k: string; nhom: string; ten: string; dvt: string; kl: number; gia: number; phong: string; tay?: boolean }
export function duToan(ct: CongTrinh): Hang[] {
  const ds: Hang[] = [];
  const them = (ph: Phong, k: string, nhom: string, ten: string, kl: number, he = 1) => {
    if (!(kl > 0)) return;
    const g = giaCua(ct, k);
    ds.push({ k, nhom, ten, dvt: g.dvt, kl, gia: g.gia * he, phong: ph.ten });
  };
  for (const ph of ct.phong) {
    for (const o of ph.o) them(ph, 'o:' + o.loai, 'Cửa', MAC_DINH_O[o.loai].ten, o.rong * o.cao / 1e6);
    const h = tinhHoanThien(ph, ct.phong);
    const os = moiO(ph, ct.phong);
    if (h.san > 0) them(ph, 'san:' + (ph.san || ''), 'Sàn', 'Sàn ' + (MAU_SAN.find(x => x[0] === ph.san)?.[1] || ''), h.san);
    const opTheoVl: Record<string, number> = {};
    for (const t of ph.tuong) for (const m of [t.opTrong, t.opNgoai]) {
      if (!m) continue;
      const cao = Math.min(m.cao, ph.caoTran);
      let s = t.dai * cao;
      for (const o of os) if (o.tuong === t.id) s -= o.rong * Math.max(0, Math.min(cao, o.cachSan + o.cao) - Math.max(0, o.cachSan));
      opTheoVl[m.vl] = (opTheoVl[m.vl] || 0) + Math.max(0, s) / 1e6;
    }
    for (const [vl, s] of Object.entries(opTheoVl)) them(ph, 'op:' + vl, 'Ốp tường', 'Ốp ' + vl, s);
    if (h.len > 0) them(ph, 'len', 'Ốp tường', 'Len chân tường', h.len);
    if (ph.tran && ph.tran !== 'khong' && ph.khep) {
      const s = Math.abs(dienTich(dinh(ph))) / 1e6;
      if (ph.tran === 'giat') them(ph, 'tran:phang', 'Trần', 'Trần giật cấp', s, boiGiat(ct));
      else them(ph, 'tran:phang', 'Trần', 'Trần phẳng', s);
    }
    const dem: Record<string, number> = {};
    for (const v of ph.vat || []) {
      const m = MON[v.mon]; if (!m) continue;
      const dvt = giaCua(ct, 'mon:' + m.k).dvt;
      dem[m.k] = (dem[m.k] || 0) + (dvt === 'm dài' ? v.rong / 1000 : dvt === 'm²' ? v.rong * Math.max(v.sau, v.cao) / 1e6 : 1);
    }
    for (const [k, n] of Object.entries(dem)) them(ph, 'mon:' + k, TEN_NHOM[MON[k].nhom], MON[k].ten, n);
  }
  return ds;
}

export function DuToan({ ct, sua, onBangGia, onHoanThien, onDong }: { ct: CongTrinh; sua: Sua; onBangGia: () => void; onHoanThien: () => void; onDong: () => void }) {
  const [theo, setTheo] = useState<'nhom' | 'phong'>('nhom');
  const dt = ct.duToan || {};
  const goc = duToan(ct);
  // Gộp theo khoá + phòng/nhóm
  const gop: Record<string, Hang & { id: string }> = {};
  for (const h of goc) {
    const id = theo === 'nhom' ? h.k + '|' + h.ten : h.phong + '|' + h.k + '|' + h.ten;
    if (gop[id]) gop[id].kl += h.kl; else gop[id] = { ...h, id };
  }
  const hang = Object.values(gop).map(h => ({ ...h, kl: dt.sua?.[h.id]?.kl ?? h.kl, gia: dt.sua?.[h.id]?.gia ?? h.gia }));
  const tay = (dt.them || []).map(h => ({ ...h, k: 'tay', nhom: 'Hạng mục thêm', phong: 'Thêm', tay: true }));
  const tat = [...hang, ...tay];
  const nhomCua = (h: typeof tat[0]) => theo === 'nhom' ? h.nhom : h.phong;
  const cacNhom = [...new Set(tat.map(nhomCua))];
  const bo = new Set(dt.bo || []);
  const tong = tat.filter(h => !bo.has(h.id)).reduce((s, h) => s + h.kl * h.gia, 0);
  const suaO = (id: string, k: 'kl' | 'gia', v: number) => sua(c => { const d = c.duToan ||= {}; const s = d.sua ||= {}; (s[id] ||= {})[k] = v; });
  const suaTay = (id: string, f: (h: any) => void) => sua(c => { const h = c.duToan?.them?.find(x => x.id === id); if (h) f(h); });
  const xuatCsv = () => {
    const r = [['Nhóm', 'Hạng mục', 'ĐVT', 'KL', 'Đơn giá', 'Thành tiền']];
    for (const h of tat) if (!bo.has(h.id)) r.push([nhomCua(h), h.ten, h.dvt, String(Math.round(h.kl * 100) / 100), String(Math.round(h.gia)), String(Math.round(h.kl * h.gia))]);
    r.push(['', 'TỔNG', '', '', '', String(Math.round(tong))]);
    const csv = '\ufeff' + r.map(x => x.map(v => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `Du toan - ${ct.ten}.csv`; a.click();
  };
  const inPdf = () => {
    const w = window.open('', '_blank'); if (!w) return;
    const dong = cacNhom.map(n => `<tr class="n"><td colspan="5">${n}</td></tr>` + tat.filter(h => nhomCua(h) === n && !bo.has(h.id)).map(h => `<tr><td>${h.ten}</td><td>${h.dvt}</td><td class="s">${so(h.kl)}</td><td class="s">${vnd(h.gia)}</td><td class="s">${vnd(h.kl * h.gia)}</td></tr>`).join('')).join('');
    w.document.write(`<!doctype html><meta charset="utf-8"><title>Dự toán ${ct.ten}</title><style>body{font:13px system-ui;margin:28px}h1{font-size:20px;margin:0}p{color:#666;margin:4px 0 16px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd;padding:6px}th{text-align:left;background:#f4f4f4}.s{text-align:right}.n td{font-weight:700;background:#fbf3ec}.t td{font-weight:800;font-size:15px}</style>
      <h1>Dự toán · ${ct.ten}</h1><p>${[ct.khach, ct.diaChi, ct.ngayDo || ct.suaLuc].filter(Boolean).join(' · ')}</p>
      <table><tr><th>Hạng mục</th><th>ĐVT</th><th class="s">KL</th><th class="s">Đơn giá</th><th class="s">Thành tiền</th></tr>${dong}<tr class="t"><td colspan="4">Tổng cộng</td><td class="s">${vnd(tong)} đ</td></tr></table>`);
    w.document.close(); setTimeout(() => w.print(), 300);
  };
  return html`<div class="trang-phu"><div class="trang-khung rong">
    <div class="trang-dau"><b>Dự toán · ${ct.ten}</b><button class="nut-x" onClick=${onDong}>✕</button></div>
    <div class="dt-tong"><small>Tổng dự toán</small><b>${vnd(tong)} đ</b></div>
    <div class="hang-nut"><div class="nhom-nut">${(['nhom', 'phong'] as const).map(k => html`<button class=${theo === k ? 'chon' : ''} onClick=${() => setTheo(k)}>${k === 'nhom' ? 'Theo nhóm' : 'Theo phòng'}</button>`)}</div>
      <span class="gian" /><button class="chip-nut" onClick=${xuatCsv}>⤓ Excel</button><button class="chip-nut" onClick=${inPdf}>🖨 In / PDF</button><button class="chip-nut" onClick=${onBangGia}>₫ Bảng giá</button><button class="chip-nut" onClick=${onHoanThien}>▦ Hoàn thiện</button></div>
    <div class="cuon"><table class="bang-dt">
      <thead><tr><th></th><th>Hạng mục</th><th>ĐVT</th><th class="s">KL</th><th class="s">Đơn giá</th><th class="s">Thành tiền</th></tr></thead>
      <tbody>${cacNhom.map(n => html`<tr class="dt-nhom"><td colspan="6">${n} <small>${vnd(tat.filter(h => nhomCua(h) === n && !bo.has(h.id)).reduce((s, h) => s + h.kl * h.gia, 0))} đ</small></td></tr>
        ${tat.filter(h => nhomCua(h) === n).map(h => html`<tr class=${bo.has(h.id) ? 'tat' : ''}>
          <td><input type="checkbox" checked=${!bo.has(h.id)} onChange=${() => sua(c => { const d = c.duToan ||= {}; const b = new Set(d.bo || []); b.has(h.id) ? b.delete(h.id) : b.add(h.id); d.bo = [...b]; })} /></td>
          <td>${h.tay ? html`<input class="o-chu" value=${h.ten} onChange=${(e: any) => suaTay(h.id, x => { x.ten = e.target.value; })} />` : h.ten}</td>
          <td>${h.tay ? html`<input class="o-chu ngan" value=${h.dvt} onChange=${(e: any) => suaTay(h.id, x => { x.dvt = e.target.value; })} />` : h.dvt}</td>
          <td class="s"><input class="o-so" type="number" step="0.01" value=${Math.round(h.kl * 100) / 100} onChange=${(e: any) => h.tay ? suaTay(h.id, x => { x.kl = +e.target.value || 0; }) : suaO(h.id, 'kl', +e.target.value || 0)} /></td>
          <td class="s"><input class="o-so dai" type="number" step="1000" value=${Math.round(h.gia)} onChange=${(e: any) => h.tay ? suaTay(h.id, x => { x.gia = +e.target.value || 0; }) : suaO(h.id, 'gia', +e.target.value || 0)} /></td>
          <td class="s"><b>${vnd(h.kl * h.gia)}</b>${h.tay && html` <button class="nut-x nho" onClick=${() => sua(c => { c.duToan!.them = c.duToan!.them!.filter(x => x.id !== h.id); })}>✕</button>`}</td></tr>`)}`)}
      </tbody></table>
      ${!tat.length && html`<p class="mo">Chưa có hạng mục: đặt cửa, đồ, chọn sàn/trần/ốp ở Hoàn thiện để có khối lượng.</p>`}
    </div>
    <div class="hang-nut"><button class="hang-chinh" onClick=${() => sua(c => { const d = c.duToan ||= {}; (d.them ||= []).push({ id: maMoi(), ten: 'Hạng mục mới', dvt: 'm²', kl: 1, gia: 0 }); })}>＋ Thêm hạng mục nhập tay</button>
      ${(dt.sua && Object.keys(dt.sua).length > 0) && html`<button class="chip-nut" onClick=${() => sua(c => { delete c.duToan!.sua; })}>↺ Bỏ số sửa tay</button>`}</div>
  </div></div>`;
}

// ---------- Bảng giá ----------
export function BangGia({ ct, sua, onDong }: { ct: CongTrinh; sua: Sua; onDong: () => void }) {
  const [tab, setTab] = useState<'mon' | 'vl'>('vl');
  const dong = (k: string, ten: string, dvts = ['m²', 'cái', 'bộ', 'm dài']) => {
    const g = giaCua(ct, k);
    return html`<div class="dong-gia"><span>${ten}</span>
      <select value=${g.dvt} onChange=${(e: any) => sua(c => { ((c.gia ||= {})[k] ||= {}).dvt = e.target.value; })}>${dvts.map(d => html`<option>${d}</option>`)}</select>
      <input type="number" step="1000" value=${g.gia} onChange=${(e: any) => sua(c => { ((c.gia ||= {})[k] ||= {}).gia = +e.target.value || 0; })} /><small>đ</small></div>`;
  };
  const themVl = (loai: 'op' | 'san') => {
    const ten = prompt(loai === 'op' ? 'Tên vật liệu ốp tường mới' : 'Tên vật liệu sàn mới')?.trim(); if (!ten) return;
    sua(c => { const v = c.vlThem ||= {}; (v[loai] ||= []).includes(ten) || v[loai].push(ten); });
  };
  return html`<div class="trang-phu"><div class="trang-khung">
    <div class="trang-dau"><b>Bảng giá của tôi</b><button class="nut-x" onClick=${onDong}>✕</button></div>
    <div class="nhom-nut rong"><button class=${tab === 'mon' ? 'chon' : ''} onClick=${() => setTab('mon')}>Món & thiết bị</button><button class=${tab === 'vl' ? 'chon' : ''} onClick=${() => setTab('vl')}>Bề mặt · vật tư</button></div>
    <div class="cuon">
      ${tab === 'mon' ? html`
        <div class="nhan">Cửa</div>${(Object.keys(MAC_DINH_O) as LoaiO[]).map(k => dong('o:' + k, MAC_DINH_O[k].ten, ['m²', 'bộ', 'cái']))}
        ${NHOM.map(n => html`<div class="nhan">${TEN_NHOM[n]}</div>${DS_MON.filter(m => m.nhom === n).map(m => dong('mon:' + m.k, m.ten, ['cái', 'bộ', 'm dài', 'm²']))}`)}`
      : html`
        <div class="nhan">Ốp tường</div>${VL_OP.map(([vl]) => dong('op:' + vl, vl, ['m²']))}<button class="hang nho" onClick=${() => themVl('op')}>＋ Thêm vật liệu ốp</button>
        <div class="nhan">Phào / len</div>${dong('len', 'Len chân tường', ['m dài'])}
        <div class="nhan">Trần</div>${dong('tran:phang', 'Thạch cao phẳng', ['m²'])}
        <div class="dong-gia"><span>Bội số trần giật cấp</span><input type="number" value=${Math.round(boiGiat(ct) * 100)} onChange=${(e: any) => sua(c => { ((c.gia ||= {})['tran:boiGiat'] ||= {}).gia = +e.target.value || 100; })} /><small>%</small></div>
        <div class="nhan">Sàn</div>${MAU_SAN.filter(x => x[0]).map(([k, ten]) => dong('san:' + k, ten, ['m²']))}<button class="hang nho" onClick=${() => themVl('san')}>＋ Thêm vật liệu sàn</button>`}
    </div>
    <div class="hang-nut"><button class="chip-nut" onClick=${() => { if (confirm('Đưa mọi giá về giá cơ bản?')) sua(c => { delete c.gia; }); }}>↺ Về giá cơ bản</button><span class="gian" /><button class="hang-chinh" onClick=${onDong}>Xong</button></div>
  </div></div>`;
}

// ---------- Hoàn thiện cả công trình ----------
export function HoanThienCT({ ct, sua, onDuToan, onDong }: { ct: CongTrinh; sua: Sua; onDuToan: () => void; onDong: () => void }) {
  return html`<div class="trang-phu"><div class="trang-khung">
    <div class="trang-dau"><b>Hoàn thiện · ${ct.ten}</b><button class="nut-x" onClick=${onDong}>✕</button></div>
    <div class="cuon">${ct.phong.filter(p => p.khep).map(p => {
      const s = Math.abs(dienTich(dinh(p))) / 1e6;
      const suaP = (f: (x: Phong) => void) => sua(c => { const x = c.phong.find(q => q.id === p.id); if (x) f(x); });
      return html`<div class="the-ht">
        <div class="tk-dau"><b>${p.ten}</b><small class="mo">sàn ${so(s, 2)} m² · chu vi ${so(chuVi(p) / 1000, 1)} m · cao trần ${p.caoTran}</small></div>
        <label class="dong-gia"><span>Vật tư sàn</span><select value=${p.san || ''} onChange=${(e: any) => suaP(x => { x.san = e.target.value || undefined; })}>${MAU_SAN.map(([k, t]) => html`<option value=${k}>${t}</option>`)}</select></label>
        <div class="dong-gia"><span>Trần</span><div class="nhom-nut">${([['khong', 'Không tính'], ['phang', 'Trần phẳng'], ['giat', 'Giật cấp']] as const).map(([k, t]) => html`<button class=${(p.tran || 'khong') === k ? 'chon' : ''} onClick=${() => suaP(x => { x.tran = k; })}>${t}</button>`)}</div></div>
        <label class="dong-gia"><span>Len chân tường</span><input type="checkbox" checked=${!!p.len} onChange=${() => suaP(x => { x.len = !x.len; })} /></label>
        <div class="dong-gia"><span>Ốp tường</span><small>${p.tuong.filter(t => t.opTrong).map((t, _i) => tenTuong(p, p.tuong.indexOf(t)) + ' ' + t.opTrong!.vl).join(' · ') || 'chưa ốp'}</small>
          <button class="chip-nut" onClick=${() => { const vl = VL_OP[0][0]; suaP(x => { x.tuong.forEach(t => { t.opTrong ||= { cao: x.caoTran, vl }; }); }); }}>＋ Ốp cả phòng</button></div>
      </div>`;
    })}${!ct.phong.some(p => p.khep) && html`<p class="mo">Chưa có phòng khép kín.</p>`}</div>
    <div class="hang-nut"><span class="gian" /><button class="hang-chinh" onClick=${onDuToan}>Xem dự toán →</button></div>
  </div></div>`;
}

// ---------- Cài đặt ----------
const MD_MON = ['cot', 'dam', 'tuDien', 'oDien', 'congTac', 'dieuHoa', 'oMang', 'denTran', 'denRoi', 'denHat', 'denChum', 'quat', 'camera', 'wifi', 'chuong', 'tivi', 'tuLanh'];
export function CaiDat({ ct, sua, onDong }: { ct: CongTrinh; sua: Sua; onDong: () => void }) {
  const [nc, setNc] = useState(false);
  const o = (nhan: string, k: keyof CongTrinh, kieu = 'text', ph = '') => html`<label class="dong-nhap doc"><span>${nhan}</span><input type=${kieu} placeholder=${ph} value=${(ct[k] as any) ?? ''} onChange=${(e: any) => sua(c => { (c as any)[k] = kieu === 'number' ? (+e.target.value || undefined) : (e.target.value.trim() || undefined); })} /></label>`;
  const md = (k: string, ten: string, cac: [string, string][]) => {
    const goc: any = k.startsWith('o:') ? MAC_DINH_O[k.slice(2) as LoaiO] : MON[k.slice(4)];
    if (!goc) return null;
    return html`<div class="dong-md"><span>${ten}</span>${cac.map(([f, nh]) => html`<label><small>${nh}</small><input type="number" value=${goc[f]} onChange=${(e: any) => sua(c => { const m = c.macDinh ||= {}; ((m[k] ||= {}) as any)[f] = +e.target.value || 0; })} /></label>`)}</div>`;
  };
  return html`<div class="trang-phu"><div class="trang-khung">
    <div class="trang-dau"><b>Cài đặt</b><button class="nut-x" onClick=${onDong}>✕</button></div>
    <div class="cuon">
      <div class="nhan">Công trình</div>
      <label class="dong-nhap doc"><span>Tên công trình</span><input value=${ct.ten} onChange=${(e: any) => sua(c => { c.ten = e.target.value.trim() || c.ten; })} /></label>
      <div class="luoi2">${o('Khách hàng', 'khach')}${o('Ngày đo', 'ngayDo', 'date')}</div>
      ${o('Địa chỉ', 'diaChi')}${o('Ghi chú', 'ghiChu')}
      <div class="nhan">Mặc định khi vẽ phòng mới</div>
      <div class="luoi2">${o('Cao trần (mm)', 'caoTran', 'number', '2700')}${o('Dày tường (mm)', 'dayTuong', 'number', '100')}</div>
      <button class="hang nho" onClick=${() => { if (confirm('Áp cao trần và dày tường này cho mọi phòng đã vẽ?')) sua(c => c.phong.forEach(p => { if (c.caoTran) p.caoTran = c.caoTran; if (c.dayTuong) p.day = c.dayTuong; })); }}>↧ Áp cho mọi phòng đã vẽ</button>
      <button class="hang" onClick=${() => setNc(!nc)}>${nc ? '▾' : '▸'} Nâng cao</button>
      ${nc && html`<div class="luoi2">${o('Trần giật cấp · cao', 'giatCao', 'number', '300')}${o('Trần giật cấp · rộng viền', 'giatVien', 'number', '600')}</div>
        <div class="luoi2">${o('Dày sàn giữa các tầng', 'daySan', 'number', '200')}${o('Cột góc đưa ra mặc định', 'cotGocMacDinh', 'number', '100')}</div>
        <div class="luoi2">${o('Chân tường nổi · cao', 'chanCao', 'number', '0')}${o('Chân tường nổi · dày', 'chanDay', 'number', '0')}</div>`}
      <div class="nhan">Cỡ mặc định khi đặt</div>
      ${(Object.keys(MAC_DINH_O) as LoaiO[]).map(k => md('o:' + k, MAC_DINH_O[k].ten, [['rong', 'rộng'], ['cao', 'cao'], ['cachSan', 'bậu']]))}
      ${MD_MON.map(k => MON[k] && md('mon:' + k, MON[k].ten, MON[k].kieu === 'tuDo' ? [['rong', 'rộng'], ['sau', 'sâu'], ['cao', 'cao']] : [['rong', 'rộng'], ['cao', 'cao'], ['cachSan', 'cách sàn']]))}
      <button class="hang nho" onClick=${() => { if (confirm('Đưa mọi cỡ về mặc định gốc?')) sua(c => { delete c.macDinh; }); }}>↺ Về cỡ gốc</button>
    </div>
    <div class="hang-nut"><span class="gian" /><button class="hang-chinh" onClick=${onDong}>Xong</button></div>
  </div></div>`;
}

// ---------- Đính kèm ----------
const nenAnh = (f: Blob, max = 1280): Promise<string> => new Promise((ok, loi) => {
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const cv = document.createElement('canvas'); cv.width = img.width * k; cv.height = img.height * k;
    cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
    ok(cv.toDataURL('image/jpeg', 0.72)); URL.revokeObjectURL(img.src);
  };
  img.onerror = loi;
  img.src = URL.createObjectURL(f);
});
const docBlob = (b: Blob): Promise<string> => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(b); });

export const noiDungDK = (d: DinhKem) => d.noiDung.startsWith('ref:') ? layMedia(d.noiDung.slice(4)) : d.noiDung;

export interface DichDK { loai: DinhKem['loai']; id: string; phong?: string; ten: string }

function VeTay({ onLuu, onHuy }: { onLuu: (d: string) => void; onHuy: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [mau, setMau] = useState('#1f2328');
  const ve = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => { const g = cv.current!.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 600); }, []);
  const toa = (e: PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) * 900 / r.width, y: (e.clientY - r.top) * 600 / r.height }; };
  return html`<div class="trang-phu tren"><div class="trang-khung rong">
    <div class="trang-dau"><b>Bản vẽ tay</b><button class="nut-x" onClick=${onHuy}>✕</button></div>
    <canvas ref=${cv} width="900" height="600" class="ve-tay" onPointerDown=${(e: PointerEvent) => { (e.target as Element).setPointerCapture(e.pointerId); ve.current = toa(e); }}
      onPointerMove=${(e: PointerEvent) => { if (!ve.current) return; const g = cv.current!.getContext('2d')!; const q = toa(e); g.strokeStyle = mau; g.lineWidth = mau === '#ffffff' ? 22 : 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(ve.current.x, ve.current.y); g.lineTo(q.x, q.y); g.stroke(); ve.current = q; }}
      onPointerUp=${() => { ve.current = null; }} />
    <div class="hang-nut">${[['#1f2328', 'Đen'], ['#d64541', 'Đỏ'], ['#2f80c9', 'Xanh'], ['#ffffff', 'Tẩy']].map(([m, t]) => html`<button class=${'chip-nut' + (mau === m ? ' chon-dac' : '')} onClick=${() => setMau(m)}>${t}</button>`)}
      <button class="chip-nut" onClick=${() => { const g = cv.current!.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 600); }}>Xoá hết</button><span class="gian" />
      <button class="hang-chinh" onClick=${() => onLuu(cv.current!.toDataURL('image/jpeg', 0.8))}>Lưu bản vẽ</button></div>
  </div></div>`;
}

export function DinhKemBang({ ct, sua, dich, onNhac, onDong, onChonDich, onXoaDich }: { ct: CongTrinh; sua: Sua; dich: DichDK | null; onNhac: (s: string) => void; onDong: () => void; onChonDich: (d: DinhKem) => void; onXoaDich?: () => void }) {
  const [ghi, setGhi] = useState('');
  const [veTay, setVeTay] = useState(false);
  const [thu, setThu] = useState<{ rec: MediaRecorder; bd: number } | null>(null);
  const [xem, setXem] = useState<string | null>(null);
  const ds = (ct.dinhKem || []).filter(d => !dich || (d.loai === dich.loai && d.dich === dich.id));
  const them = async (kieu: DinhKem['kieu'], noiDung: string) => {
    try {
      // Ảnh / ghi âm / bản vẽ để riêng ngoài công trình (IndexedDB + đám mây) cho lịch sử hoàn tác nhẹ
      if (kieu !== 'ghi') { const k = maMoi(); await ghiMedia(k, noiDung); noiDung = 'ref:' + k; }
      sua(c => { (c.dinhKem ||= []).push({ id: maMoi(), loai: dich!.loai, dich: dich!.id, phong: dich!.phong, kieu, noiDung, luc: new Date().toISOString() }); });
      onNhac({ ghi: 'Đã lưu ghi chú', anh: 'Đã thêm ảnh', am: 'Đã lưu ghi âm', ve: 'Đã lưu bản vẽ tay' }[kieu]);
    } catch { onNhac('Bộ nhớ máy đầy — xoá bớt ảnh/ghi âm cũ'); }
  };
  const chonAnh = (chup: boolean) => {
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.multiple = !chup;
    if (chup) f.setAttribute('capture', 'environment');
    f.onchange = async () => { for (const x of [...(f.files || [])]) them('anh', await nenAnh(x)); };
    f.click();
  };
  const ghiAm = async () => {
    if (thu) { thu.rec.stop(); return; }
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(st); const phan: Blob[] = [];
      rec.ondataavailable = e => phan.push(e.data);
      rec.onstop = async () => { st.getTracks().forEach(t => t.stop()); setThu(null); them('am', await docBlob(new Blob(phan, { type: rec.mimeType }))); };
      rec.start(); setThu({ rec, bd: Date.now() });
      setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, 120000);
    } catch { onNhac('Không mở được micro'); }
  };
  const tenDich = (d: DinhKem) => {
    const p = ct.phong.find(x => x.id === (d.phong || d.dich));
    if (d.loai === 'phong') return p?.ten || 'Phòng';
    if (d.loai === 'tuong' && p) { const i = p.tuong.findIndex(t => t.id === d.dich); return `${p.ten} · tường ${i >= 0 ? tenTuong(p, i) : '?'}`; }
    if (d.loai === 'ct') return 'Công trình';
    if (d.loai === 'ghim') return (p ? p.ten + ' · ' : '') + 'ghim ' + ((ct.ghim || []).filter(g => g.phong === p?.id).findIndex(g => g.id === d.dich) + 1);
    return (p ? p.ten + ' · ' : '') + (d.loai === 'o' ? 'cửa' : 'đồ vật');
  };
  return html`<div class="trang-phu"><div class="trang-khung">
    <div class="trang-dau"><b>${dich ? `Đính kèm · ${dich.ten}` : `Tất cả đính kèm · ${ct.ten} (${ds.length} mục)`}</b><button class="nut-x" onClick=${onDong}>✕</button></div>
    ${dich && html`<div class="luoi4">
      <button class="o-vuong" onClick=${() => setVeTay(true)}>✎<small>Bản vẽ tay</small></button>
      <button class="o-vuong" onClick=${() => chonAnh(true)}>📷<small>Chụp</small></button>
      <button class="o-vuong" onClick=${() => chonAnh(false)}>🖼<small>Thư viện</small></button>
      <button class=${'o-vuong' + (thu ? ' dang-thu' : '')} onClick=${ghiAm}>${thu ? '■' : '🎙'}<small>${thu ? 'Dừng ghi' : 'Ghi âm'}</small></button></div>
      <textarea class="o-ghi" placeholder="Ghi chú (VD: tường bị nứt, khách muốn ốp lam sóng…)" value=${ghi} onInput=${(e: any) => setGhi(e.target.value)} />
      <button class="hang-chinh" disabled=${!ghi.trim()} onClick=${() => { them('ghi', ghi.trim()); setGhi(''); }}>Lưu ghi chú</button>
      ${onXoaDich && html`<button class="hang do-chu nho" onClick=${onXoaDich}>✕ Xoá ghim này</button>`}`}
    <div class="nhan">Đã có (${ds.length})</div>
    <div class="cuon">${ds.length ? [...ds].reverse().map(d => html`<div class="dk-muc">
      <div class="dk-noi">${d.kieu === 'ghi' ? html`<p>${d.noiDung}</p>` : d.kieu === 'am' ? html`<audio controls src=${noiDungDK(d)} />` : html`<img src=${noiDungDK(d)} onClick=${() => setXem(noiDungDK(d))} />`}</div>
      <div class="dk-chan"><small>${!dich ? html`<a onClick=${() => onChonDich(d)}>${tenDich(d)}</a> · ` : ''}${new Date(d.luc).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</small>
        <button class="nut-x nho" onClick=${() => { if (confirm('Xoá mục đính kèm này?')) sua(c => { if (d.noiDung.startsWith('ref:')) xoaMedia(d.noiDung.slice(4)); c.dinhKem = c.dinhKem!.filter(x => x.id !== d.id); }); }}>✕</button></div>
    </div>`) : html`<p class="mo">Chưa có gì.</p>`}</div>
    ${veTay && html`<${VeTay} onHuy=${() => setVeTay(false)} onLuu=${(d: string) => { them('ve', d); setVeTay(false); }} />`}
    ${xem && html`<div class="trang-phu tren" onClick=${() => setXem(null)}><img class="anh-to" src=${xem} /></div>`}
  </div></div>`;
}

// ---------- Danh sách công trình ----------
const KHO = 'dbg:kho';
export const docKho = (): Record<string, CongTrinh> => { try { return JSON.parse(localStorage.getItem(KHO) || '{}'); } catch { return {}; } };
export const ghiKho = (k: Record<string, CongTrinh>) => localStorage.setItem(KHO, JSON.stringify(k));

// ---------- Phiếu cửa: mỗi cửa một trang để in / lưu PDF ----------
export function inPhieuCua(ct: CongTrinh) {
  const trang: string[] = [];
  const TEN_MO: Record<string, string> = { quay: 'Mở quay', truot: 'Trượt', coDinh: 'Cố định' };
  for (const p of ct.phong) for (const o of p.o) {
    const i = p.tuong.findIndex(t => t.id === o.tuong); const t = p.tuong[i]; if (!t) continue;
    const L = t.dai, C = p.caoTran, W = 560, k = (W - 80) / Math.max(L, 1), H = C * k + 90;
    const X = (x: number) => 40 + x * k, Y = (y: number) => 30 + (C - y) * k;
    const v = (kh: any) => `${trangThaiO(o, kh) === 'uoc' ? '≈' : ''}${Math.round(giaTriO(p, o, kh))}`;
    const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%"><rect x="${X(0)}" y="${Y(C)}" width="${L * k}" height="${C * k}" fill="#f3efe7" stroke="#333"/>
      <rect x="${X(o.cach)}" y="${Y(o.cachSan + o.cao)}" width="${o.rong * k}" height="${o.cao * k}" fill="#fff" stroke="#8a5a2b" stroke-width="2"/>
      <text x="${X(o.cach + o.rong / 2)}" y="${Y(o.cachSan + o.cao) - 6}" text-anchor="middle" font-size="13" font-weight="700">${v('rong')}</text>
      <text transform="translate(${X(o.cach + o.rong) + 14} ${Y(o.cachSan + o.cao / 2)}) rotate(-90)" text-anchor="middle" font-size="13" font-weight="700">${v('cao')}</text>
      ${o.cachSan > 0 ? `<text transform="translate(${X(o.cach) - 8} ${Y(o.cachSan / 2)}) rotate(-90)" text-anchor="middle" font-size="12">${v('cachSan')}</text>` : ''}
      <line x1="${X(0)}" y1="${Y(0) + 18}" x2="${X(L)}" y2="${Y(0) + 18}" stroke="#999"/>
      <text x="${X(o.cach / 2)}" y="${Y(0) + 14}" text-anchor="middle" font-size="12">${v('cachDau')}</text>
      <text x="${X(o.cach + o.rong + (L - o.cach - o.rong) / 2)}" y="${Y(0) + 14}" text-anchor="middle" font-size="12">${v('cachCuoi')}</text>
      <text x="${X(L / 2)}" y="${Y(0) + 36}" text-anchor="middle" font-size="13" font-weight="700">Tường ${tenTuong(p, i)} · ${Math.round(L)}</text>
      <text x="${X(0)}" y="${Y(C) - 8}" font-size="12" font-weight="700">${tenTuong(p, i).split('–')[0]}</text><text x="${X(L)}" y="${Y(C) - 8}" text-anchor="end" font-size="12" font-weight="700">${tenTuong(p, i).split('–')[1] || ''}</text>
      <text transform="translate(${X(0) - 14} ${Y(C / 2)}) rotate(-90)" text-anchor="middle" font-size="11" fill="#666">trần ${C}</text></svg>`;
    const anh = (ct.dinhKem || []).filter(d => d.dich === o.id && d.kieu !== 'am').map(d => d.kieu === 'ghi' ? `<p class="ghi">📝 ${d.noiDung}</p>` : `<img src="${noiDungDK(d)}">`).join('');
    trang.push(`<section><div class="dau"><h1>${maO(p, o)} · ${MAC_DINH_O[o.loai].ten}</h1><span>${ct.ten} · ${p.ten}</span></div>
      <table><tr><td>Rộng × cao</td><td><b>${v('rong')} × ${v('cao')} mm</b></td></tr><tr><td>Cao bậu</td><td>${v('cachSan')}</td></tr>
      <tr><td>Kiểu mở</td><td>${TEN_MO[kieuMoO(o)]} · ${soCanhO(o)} cánh${soCanhO(o) > 1 ? ' (' + rongCanhO(o).map(w => Math.round(w)).join(' + ') + ')' : ''}${o.vao ? ' · mở ra ngoài' : ''}${o.lat ? ' · bản lề góc cuối' : ''}</td></tr>
      ${o.chatLieu ? `<tr><td>Chất liệu</td><td>${o.chatLieu}</td></tr>` : ''}${o.ghiChu ? `<tr><td>Ghi chú</td><td>${o.ghiChu}</td></tr>` : ''}</table>${svg}<div class="anh">${anh}</div>
      <p class="chu">≈ là số ước, chưa đo · ${[ct.khach, ct.diaChi, ct.ngayDo || ct.suaLuc].filter(Boolean).join(' · ')}</p></section>`);
  }
  if (!trang.length) return false;
  const w = window.open('', '_blank'); if (!w) return false;
  w.document.write(`<!doctype html><meta charset="utf-8"><title>Phiếu cửa · ${ct.ten}</title><style>body{font:13px system-ui;margin:0}section{padding:28px 34px;page-break-after:always;max-width:720px;margin:auto}.dau{display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #e8742a;padding-bottom:6px}h1{font-size:22px;margin:0}table{margin:12px 0;border-collapse:collapse}td{padding:3px 14px 3px 0}td:first-child{color:#777}.anh img{max-width:48%;margin:4px;border-radius:6px}.ghi{background:#fff7e6;padding:6px 8px;border-radius:6px}.chu{color:#999;font-size:11px}</style>${trang.join('')}`);
  w.document.close(); setTimeout(() => w.print(), 400);
  return true;
}
