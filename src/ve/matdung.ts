// Mặt đứng một bức tường nhìn từ trong phòng: cửa, đồ gắn tường, ốp, cột góc, số đo chạm để sửa; đặt đồ trực tiếp lên tường.
import { html } from 'htm/preact';
import { useRef, useState } from 'preact/hooks';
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
  const cuonR = useRef<HTMLDivElement>(null);
  if (!t) return null;
  const n = p.tuong.length;
  const gA = tenGoc(iT, p), gB = tenGoc(p.khep ? (iT + 1) % n : iT + 1, p);
  const L = t.dai, C = p.caoTran;
  const os = p.o.filter(o => o.tuong === t.id);
  const vs = (p.vat || []).filter(v => v.tuong === t.id);
  const cg = cotGocCua(p, iT);   // bề ngang cột góc nhô vào ở hai đầu tường

  // Khung vẽ (px)
  const Wv = 440, pad = 40;
  const k = (Wv - pad * 2) / L;
  const Hv = pad + C * k + 98;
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
  const nuaDai = (chu: string) => chu.length * 3.1 + 4;
  const dims: any[] = [];
  const hinh: any[] = [];
  const muiTen: any[] = [];   // mũi tên đo cao từ sàn lên đáy vật
  // Mũi tên từ sàn lên đáy vật, số xoay dọc đặt bên cạnh
  const doCao = (x: number, cao: number, chu: string, cls: string, lam: () => void) => {
    if (cao <= 0) return;
    muiTen.push(html`<line x1=${x} y1=${Y(0)} x2=${x} y2=${Y(cao) + 1.5} class="md-mui" marker-end="url(#md-mt)" />`);
    if (!anDim) dims.push(so(x + 8, Math.min(Y(cao / 2), Y(0) - nuaDai(chu) - 2), chu, cls, lam, true));
  };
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
      <text x=${x0 + o.rong * k / 2} y=${Y(o.cachSan + o.cao) + 12} text-anchor="middle">${maO(p, o)} · ${MAC_DINH_O[o.loai].ten}</text></g>`);
    const sR = trangThaiO(o, 'rong'), sC = trangThaiO(o, 'cao');
    if (!anDim) {
      dims.push(html`<line x1=${x0} y1=${Y(o.cachSan + o.cao) - 9} x2=${x0 + o.rong * k} y2=${Y(o.cachSan + o.cao) - 9} class="md-dim" marker-start="url(#md-mt)" marker-end="url(#md-mt)" />`);
      dims.push(so(x0 + o.rong * k / 2, Y(o.cachSan + o.cao) - 9, (sR === 'uoc' ? '≈' : '') + Math.round(o.rong), st(sR), () => pr.soO(o.id, 'rong')));
      dims.push(so(x0 + o.rong * k - 10, Y(o.cachSan + o.cao / 2), (sC === 'uoc' ? '≈' : '') + Math.round(o.cao), st(sC), () => pr.soO(o.id, 'cao'), true));
    }
    if (o.cachSan > 0) { const s2 = trangThaiO(o, 'cachSan'); doCao(x0 + o.rong * k / 2, o.cachSan, (s2 === 'uoc' ? '≈' : '') + Math.round(o.cachSan), st(s2), () => pr.soO(o.id, 'cachSan')); }
    if (!anDim) {
      const kk = tuDau ? 'cachDau' : 'cachCuoi', s3 = trangThaiO(o, kk);
      moc.push({ x: tuDau ? o.cach : o.cach + o.rong, chu: (s3 === 'uoc' ? '≈' : '') + Math.round(giaTriO(p, o, kk)), cls: st(s3), lam: () => pr.soO(o.id, kk) });
    }
  }
  for (const v of vs) {
    const m = MON[v.mon], diem = m.kieu === 'tuongDiem';
    const chonV = pr.chon?.kieu === 'vat' && pr.chon.id === v.id;
    const c0 = diem ? (v.cach ?? 0) - v.rong / 2 : (v.cach ?? 0);
    const x0 = Math.min(X(c0), X(c0 + v.rong));
    const w = Math.max(v.rong * k, diem ? 8 : 6), h = Math.max(v.cao * k, diem ? 8 : 6);
    const yT = Y(v.cachSan + v.cao), xT = x0 + v.rong * k / 2;
    const ten = m.ten.split(' (')[0];
    const tron = v.mon === 'huMui';
    hinh.push(html`<g class=${'md-vat n-' + m.nhom + (diem ? ' diem' : ' rong') + (chonV ? ' chon' : '')} onClick=${(e: Event) => { e.stopPropagation(); pr.onChon({ kieu: 'vat', id: v.id }); }}>
      <title>${m.ten}</title>
      ${tron ? html`<circle cx=${xT} cy=${yT + h / 2} r=${Math.max(w, h) / 2} class="tron" />` : html`<rect x=${xT - w / 2} y=${yT} width=${w} height=${h} rx=${diem ? 1 : 0} />`}
      ${tron ? html`<text x=${xT} y=${yT - 5} text-anchor="middle" class="ten-ngoai">${ten} Ø${Math.round(v.rong)}</text>`
        : !diem && v.rong * k > 34 && v.cao * k > 12 ? html`<text x=${xT} y=${Math.min(yT + 11, yT + h / 2 + 3.5)} text-anchor="middle">${ten}</text>`
        : html`<text x=${xT} y=${yT - 3} text-anchor="middle" class="ky">${m.ky || ten.slice(0, 2)}</text>`}</g>`);
    if (!anDim && !diem && !m.hetTuong && v.rong * k > 26) {
      const sR = trangThaiVat(v, 'rong' as any);
      dims.push(html`<line x1=${x0} y1=${yT - 7} x2=${x0 + v.rong * k} y2=${yT - 7} class="md-dim" marker-start="url(#md-mt)" marker-end="url(#md-mt)" />`);
      dims.push(so(xT, yT - 7, (sR === 'do' ? '' : '≈') + Math.round(v.rong), 'st-thuong', () => pr.soVat(v.id, 'rong')));
    }
    if (!m.hetTran) doCao(diem ? xT + w / 2 + 3 : x0 + v.rong * k - 4, v.cachSan, (v.cachSan ? '' : '') + Math.round(v.cachSan), 'st-thuong', () => pr.soVat(v.id, 'cachSan'));
    if (!anDim) {
      const kk = tuDau ? 'cachDau' : 'cachCuoi', s3 = trangThaiVat(v, kk as any);
      moc.push({ x: diem ? (v.cach ?? 0) : (tuDau ? (v.cach ?? 0) : (v.cach ?? 0) + v.rong), chu: (s3 === 'uoc' ? '≈' : '') + Math.round(giaTriVat(p, v, kk as any, !diem)), cls: st(s3), lam: () => pr.soVat(v.id, kk) });
    }
  }
  // Dãy khoảng cách từ góc gốc: vạch trên đường chân tường, số xoay dọc bên dưới, dồn ra khi sát nhau
  const yb = Y(0) + 13;
  let xTruoc = -1e9;
  moc.sort((a, b) => a.x - b.x).forEach(m => {
    const xv = X(m.x);
    const xs = Math.max(xv, xTruoc + 15); xTruoc = xs;
    dims.push(html`<line x1=${xv} y1=${yb - 4} x2=${xv} y2=${yb + 4} class="md-vach" />`);
    if (Math.abs(xs - xv) > 0.5) dims.push(html`<line x1=${xv} y1=${yb + 4} x2=${xs} y2=${yb + 9} class="md-dim" />`);
    dims.push(so(xs, yb + 9 + nuaDai(m.chu), m.chu, m.cls, m.lam, true));
  });
  const ds2 = ds;
  const day = (huong: number) => cuonR.current?.scrollBy({ left: huong * 200, behavior: 'smooth' });
  const Hk = Hv;
  return html`<div class="bang-trong bang-cua bang-rong">
    <div class="bp-dau"><b>Mặt đứng tường ${tenTuong(p, iT)} · ${p.ten}</b><button class="nut-x" onClick=${pr.onDong}>✕</button></div>
    <div class="dieu-huong"><button onClick=${() => pr.setI((iT - 1 + n) % n)}>‹</button><button class="hang-chinh rong" onClick=${lanLuot}>📏 Đo lần lượt tường này</button><button onClick=${() => pr.setI((iT + 1) % n)}>›</button></div>
    <div class="hang-chip boc">${NHOM.map(g => html`<button class=${'chip-nut' + (nhom === g ? ' chon-dac' : '')} onClick=${() => { setNhom(g); setMon(null); }}>${BIEU_NHOM[g]} ${TEN_NHOM[g]}</button>`)}</div>
    <div class="hang-cuon">
      <div class="hang-chip" ref=${cuonR}>${ds2.length ? ds2.map(m => html`<button class=${'chip-nut' + (mon === m.k ? ' chon' : '')} onClick=${() => setMon(mon === m.k ? null : m.k)}><i class=${'cham-mau n-' + m.nhom}></i>${m.ten}</button>`) : html`<span class="mo nho">Nhóm này không có món gắn tường.</span>`}</div>
      ${ds2.length > 3 && html`<button class="cuon-nut" onClick=${() => day(1)}>›</button>`}
    </div>
    <div class="hang-op"><span class="nho">Đo vị trí vật từ <button class=${'chip-nho1' + (tuDau ? ' chon' : '')} onClick=${() => setTuDau(true)}>góc ${gA}</button><button class=${'chip-nho1' + (!tuDau ? ' chon' : '')} onClick=${() => setTuDau(false)}>góc ${gB}</button></span>
      <button class=${'chip-nho1' + (anDim ? '' : ' chon')} onClick=${() => setAnDim(!anDim)}>${anDim ? 'Hiện DIM' : 'Ẩn DIM'}</button></div>
    <p class="mo nho">${mon ? `Chạm lên tường để đặt ${MON[mon].ten.toLowerCase()}` : 'Chọn món ở trên rồi chạm lên tường để đặt'} · chạm SỐ để sửa · chạm vật để xem đủ số</p>
    <svg viewBox=${`0 0 ${Wv} ${Hk}`} class="hinh-md">
      <defs><marker id="md-mt" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z" class="md-dau-mui" /></marker></defs>
      <text x=${X(0)} y=${pad - 10} text-anchor="middle" class="md-goc">${gA}</text>
      <text x=${X(L)} y=${pad - 10} text-anchor="middle" class="md-goc">${gB}</text>
      <rect x=${pad} y=${Y(C)} width=${L * k} height=${C * k} class=${'md-tuong' + (mon ? ' dat' : '')} style=${t.mau ? { fill: t.mau } : undefined} onClick=${chamTuong} />
      <rect x=${X(0) - (tuDau ? 0 : 5)} y=${Y(C)} width="5" height=${C * k} class="md-cat" />
      ${hinh}
      ${!anDim && muiTen}
      <line x1=${pad - 16} y1=${Y(0)} x2=${pad - 16} y2=${Y(C)} class="md-dim dam" marker-start="url(#md-mt)" marker-end="url(#md-mt)" />
      <text transform=${`translate(${pad - 21} ${(Y(0) + Y(C)) / 2}) rotate(-90)`} text-anchor="middle" class="md-chu dam">trần ${C}</text>
      <line x1=${pad} y1=${yb} x2=${pad + L * k} y2=${yb} class="md-dim" />
      <circle cx=${X(0)} cy=${yb} r="3.5" class="md-goc-cham" />
      ${dims}
      <line x1=${pad} y1=${Hk - 12} x2=${pad + L * k} y2=${Hk - 12} class="md-dim dam" marker-start="url(#md-mt)" marker-end="url(#md-mt)" />
      <text x=${pad + L * k / 2} y=${Hk - 16} text-anchor="middle" class="md-chu dam">${t.daDo ? '' : '≈'}${Math.round(L)}</text>
    </svg>
    <div class="dong-mau"><span>Màu tường này</span><input type="color" value=${t.mau || '#efe9df'} onChange=${(e: any) => pr.sua((_, ph) => { ph.tuong[iT].mau = e.target.value; })} />
      <input type="text" placeholder="Ghi chú màu (VD: Sơn Dulux 30YY 72/038)" value=${t.ghiMau || ''} onChange=${(e: any) => pr.sua((_, ph) => { ph.tuong[iT].ghiMau = e.target.value.trim() || undefined; })} />
      ${t.mau && html`<button class="nut-x" title="Bỏ màu" onClick=${() => pr.sua((_, ph) => { delete ph.tuong[iT].mau; })}>✕</button>`}</div>
    <button class="hang" onClick=${pr.onDinhKem}>📎 Ảnh / ghi chú / ghi âm của tường này</button>
  </div>`;
}
