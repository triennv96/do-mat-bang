// Bảng sửa cầu thang (kiểu, lan can, kích thước vế, hướng) và bảng mặt cắt gầm.
import { html } from 'htm/preact';
import type { Phong, Vat } from './mohinh.ts';
import { apThang, caoGamTai, hinhThang, HUONG_GOC, layThang, matCat, soBac, type MatCat, type Thang } from './thang.ts';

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
    <div class="luoi-chon c3">${nut(t.kieu === 'thang', 'Thẳng', () => doi(t2 => { t2.kieu = 'thang'; }))}${nut(t.kieu === 'L', 'Chữ L', () => doi(t2 => { t2.kieu = 'L'; if (t2.d1 < 2000) t2.d1 = 3460; }))}${nut(t.kieu === 'U', 'Chữ U', () => doi(t2 => { t2.kieu = 'U'; if (t2.d1 < 2000) t2.d1 = 3460; }))}</div>
    <div class="nhan">Lan can (chỉ phía hở, mép sát tường không làm):</div>
    <div class="luoi-chon c3">${nut(t.lanCan === 'kinh', 'Kính + tay vịn', () => doi(t2 => { t2.lanCan = 'kinh'; }))}${nut(t.lanCan === 'song', 'Song đứng', () => doi(t2 => { t2.lanCan = 'song'; }))}${nut(t.lanCan === 'khong', 'Không lan can', () => doi(t2 => { t2.lanCan = 'khong'; }))}</div>
    ${t.kieu === 'thang' && html`<div class="luoi2">${o('Rộng', 'r1')}${o('Dài', 'd1')}</div>`}
    ${t.kieu === 'L' && html`<div class="luoi2">${o('Rộng vế 1', 'r1')}${o('Rộng vế 2', 'r2')}${o('Dài tổng (theo vế 1)', 'd1')}${o('Dài tổng (theo vế 2)', 'd2')}</div>`}
    ${t.kieu === 'U' && html`<div class="luoi2">${o('Rộng vế 1', 'r1')}${o('Rộng vế 2', 'r2')}${o('Dài tổng', 'd1')}<label class="dong-nhap doc"><span>Rộng tổng (2 vế + khe)</span><input type="number" value=${t.r1 + t.r2 + t.khe} onChange=${(e: any) => { const v = Math.round(+e.target.value || 0); doi(t2 => { t2.khe = Math.max(0, v - t2.r1 - t2.r2); }, 'khe'); }} /></label>${o('Khe giữa 2 vế', 'khe')}</div>`}
    <p class="mo nho">Ước tính (theo cao trần ${p.caoTran}): ${soBac(p.caoTran)} bậc · cao bậc ≈${Math.round(h.caoBac)} · sâu bậc ≈${Math.round(h.sauBac)}. Số làm tủ gầm: đo ở ✂ Mặt cắt gầm.</p>
    <button class="hang" onClick=${onMatCat}>✂ Mặt cắt gầm — số làm tủ gầm thang</button>
    <div class="hang-huong">
      <button onClick=${() => suaV(vt.id, x => { x.goc = ((x.goc || 0) + 270) % 360; })}>⟲ 90°</button>
      ${Object.entries(HUONG_GOC).map(([k, v]) => html`<button class=${g === v ? 'chon' : ''} onClick=${() => suaV(vt.id, x => { x.goc = v; })}>${k}</button>`)}
      <button onClick=${() => suaV(vt.id, x => { x.goc = ((x.goc || 0) + 90) % 360; })}>⟳ 90°</button>
      ${t.kieu !== 'thang' && html`<button class=${t.rePhai ? 'chon' : ''} onClick=${() => doi(t2 => { t2.rePhai = !t2.rePhai; })}>${t.rePhai ? 'Rẽ phải' : 'Rẽ trái'}</button>`}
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
  onXong: () => void;
}

