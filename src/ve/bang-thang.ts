// Bảng sửa cầu thang (kiểu, lan can, kích thước vế, hướng) và bảng mặt cắt gầm.
import { html } from 'htm/preact';
import { useRef, useState } from 'preact/hooks';
import { hinhPhong } from './banve.ts';
import { khungVat } from './vat.ts';
import type { Phong, Vat } from './mohinh.ts';
import { apThang, BAC_CHUAN, hinhThang, HUONG_GOC, layNghi, layThang, matCat, soBac, type KieuNghi, type KhoaMc, type MatCat, type Thang } from './thang.ts';
import type { Diem } from './mohinh.ts';

interface PropsThang {
  p: Phong; vt: Vat;
  suaV: (id: string, f: (v: Vat, p: Phong) => void) => void;
  onMatCat: () => void;
  onXoa: () => void;
  onXong: () => void;
}

const nut = (chon: boolean, ten: any, lam: () => void, cls = 'o-chon') => html`<button class=${cls + (chon ? ' chon' : '')} onClick=${lam}>${ten}</button>`;

export function BangThang({ p, vt, suaV, onMatCat, onXoa, onXong }: PropsThang) {
  const t = layThang(vt);
  const h = hinhThang(t, vt.rong / 2, vt.sau / 2, p.caoTran);
  // daDo: đánh dấu số kích thước vừa nhập là số đo thật (để Đo lần lượt không hỏi lại)
  const doi = (f: (t: Thang) => void, daDo?: string) => suaV(vt.id, x => { const t2: Thang = JSON.parse(JSON.stringify(layThang(x))); f(t2); apThang(x, t2); if (daDo) x.daDo = [...new Set([...(x.daDo || []), daDo])]; });
  const o = (nhan: string, k: keyof Thang) => html`<label class="dong-nhap doc"><span>${nhan}</span><input type="number" value=${t[k] as number} onChange=${(e: any) => { const v = Math.max(0, Math.round(+e.target.value || 0)); doi(t2 => { (t2 as any)[k] = v; }, k as string); }} /></label>`;
  const g = vt.goc || 0;
  return html`<div class="bang-trong bang-cua">
    <div class="bp-dau"><b>Cầu thang · ${p.ten}</b><button class="nut-x" onClick=${onXong}>✕</button></div>
    <div class="luoi-chon c4">${nut(t.kieu === 'thang', '1 vế thẳng', () => doi(t2 => { t2.kieu = 'thang'; }))}${nut(t.kieu === 'U' || t.kieu === 'L', '2 vế', () => doi(t2 => { t2.kieu = 'U'; delete t2.nghi; if (t2.d1 < 2000) t2.d1 = 3460; }))}${nut(t.kieu === 'U3', '3 vế', () => doi(t2 => { t2.kieu = 'U3'; delete t2.nghi; if (t2.d1 < 2400) t2.d1 = 3000; if (t2.d2 < t2.r1 * 2 + 600) t2.d2 = t2.r1 * 2 + 1000; }))}${nut(t.kieu === 'xoan', 'Xoắn ốc', () => doi(t2 => { t2.kieu = 'xoan'; if (t2.d1 < 1200 || t2.d1 > 2600) t2.d1 = 1600; }))}</div>
    ${(t.kieu === 'U' || t.kieu === 'L') && html`<div class="luoi-chon c2">${nut(t.kieu === 'U', '2 vế song song', () => doi(t2 => { t2.kieu = 'U'; delete t2.nghi; }))}${nut(t.kieu === 'L', '2 vế vuông góc', () => doi(t2 => { t2.kieu = 'L'; delete t2.nghi; }))}</div>`}
    ${(t.kieu === 'U' || t.kieu === 'L' || t.kieu === 'U3') && html`<div class="nhan">Chiếu nghỉ${t.kieu === 'U3' ? ' (2 ô vuông cạnh = rộng vế)' : ''}:</div>
      <div class=${'luoi-chon ' + (t.kieu === 'U' ? 'c4' : 'c3')}>${(t.kieu === 'U' ? [['chuNhat', 'Chữ nhật'], ['vuong', 'Vuông'], ['cheo', 'Chéo ½ vuông'], ['quat', 'Xòe quạt 3 bậc']] : [['vuong', 'Vuông'], ['cheo', 'Chéo ½ vuông'], ['quat', 'Xòe quạt 3 bậc']]).map(([k, ten]) => nut(layNghi(t) === k, ten, () => doi(t2 => { t2.nghi = k as KieuNghi; })))}</div>`}
    <div class="nhan">Lan can (chỉ phía hở, mép sát tường không làm):</div>
    <div class="luoi-chon c3">${nut(t.lanCan === 'kinh', 'Kính + tay vịn', () => doi(t2 => { t2.lanCan = 'kinh'; }))}${nut(t.lanCan === 'song', 'Song đứng', () => doi(t2 => { t2.lanCan = 'song'; }))}${nut(t.lanCan === 'khong', 'Không lan can', () => doi(t2 => { t2.lanCan = 'khong'; }))}</div>
    ${t.kieu === 'thang' && html`<div class="luoi2">${o('Rộng', 'r1')}${o('Dài', 'd1')}</div>`}
    ${t.kieu === 'U3' && html`<div class="luoi2">${o('Rộng vế', 'r1')}${o('Dài tổng', 'd1')}${o('Rộng tổng', 'd2')}</div>`}
    ${t.kieu === 'xoan' && html`<div class="luoi2">${o('Đường kính', 'd1')}</div>`}
    ${t.kieu === 'L' && html`<div class="luoi2">${o('Rộng vế 1', 'r1')}${o('Rộng vế 2', 'r2')}${o('Dài tổng (theo vế 1)', 'd1')}${o('Rộng tổng (theo vế 2)', 'd2')}</div>`}
    ${t.kieu === 'U' && html`<div class="luoi2">${o('Rộng vế 1', 'r1')}${o('Rộng vế 2', 'r2')}${o('Dài tổng', 'd1')}<label class="dong-nhap doc"><span>Rộng tổng (2 vế + khe)</span><input type="number" value=${t.r1 + t.r2 + t.khe} onChange=${(e: any) => { const v = Math.round(+e.target.value || 0); doi(t2 => { t2.khe = Math.max(0, v - t2.r1 - t2.r2); }, 'khe'); }} /></label>${o('Khe giữa 2 vế', 'khe')}</div>`}
    <div class="nhan">Số bậc 1 tầng (luôn lẻ, tối thiểu 17):</div>
    <div class="luoi-chon c6">${nut(!t.soBac, `Tự (${soBac(p.caoTran)})`, () => doi(t2 => { delete t2.soBac; }))}${BAC_CHUAN.map(n => nut(t.soBac === n, String(n), () => doi(t2 => { t2.soBac = n; })))}</div>
    <p class="mo nho">Ước tính (theo cao trần ${p.caoTran}): ${h.bac} bậc · cao bậc ≈${Math.round(h.caoBac)} · sâu bậc ≈${Math.round(h.sauBac)}. Số làm tủ gầm: đo ở ✂ Mặt cắt gầm.</p>
    ${t.kieu !== 'xoan' && html`<button class="hang" onClick=${onMatCat}>✂ Mặt cắt gầm — số làm tủ gầm thang</button>`}
    <div class="hang-huong">
      <button onClick=${() => suaV(vt.id, x => { x.goc = ((x.goc || 0) + 270) % 360; })}>⟲ 90°</button>
      ${Object.entries(HUONG_GOC).map(([k, v]) => html`<button class=${g === v ? 'chon' : ''} onClick=${() => suaV(vt.id, x => { x.goc = v; })}>${k}</button>`)}
      <button onClick=${() => suaV(vt.id, x => { x.goc = ((x.goc || 0) + 90) % 360; })}>⟳ 90°</button>
      ${t.kieu !== 'thang' && html`<button class=${t.rePhai ? 'chon' : ''} onClick=${() => doi(t2 => { t2.rePhai = !t2.rePhai; })}>${t.kieu === 'xoan' ? (t.rePhai ? 'Quay phải' : 'Quay trái') : t.rePhai ? 'Rẽ phải' : 'Rẽ trái'}</button>`}
    </div>
    <div class="chan-bang"><button class="do-chu" onClick=${onXoa}>🗑 Xoá cầu thang</button><button class="chinh rong" onClick=${onXong}>Xong</button></div>
    <p class="mo nho">Hướng lên ${g}° · trên mặt bằng: kéo tay nắm ↻ để xoay, kéo thang để dời.</p>
  </div>`;
}

