// Mặt đứng một bức tường nhìn từ trong phòng: cửa, đồ gắn tường, ốp, cột góc, số đo chạm để sửa; đặt đồ trực tiếp lên tường.
import { html } from 'htm/preact';
import { useState } from 'preact/hooks';
import { BIEU_NHOM, DS_MON, MON, NHOM, TEN_NHOM, mauOp, type NhomMon } from './danhmuc.ts';
import { MAC_DINH_O, datDai, datSoO, datSoVat, giaTriO, giaTriVat, maMoi, maO, tenGoc, tenTuong, trangThaiO, trangThaiVat, type O, type Phong, type Vat } from './mohinh.ts';
import { taoVat } from './vat.ts';
import { cotGocCua } from './cotgoc.ts';

interface Props {
  p: Phong; iT: number;
  setI: (i: number) => void;
  chon: any; onChon: (c: any) => void;
  sua: (f: (c: any, ph: Phong) => void) => void;
  setBan: (b: any) => void;
  soO: (id: string, k: any) => void;
  soVat: (id: string, k: any) => void;
  onDinhKem: () => void;
  onNhac: (s: string) => void;
  onDong: () => void;
}

const datDuoc = DS_MON.filter(m => m.kieu === 'o' || m.kieu === 'tuongDiem' || m.kieu === 'tuongRong');