/** Mặt cắt gầm: danh sách vế, rồi hình cắt một vế với các cạnh chạm để nhập. */
export function BangMatCat({ p, vt, i, suaV, setBan, onChonVe, onNhac, onXong }: PropsMatCat) {
  const t = layThang(vt);
  const h = hinhThang(t, vt.rong / 2, vt.sau / 2, p.caoTran);
  const tenVe = (k: number) => h.ve.length > 1 ? `Vế ${k + 1}` : 'Thang';
  const tom = (k: number) => { const m = matCat(p, vt, k); return `Đáy ${Math.round(m.day)}${m.da.day ? '' : '≈'} · Cao sau ${Math.round(m.cao)}${m.da.cao ? '' : '≈'} · Xiên ${k + 1} ${Math.round(m.xien)}${m.da.xien ? '' : '≈'}`; };
  if (i === null) return html`<div class="bang-trong bang-cua">
    <div class="bp-dau"><b>✂ Mặt cắt gầm · cầu thang<br />${p.ten}</b><button class="nut-x" onClick=${onXong}>✕</button></div>
    <p class="mo nho">Mỗi vế 1 mặt cắt qua TIM vế (chiếu nghỉ thuộc vế trước). Đo các CẠNH khoảng gầm để làm tủ: mặt cắt là số sản xuất — đo xong thì thang trên mặt bằng tự theo (dài vế, chiều cao).</p>
    ${h.ve.map((_, k) => html`<button class="hang" onClick=${() => onChonVe(k)}>⟋ MC${k + 1} · ${tenVe(k)}</button><div class="tk-dong nho"><span>${tom(k)}</span></div>`)}
    <div class="chan-bang"><button onClick=${onXong}>‹ Cầu thang</button><button class="chinh rong" onClick=${onXong}>Xong</button></div>
  </div>`;
  const m = matCat(p, vt, i);
  const datMc = (f: (mc: MatCat) => void) => suaV(vt.id, x => {
    const t2: Thang = JSON.parse(JSON.stringify(layThang(x)));
    t2.mc = t2.mc || [];
    t2.mc[i] = t2.mc[i] || {};
    f(t2.mc[i]);
    // Đo đáy của thang thẳng thì chiều dài thang trên mặt bằng theo
    if (t2.kieu === 'thang' && t2.mc[i].day !== undefined) t2.d1 = Math.round(t2.mc[i].day! + m.sauBac);
    apThang(x, t2);
  });
  const thuTu: (keyof MatCat)[] = ['day', 'cao', 'xien'];
  const ten: Record<string, string> = { day: 'Đáy', cao: 'Cao sau', xien: 'Xiên ' + (i + 1) };
  const nhap = (k: 'day' | 'cao' | 'xien', lanLuot = false) => setBan({
    tieuDe: `MC${i + 1} · ${ten[k]}`, phu: `${tenVe(i)} · hiện ${Math.round(m[k])}`,
    xong: (v: number) => { datMc(mc => { mc[k] = v; }); const j = thuTu.indexOf(k); if (lanLuot && j < 2) nhap(thuTu[j + 1] as any, true); else setBan(null); },
    ke: () => { const j = thuTu.indexOf(k); if (j < 2) nhap(thuTu[j + 1] as any, lanLuot); else setBan(null); },
  });
  // Hình cắt: trục x theo đáy, y lên; khung vẽ 380×230
  const Wv = 380, Hv = 230, pad = 26;
  const tongNgang = m.day + m.sauBac, tongCao = Math.max(m.cao + m.caoBac, p.caoTran - m.caoDau);
  const k = Math.min((Wv - pad * 2) / tongNgang, (Hv - pad * 2) / tongCao);
  const X = (x: number) => { const v = pad + x * k; return m.lat ? Wv - v : v; }, Y = (y: number) => Hv - pad - y * k;
  const bac: string[] = [];
  let x = 0, y = 0;
  bac.push(`${X(0)},${Y(0)}`);
  for (let b = 0; b < m.bac; b++) { y += m.caoBac; bac.push(`${X(x)},${Y(y)}`); x += m.sauBac; bac.push(`${X(x)},${Y(y)}`); }
  const x0 = m.sauBac;  // chân gầm bắt đầu sau bậc đầu
  const tam = [[x0, 0], [x0 + m.day, 0], [x0 + m.day, m.cao]];
  const lbl = (kk: 'day' | 'cao' | 'xien', lx: number, ly: number) => html`<g class=${'mc-so' + (m.da[kk] ? ' da' : '')} onClick=${() => nhap(kk)}><rect x=${lx - 38} y=${ly - 9} width="76" height="18" rx="4" /><text x=${lx} y=${ly + 4} text-anchor="middle">${ten[kk]} ${Math.round(m[kk])}${m.da[kk] ? '' : '≈'}</text></g>`;
  return html`<div class="bang-trong bang-cua bang-rong">
    <div class="bp-dau"><b>MC${i + 1} · ${tenVe(i)} · ${p.ten}</b><button class="nut-x" onClick=${onXong}>✕</button></div>
    <p class="mo nho">Chạm SỐ trên cạnh để nhập (đen = đã đo · xám = chưa). Vùng xanh = khoảng gầm. Cạnh chưa đo cuối cùng tự khớp.</p>
    <svg viewBox=${`0 0 ${Wv} ${Hv}`} class="hinh-mc">
      <line x1=${X(0)} y1=${Y(p.caoTran - m.caoDau)} x2=${X(tongNgang)} y2=${Y(p.caoTran - m.caoDau)} class="mc-tran" />
      <text x=${X(0) + (m.lat ? -4 : 4)} y=${Y(p.caoTran - m.caoDau) - 4} class="mc-chu" text-anchor=${m.lat ? 'end' : 'start'}>trần ${p.caoTran}</text>
      <line x1=${X(0)} y1=${Y(0)} x2=${X(tongNgang)} y2=${Y(0)} class="mc-san" />
      <polygon points=${tam.map(([a, b]) => `${X(a)},${Y(b)}`).join(' ')} class="mc-gam" />
      <polyline points=${bac.join(' ')} class="mc-bac" />
      ${lbl('day', (X(x0) + X(x0 + m.day)) / 2, Y(0) + 12)}
      ${lbl('cao', X(x0 + m.day) + (m.lat ? 42 : -42), (Y(0) + Y(m.cao)) / 2 + 20)}
      ${lbl('xien', (X(x0) + X(x0 + m.day)) / 2 + (m.lat ? 26 : -26), (Y(0) + Y(m.cao)) / 2 - 10)}
      <text x=${(X(x0) + X(x0 + m.day)) / 2 + (m.lat ? -20 : 20)} y=${Y(0) - 8} text-anchor="middle" class="mc-chu">∠${Math.round(m.gocDo)}° · ${m.bac} bậc · cao bậc ${Math.round(m.caoBac)}</text>
    </svg>
    <div class="tk-dong nho"><span>${tom(i)}</span></div>
    <div class="luoi3">
      <button class="o-vuong chinh-cam" onClick=${() => nhap('day', true)}>📏 Đo lần lượt các cạnh</button>
      <button class="o-vuong" onClick=${() => setBan({ tieuDe: 'Cao gầm tại…', phu: 'khoảng cách từ chân gầm (phía thấp), mm', xong: (v: number) => { onNhac(`Cao gầm tại ${Math.round(v)} mm: ${Math.round(caoGamTai(m.day, m.cao, v))} mm`); setBan(null); } })}>↕ Cao gầm tại…</button>
      <button class="o-vuong" onClick=${() => datMc(mc => { mc.lat = !mc.lat; })}>⇄ Lật hướng nhìn</button>
    </div>
    <div class="chan-bang"><button onClick=${() => datMc(mc => { delete mc.day; delete mc.cao; delete mc.xien; })}>Về mặc định</button><button onClick=${() => onChonVe(null)}>‹ Các mặt cắt</button><button class="chinh rong" onClick=${onXong}>Xong</button></div>
  </div>`;
}