interface PropsMatCat {
  p: Phong; vt: Vat; i: number | null;
  suaV: (id: string, f: (v: Vat, p: Phong) => void) => void;
  setBan: (b: any) => void;
  onChonVe: (i: number | null) => void;
  onNhac: (s: string) => void;
  onAnh?: () => void;
  onXong: () => void;
}

/** Khoảng cách từ mép bậc đầu vế i, nhìn ngược chiều đi lên, tới tường gần nhất (mm). */
function bacDauToiTuong(p: Phong, vt: Vat, i: number): number | null {
  const H = hinhPhong(p);
  const k = khungVat(H.tuong, vt); if (!k) return null;
  const h = hinhThang(layThang(vt), k.hr, k.hs, p.caoTran);
  const ve = h.ve[i]; if (!ve) return null;
  const the = (a: number, b: number): Diem => [k.tam[0] + k.u[0] * a + k.v[0] * b, k.tam[1] + k.u[1] * a + k.v[1] * b];
  const g = the(ve.goc[0] + ve.ngang[0] * ve.rong / 2, ve.goc[1] + ve.ngang[1] * ve.rong / 2);
  const o = the(0, 0), d1 = the(-ve.huong[0], -ve.huong[1]);
  const dx = d1[0] - o[0], dy = d1[1] - o[1];
  let best: number | null = null;
  for (const tw of H.tuong) {
    const ex = tw.b[0] - tw.a[0], ey = tw.b[1] - tw.a[1], den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((tw.a[0] - g[0]) * ey - (tw.a[1] - g[1]) * ex) / den, s2 = ((tw.a[0] - g[0]) * dy - (tw.a[1] - g[1]) * dx) / den;
    if (t > -1 && s2 >= -0.001 && s2 <= 1.001 && (best === null || t < best)) best = t;
  }
  return best === null ? null : Math.max(0, best);
}