export function MatDung(pr: Props) {
  const { p, iT } = pr;
  const t = p.tuong[iT];
  const [nhom, setNhom] = useState<NhomMon>('dien');
  const [mon, setMon] = useState<string | null>(null);
  const [tuDau, setTuDau] = useState(true);   // đo vị trí vật từ góc đầu
  const [anDim, setAnDim] = useState(false);
  if (!t) return null;
  const n = p.tuong.length;
  const gA = tenGoc(iT, p), gB = tenGoc(p.khep ? (iT + 1) % n : iT + 1, p);
  const L = t.dai, C = p.caoTran;
  const os = p.o.filter(o => o.tuong === t.id);
  const vs = (p.vat || []).filter(v => v.tuong === t.id);
  const cg = cotGocCua(p, iT);   // bề ngang cột góc nhô vào ở hai đầu tường

  // Khung vẽ (px)
  const Wv = 440, pad = 34;
  const k = (Wv - pad * 2) / L;
  const Hv = C * k + pad * 2 + 26;
  const X = (x: number) => pad + (tuDau ? x : L - x) * k;
  const Y = (y: number) => pad + (C - y) * k;
  const st = (s: string) => 'st-' + s;

  const chamTuong = (e: MouseEvent) => {
    if (!mon) return;
    const svg = (e.currentTarget as SVGElement).ownerSVGElement || (e.currentTarget as SVGSVGElement);
    const r = svg.getBoundingClientRect();
    const sx = (e.clientX - r.left) * (Wv / r.width), sy = (e.clientY - r.top) * (Hv / r.height);
    let x = (sx - pad) / k; if (!tuDau) x = L - x;
    const y = C - (sy - pad) / k;
    const m = MON[mon];
    if (m.kieu === 'o') {
      const md = MAC_DINH_O[m.loaiO!];
      const cach = Math.round(Math.max(0, Math.min(L - md.rong, x - md.rong / 2)) / 10) * 10;
      if (md.rong > L) { pr.onNhac(`Tường ngắn hơn ${md.ten.toLowerCase()}`); return; }
      const id = maMoi();
      pr.sua((_, ph) => { ph.o.push({ id, tuong: t.id, loai: m.loaiO!, rong: md.rong, cao: md.cao, cachSan: md.cachSan, cach } as O); });
      pr.onChon({ kieu: 'o', id });
    } else {
      const id = maMoi();
      pr.sua((_, ph) => {
        const v = taoVat(m, ph, { tuong: t.id });
        v.id = id;
        if (m.hetTuong) { v.rong = L; v.cach = 0; }
        else v.cach = Math.round((m.kieu === 'tuongDiem' ? Math.max(0, Math.min(L, x)) : Math.max(0, Math.min(L - v.rong, x - v.rong / 2))) / 10) * 10;
        if (!m.hetTran && !m.tran) v.cachSan = Math.round(Math.max(0, Math.min(C - v.cao, y - v.cao / 2)) / 10) * 10;
        (ph.vat ||= []).push(v);
      });
      pr.onChon({ kieu: 'vat', id });
    }
    pr.onNhac(`Đã đặt ${m.ten.toLowerCase()} lên tường ${tenTuong(p, iT)} — chạm số để sửa`);
  };

  // Đo lần lượt mọi số của tường này
  const lanLuot = () => {
    type Viec = { tieuDe: string; phu: string; xong: (v: number) => void };
    const ds: Viec[] = [{ tieuDe: 'Tường ' + tenTuong(p, iT), phu: 'chiều dài mặt trong', xong: v => pr.sua((_, ph) => { datDai(ph, t.id, v); }) }];
    for (const o of os) {
      const ten = maO(p, o);
      const ks: any[] = ['cachDau', 'rong', 'cao']; if (o.loai !== 'cuaDi' && o.loai !== 'oTrong') ks.push('cachSan');
      for (const kk of ks) ds.push({ tieuDe: `${ten} · ${{ cachDau: 'cách góc ' + gA, rong: 'rộng', cao: 'cao', cachSan: 'cao bậu' }[kk as string]}`, phu: `hiện ${Math.round(giaTriO(p, o, kk))}`, xong: v => pr.sua((_, ph) => { const x = ph.o.find(q => q.id === o.id); if (x) datSoO(ph, x, kk, v); }) });
    }
    for (const v of vs) {
      const m = MON[v.mon], diem = m.kieu === 'tuongDiem';
      ds.push({ tieuDe: `${m.ten} · cách góc ${gA}${diem ? ' (tới tâm)' : ''}`, phu: `hiện ${Math.round(giaTriVat(p, v, 'cachDau', !diem))}`, xong: x => pr.sua((_, ph) => { const q = (ph.vat || []).find(z => z.id === v.id); if (q) datSoVat(ph, q, 'cachDau', x, diem); }) });
      if (!m.hetTran) ds.push({ tieuDe: `${m.ten} · cách sàn`, phu: `hiện ${v.cachSan}`, xong: x => pr.sua((_, ph) => { const q = (ph.vat || []).find(z => z.id === v.id); if (q) q.cachSan = x; }) });
    }
    const chay = (j: number) => {
      if (j >= ds.length) { pr.setBan(null); pr.onNhac(`Đã đo xong tường ${tenTuong(p, iT)}`); return; }
      const w = ds[j];
      pr.setBan({ tieuDe: w.tieuDe, phu: w.phu, buoc: `${j + 1}/${ds.length}`, xong: (v: number) => { w.xong(v); chay(j + 1); }, ke: () => chay(j + 1), boQua: () => chay(j + 1), khac: j > 0 ? { ten: '‹ Trước', lam: () => chay(j - 1) } : undefined });
    };
    chay(0);
  };

  const ds = datDuoc.filter(m => m.nhom === nhom);
  const so = (x: number, y: number, chu: string, cls: string, lam: () => void, doc = false) => html`<g class=${'md-so ' + cls} onClick=${(e: Event) => { e.stopPropagation(); lam(); }} transform=${`translate(${x} ${y})${doc ? ' rotate(-90)' : ''}`}><rect x=${-chu.length * 3.1 - 4} y="-7.5" width=${chu.length * 6.2 + 8} height="15" rx="3" /><text text-anchor="middle" y="3.6">${chu}</text></g>`;
  const dims: any[] = [];
  const hinh: any[] = [];
  // Ốp mặt trong
  if (t.opTrong) hinh.push(html`<rect x=${Math.min(X(0), X(L))} y=${Y(Math.min(t.opTrong.cao, C))} width=${L * k} height=${Math.min(t.opTrong.cao, C) * k} fill=${mauOp(t.opTrong.vl)} opacity="0.55" />`);
  // Cột góc hai đầu
  if (cg[0] > 0) hinh.push(html`<rect x=${Math.min(X(0), X(cg[0]))} y=${Y(C)} width=${cg[0] * k} height=${C * k} class="md-cot" />`);
  if (cg[1] > 0) hinh.push(html`<rect x=${Math.min(X(L - cg[1]), X(L))} y=${Y(C)} width=${cg[1] * k} height=${C * k} class="md-cot" />`);
  const moc: { x: number; chu: string; cls: string; lam: () => void }[] = [];
  for (const o of os) {
    const chonO = pr.chon?.kieu === 'o' && pr.chon.id === o.id;
    const x0 = Math.min(X(o.cach), X(o.cach + o.rong));
    hinh.push(html`<g class=${'md-o' + (chonO ? ' chon' : '')} onClick=${(e: Event) => { e.stopPropagation(); pr.onChon({ kieu: 'o', id: o.id }); }}>
      <rect x=${x0} y=${Y(o.cachSan + o.cao)} width=${o.rong * k} height=${o.cao * k} />
      <text x=${x0 + o.rong * k / 2} y=${Y(o.cachSan + o.cao) + 12} text-anchor="middle">${MAC_DINH_O[o.loai].ten}</text></g>`);
    if (!anDim) {
      const sR = trangThaiO(o, 'rong'), sC = trangThaiO(o, 'cao');
      dims.push(so(x0 + o.rong * k / 2, Y(o.cachSan + o.cao) - 9, (sR === 'uoc' ? '≈' : '') + Math.round(o.rong), st(sR), () => pr.soO(o.id, 'rong')));
      dims.push(so(x0 + o.rong * k + 10, Y(o.cachSan + o.cao / 2), (sC === 'uoc' ? '≈' : '') + Math.round(o.cao), st(sC), () => pr.soO(o.id, 'cao'), true));
      if (o.cachSan > 0) { const s2 = trangThaiO(o, 'cachSan'); dims.push(so(x0 - 10, Y(o.cachSan / 2), (s2 === 'uoc' ? '≈' : '') + Math.round(o.cachSan), st(s2), () => pr.soO(o.id, 'cachSan'), true)); }
      const kk = tuDau ? 'cachDau' : 'cachCuoi', s3 = trangThaiO(o, kk);
      moc.push({ x: tuDau ? o.cach : o.cach + o.rong, chu: (s3 === 'uoc' ? '≈' : '') + Math.round(giaTriO(p, o, kk)), cls: st(s3), lam: () => pr.soO(o.id, kk) });
    }
  }
  for (const v of vs) {
    const m = MON[v.mon], diem = m.kieu === 'tuongDiem';
    const chonV = pr.chon?.kieu === 'vat' && pr.chon.id === v.id;
    const c0 = diem ? (v.cach ?? 0) - v.rong / 2 : (v.cach ?? 0);
    const x0 = Math.min(X(c0), X(c0 + v.rong));
    hinh.push(html`<g class=${'md-vat n-' + m.nhom + (chonV ? ' chon' : '')} onClick=${(e: Event) => { e.stopPropagation(); pr.onChon({ kieu: 'vat', id: v.id }); }}>
      <rect x=${x0} y=${Y(v.cachSan + v.cao)} width=${Math.max(v.rong * k, 6)} height=${Math.max(v.cao * k, 6)} rx=${diem ? 2 : 0} />
      ${v.rong * k > 40 ? html`<text x=${x0 + v.rong * k / 2} y=${Y(v.cachSan + v.cao / 2) + 3.5} text-anchor="middle">${m.ten.split(' (')[0]}</text>` : html`<text x=${x0 + Math.max(v.rong * k, 6) / 2} y=${Y(v.cachSan + v.cao) - 3} text-anchor="middle">${m.ky || ''}</text>`}</g>`);
    if (!anDim) {
      const kk = tuDau ? 'cachDau' : 'cachCuoi', s3 = trangThaiVat(v, kk as any);
      moc.push({ x: diem ? (v.cach ?? 0) : (tuDau ? (v.cach ?? 0) : (v.cach ?? 0) + v.rong), chu: (s3 === 'uoc' ? '≈' : '') + Math.round(giaTriVat(p, v, kk as any, !diem)), cls: st(s3), lam: () => pr.soVat(v.id, kk) });
      if (!m.hetTran && v.cachSan > 0) dims.push(so(x0 + Math.max(v.rong * k, 6) + 10, Y(v.cachSan / 2), String(Math.round(v.cachSan)), 'st-thuong', () => pr.soVat(v.id, 'cachSan'), true));
    }
  }
  // Chuỗi khoảng cách từ góc chọn (mỗi vật một dòng để không chồng)
  moc.sort((a, b) => a.x - b.x).forEach((m, j) => {
    const y = Y(0) + 14 + (j % 2) * 15;
    dims.push(html`<line x1=${X(0)} y1=${y} x2=${X(m.x)} y2=${y} class="md-dim" />`);
    dims.push(so((X(0) + X(m.x)) / 2, y, m.chu, m.cls, m.lam));
  });
  return html`<div class="bang-trong bang-cua bang-rong">
    <div class="bp-dau"><b>Mặt đứng tường ${tenTuong(p, iT)} · ${p.ten}</b><button class="nut-x" onClick=${pr.onDong}>✕</button></div>
    <div class="dieu-huong"><button onClick=${() => pr.setI((iT - 1 + n) % n)}>‹</button><button class="hang-chinh rong" onClick=${lanLuot}>📏 Đo lần lượt tường này</button><button onClick=${() => pr.setI((iT + 1) % n)}>›</button></div>
    <div class="hang-chip boc">${NHOM.map(g => html`<button class=${'chip-nut' + (nhom === g ? ' chon-dac' : '')} onClick=${() => { setNhom(g); setMon(null); }}>${BIEU_NHOM[g]} ${TEN_NHOM[g]}</button>`)}</div>
    <div class="hang-chip boc">${ds.length ? ds.map(m => html`<button class=${'chip-nut' + (mon === m.k ? ' chon' : '')} onClick=${() => setMon(mon === m.k ? null : m.k)}>${m.ten}</button>`) : html`<span class="mo nho">Nhóm này không có món gắn tường.</span>`}</div>
    <div class="hang-op"><span class="nho">Đo vị trí vật từ <button class=${'chip-nho1' + (tuDau ? ' chon' : '')} onClick=${() => setTuDau(true)}>góc ${gA}</button><button class=${'chip-nho1' + (!tuDau ? ' chon' : '')} onClick=${() => setTuDau(false)}>góc ${gB}</button></span>
      <button class=${'chip-nho1' + (anDim ? '' : ' chon')} onClick=${() => setAnDim(!anDim)}>${anDim ? 'Hiện DIM' : 'Ẩn DIM'}</button></div>
    <p class="mo nho">${mon ? `Chạm lên tường để đặt ${MON[mon].ten.toLowerCase()}` : 'Chọn món ở trên rồi chạm lên tường để đặt'} · chạm SỐ để sửa · chạm vật để xem đủ số</p>
    <svg viewBox=${`0 0 ${Wv} ${Hv}`} class="hinh-md">
      <text x=${X(0)} y=${pad - 8} text-anchor="middle" class="md-goc">${gA}</text>
      <text x=${X(L)} y=${pad - 8} text-anchor="middle" class="md-goc">${gB}</text>
      <rect x=${pad} y=${Y(C)} width=${L * k} height=${C * k} class=${'md-tuong' + (mon ? ' dat' : '')} style=${t.mau ? { fill: t.mau } : undefined} onClick=${chamTuong} />
      ${hinh}
      <line x1=${pad - 14} y1=${Y(0)} x2=${pad - 14} y2=${Y(C)} class="md-dim" />
      <text transform=${`translate(${pad - 18} ${(Y(0) + Y(C)) / 2}) rotate(-90)`} text-anchor="middle" class="md-chu">trần ${C}</text>
      ${dims}
      <line x1=${pad} y1=${Hv - 12} x2=${pad + L * k} y2=${Hv - 12} class="md-dim" />
      <text x=${pad + L * k / 2} y=${Hv - 15} text-anchor="middle" class="md-chu dam">${t.daDo ? '' : '≈'}${Math.round(L)}</text>
    </svg>
    <div class="dong-mau"><span>Màu tường này</span><input type="color" value=${t.mau || '#efe9df'} onChange=${(e: any) => pr.sua((_, ph) => { ph.tuong[iT].mau = e.target.value; })} />
      <input type="text" placeholder="Ghi chú màu (VD: Sơn Dulux 30YY 72/038)" value=${t.ghiMau || ''} onChange=${(e: any) => pr.sua((_, ph) => { ph.tuong[iT].ghiMau = e.target.value.trim() || undefined; })} />
      ${t.mau && html`<button class="nut-x" title="Bỏ màu" onClick=${() => pr.sua((_, ph) => { delete ph.tuong[iT].mau; })}>✕</button>`}</div>
    <button class="hang" onClick=${pr.onDinhKem}>📎 Ảnh / ghi chú / ghi âm của tường này</button>
  </div>`;
}