/** Chiều cao gầm (trên − dưới của biên dạng) tại hoành độ x. */
function caoTaiX(diem: Diem[], x: number) {
  const ys: number[] = [];
  diem.forEach((a, k) => { const b = diem[(k + 1) % diem.length]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) ys.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); else if (a[0] === x) ys.push(a[1]); });
  return ys.length ? Math.max(...ys) - Math.min(...ys) : 0;
}

type CheDo = null | 'keo' | 'them' | 'bot' | 've';

/** Mặt cắt gầm: danh sách vế, rồi hình cắt một vế với các cạnh chạm để nhập, sửa biên dạng. */
export function BangMatCat({ p, vt, i, suaV, setBan, onChonVe, onNhac, onAnh, onXong }: PropsMatCat) {
  const [cheDo, setCheDo] = useState<CheDo>(null);
  const [nhap2, setNhap2] = useState<Diem[]>([]);
  const keo = useRef<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const t = layThang(vt);
  const h = hinhThang(t, vt.rong / 2, vt.sau / 2, p.caoTran);
  const tenVe = (k: number) => h.ve.length > 1 ? `Vế ${k + 1}` : 'Thang';
  const so = (v: number, da: boolean) => `${Math.round(v)}${da ? '' : '≈'}`;
  const tom = (k: number) => matCat(p, vt, k).canh.map(c => `${c.ten} ${so(c.dai, c.da)}`).join(' · ');
  if (i === null) return html`<div class="bang-trong bang-cua">
    <div class="bp-dau"><b>✂ Mặt cắt gầm · cầu thang<br />${p.ten}</b><button class="nut-x" onClick=${onXong}>✕</button></div>
    <p class="mo nho">Mỗi vế 1 mặt cắt qua TIM vế (đường MC đỏ trên mặt bằng; chiếu nghỉ thuộc vế trước). Đo các CẠNH khoảng gầm để làm tủ: mặt cắt là số sản xuất.</p>
    ${h.ve.map((_, k) => html`<button class="hang" onClick=${() => onChonVe(k)}>⟋ MC${k + 1} · ${tenVe(k)}</button><div class="tk-dong nho"><span>${tom(k)}</span></div>`)}
    <div class="chan-bang"><button onClick=${onXong}>‹ Cầu thang</button><button class="chinh rong" onClick=${onXong}>Xong</button></div>
  </div>`;
  const m = matCat(p, vt, i);
  const datMc = (f: (mc: MatCat) => void) => suaV(vt.id, x => {
    const t2: Thang = JSON.parse(JSON.stringify(layThang(x)));
    t2.mc = t2.mc || [];
    t2.mc[i] = t2.mc[i] || {};
    f(t2.mc[i]);
    // Đo đáy của thang thẳng (không biên dạng tay) thì chiều dài thang trên mặt bằng theo
    if (t2.kieu === 'thang' && t2.mc[i].day !== undefined && !t2.mc[i].bien) t2.d1 = Math.round(t2.mc[i].day! + m.x0);
    apThang(x, t2);
  });
  const datBien = (f: (b: Diem[]) => Diem[]) => datMc(mc => { mc.bien = f((mc.bien && mc.bien.length >= 3 ? mc.bien : m.diem).map(q => [Math.round(q[0]), Math.round(q[1])] as Diem)); });
  // Nhập độ dài một cạnh
  const nhapCanh = (j: number, lanLuot = false) => {
    const c = m.canh[j];
    setBan({
      tieuDe: `MC${i + 1} · ${c.ten}`, phu: `${tenVe(i)} · hiện ${Math.round(c.dai)}`,
      xong: (v: number) => {
        if (c.k) datMc(mc => { mc[c.k as KhoaMc] = v; });
        else datBien(b => { const a = b[c.a], q = b[c.b], l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1; b[c.b] = [Math.round(a[0] + (q[0] - a[0]) * v / l), Math.round(a[1] + (q[1] - a[1]) * v / l)]; return b; });
        if (lanLuot && j + 1 < m.canh.length) nhapCanh(j + 1, true); else setBan(null);
      },
      ke: () => { if (j + 1 < m.canh.length) nhapCanh(j + 1, lanLuot); else setBan(null); },
    });
  };
  // Khung vẽ
  const Wv = 380, Hv = 240, pad = 24;
  const xs = [...m.diem.map(q => q[0]), 0, m.ve.dai + m.sauNghi], ys = [...m.diem.map(q => q[1]), p.caoTran, 0];
  const minX = Math.min(...xs), maxX = Math.max(...xs), maxY = Math.max(...ys);
  const k = Math.min((Wv - pad * 2) / (maxX - minX || 1), (Hv - pad * 2) / (maxY || 1));
  const X = (x: number) => { const v = pad + (x - minX) * k; return m.lat ? Wv - v : v; }, Y = (y: number) => Hv - pad - y * k;
  const veMm = (e: PointerEvent): Diem => {
    const el = svg.current!, pt = el.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const q = pt.matrixTransform(el.getScreenCTM()!.inverse());
    const sx = m.lat ? Wv - q.x : q.x;
    return [Math.round(((sx - pad) / k + minX) / 10) * 10, Math.max(0, Math.round(((Hv - pad - q.y) / k) / 10) * 10)];
  };
  // Bậc thang + chiếu nghỉ (hình mờ phía trên gầm)
  const bac: string[] = [`${X(0)},${Y(m.caoDau)}`];
  for (let b = 0; b < m.bac; b++) { const y = m.caoDau + (b + 1) * m.caoBac; bac.push(`${X(b * m.sauBac)},${Y(y)}`, `${X((b + 1) * m.sauBac)},${Y(y)}`); }
  const yTop = m.coNghi ? m.caoNghi : m.caoDau + m.bac * m.caoBac;
  if (m.coNghi) bac.push(`${X(m.ve.dai)},${Y(yTop)}`, `${X(m.ve.dai + m.sauNghi)},${Y(yTop)}`, `${X(m.ve.dai + m.sauNghi)},${Y(m.yDayNghi)}`);
  const kt = bacDauToiTuong(p, vt, i);
  const lbl = (j: number) => {
    const c = m.canh[j], a = m.diem[c.a], b = m.diem[c.b];
    const mx = (X(a[0]) + X(b[0])) / 2, my = (Y(a[1]) + Y(b[1])) / 2;
    const ngang = Math.abs(a[1] - b[1]) < 1, dung = Math.abs(a[0] - b[0]) < 1;
    const lx = mx + (dung ? (X(a[0]) > Wv / 2 ? 44 : -44) : 0), ly = my + (ngang ? (a[1] < 1 ? 13 : -11) : 0);
    const chu = `${c.ten} ${so(c.dai, c.da)}${c.k === 'xien' ? ` ∠${Math.round(m.gocDo)}°` : ''}`;
    const w = chu.length * 5.6 + 10;
    const cx = Math.max(w / 2 + 2, Math.min(Wv - w / 2 - 2, lx));
    return html`<g class=${'mc-so' + (c.da ? ' da' : '')} onClick=${() => { if (cheDo === 'them') { datBien(bb => { const A = bb[c.a], B = bb[c.b]; bb.splice(c.a + 1, 0, [Math.round((A[0] + B[0]) / 2), Math.round((A[1] + B[1]) / 2)]); return bb; }); } else nhapCanh(j); }}><rect x=${cx - w / 2} y=${ly - 9} width=${w} height="18" rx="4" /><text x=${cx} y=${ly + 4} text-anchor="middle">${chu}</text></g>`;
  };
  const chamNen = (e: PointerEvent) => { if (cheDo === 've') setNhap2([...nhap2, veMm(e)]); };
  const diChuot = (e: PointerEvent) => { if (cheDo === 'keo' && keo.current !== null) { const j = keo.current, q = veMm(e); datBien(b => { b[j] = q; return b; }); } };
  const batDauVe = () => { if (cheDo === 've') { if (nhap2.length >= 3) datMc(mc => { mc.bien = nhap2; }); setNhap2([]); setCheDo(null); } else { setNhap2([]); setCheDo('ve'); } };
  const nutCd = (cd: CheDo, ten: string) => html`<button class=${'o-vuong' + (cheDo === cd ? ' chon' : '')} onClick=${() => setCheDo(cheDo === cd ? null : cd)}>${ten}</button>`;
  return html`<div class="bang-trong bang-cua bang-rong">
    <div class="bp-dau"><b>MC${i + 1} · ${tenVe(i)} · ${p.ten}</b><button class="nut-x" onClick=${onXong}>✕</button></div>
    <p class="mo nho">${cheDo === 'keo' ? 'Kéo các chấm đỉnh để sửa biên dạng.' : cheDo === 'them' ? 'Chạm SỐ trên một cạnh để chèn đỉnh giữa cạnh đó.' : cheDo === 'bot' ? 'Chạm một chấm đỉnh để xoá (giữ tối thiểu 3 đỉnh).' : cheDo === 've' ? `Chạm lần lượt các đỉnh biên dạng mới (${nhap2.length} đỉnh) · bấm lại "Vẽ biên dạng mới" để khép.` : 'Chạm SỐ trên cạnh để nhập (đen = đã đo · xám = chưa). Vùng xanh = khoảng gầm. Cạnh chưa đo cuối cùng tự khớp.'}</p>
    <svg ref=${svg} viewBox=${`0 0 ${Wv} ${Hv}`} class=${'hinh-mc' + (cheDo ? ' sua' : '')} onPointerDown=${chamNen} onPointerMove=${diChuot} onPointerUp=${() => { keo.current = null; }} onPointerLeave=${() => { keo.current = null; }}>
      <line x1=${X(minX)} y1=${Y(p.caoTran)} x2=${X(maxX)} y2=${Y(p.caoTran)} class="mc-tran" />
      <text x=${X(minX) + (m.lat ? -4 : 4)} y=${Y(p.caoTran) - 4} class="mc-chu" text-anchor=${m.lat ? 'end' : 'start'}>trần ${p.caoTran}${kt !== null ? ` · bậc đầu → tường ${Math.round(kt)}` : ''}</text>
      <line x1=${X(minX)} y1=${Y(0)} x2=${X(maxX)} y2=${Y(0)} class="mc-san" />
      <polyline points=${bac.join(' ')} class="mc-bac" />
      ${cheDo === 've' ? html`<polyline points=${nhap2.map(q => `${X(q[0])},${Y(q[1])}`).join(' ')} class="mc-gam" />${nhap2.map(q => html`<circle cx=${X(q[0])} cy=${Y(q[1])} r="4" class="mc-dinh" />`)}`
      : html`<polygon points=${m.diem.map(q => `${X(q[0])},${Y(q[1])}`).join(' ')} class="mc-gam" />
        ${m.canh.map((_, j) => lbl(j))}
        ${(cheDo === 'keo' || cheDo === 'bot') && m.diem.map((q, j) => html`<circle cx=${X(q[0])} cy=${Y(q[1])} r="6" class="mc-dinh" onPointerDown=${(e: PointerEvent) => { e.stopPropagation(); if (cheDo === 'bot') { if (m.diem.length > 3) datBien(b => { b.splice(j, 1); return b; }); } else { keo.current = j; (e.target as Element).setPointerCapture?.(e.pointerId); } }} />`)}`}
    </svg>
    <div class="tk-dong nho"><span>${tom(i)}</span></div>
    <div class="luoi3">
      <button class="o-vuong chinh-cam" onClick=${() => nhapCanh(0, true)}>📏 Đo lần lượt các cạnh</button>
      <button class="o-vuong" onClick=${onAnh} title="Ghi chú / ảnh">📎</button>
      <button class="o-vuong" onClick=${() => setBan({ tieuDe: 'Cao gầm tại…', phu: 'khoảng cách từ chân gầm (phía thấp), mm', xong: (v: number) => { onNhac(`Cao gầm tại ${Math.round(v)} mm: ${Math.round(caoTaiX(m.diem, Math.min(...m.diem.map(q => q[0])) + v))} mm`); setBan(null); } })}>↕ Cao gầm tại…</button>
    </div>
    <div class="luoi4">
      <button class="o-vuong" disabled=${i <= 0} onClick=${() => { setCheDo(null); onChonVe(i - 1); }}>‹ MC trước</button>
      <button class="o-vuong" disabled=${i >= h.ve.length - 1} onClick=${() => { setCheDo(null); onChonVe(i + 1); }}>MC sau ›</button>
      <button class="o-vuong" onClick=${() => datMc(mc => { mc.lat = !mc.lat; })}>⇄ Lật hướng nhìn</button>
      <button class="o-vuong" onClick=${() => { setCheDo(null); datMc(mc => { delete mc.day; delete mc.cao; delete mc.xien; delete mc.nghi; delete mc.dau; delete mc.bien; }); }}>Về mặc định</button>
      <button class=${'o-vuong' + (cheDo === 've' ? ' chon' : '')} onClick=${batDauVe}>✎ Vẽ biên dạng mới</button>
      ${nutCd('keo', '✥ Kéo đỉnh')}${nutCd('them', '+ Đỉnh')}${nutCd('bot', '− Đỉnh')}
    </div>
    <div class="chan-bang"><button onClick=${() => onChonVe(null)}>‹ Các mặt cắt</button><button class="chinh rong" onClick=${onXong}>Xong</button></div>
  </div>`;
}
