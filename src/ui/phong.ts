import { html } from 'htm/preact';
import { useState } from 'preact/hooks';
import type { HinhPhong, LoaiO, MatHang, O, Phong } from '../core/kieu.ts';
import { dinh, dsTuong, hinhHopLe, loiO } from '../core/hinh.ts';
import { haoHutMacDinh, khoiLuong, laXuongCa, quyCach } from '../core/vattu.ts';
import { spThiCongSan } from '../core/thicong.ts';
import { maMoi } from '../data.ts';
import { fmt } from '../tinh.ts';
import { ChonHang, The, type LocHang } from './chon.ts';
import { Xem3D } from './xem3d.ts';

const TEN_O: Record<LoaiO, string> = { cuaDi: 'Cửa đi', cuaSo: 'Cửa sổ', oTrong: 'Ô trống' };
const MAC_DINH_O: Record<LoaiO, Omit<O, 'id' | 'tuong' | 'loai'>> = {
  cuaDi: { rong: 900, cao: 2100, cachGoc: 300, cachSan: 0 },
  cuaSo: { rong: 1200, cao: 1200, cachGoc: 500, cachSan: 900 },
  oTrong: { rong: 1000, cao: 2200, cachGoc: 300, cachSan: 0 },
};

/** Ô nhập số nguyên mm; để trống thì trả 0. */
export function So({ nhan, v, onV, dv = 'mm', step = 10 }: { nhan: string; v: number; onV: (n: number) => void; dv?: string; step?: number }) {
  return html`<div><label>${nhan}${dv && html` <span class="mo">(${dv})</span>`}</label>
    <input type="number" inputmode="numeric" min="0" step=${step} value=${v || ''}
      onInput=${(e: any) => onV(Math.max(0, Math.round(Number(e.target.value) || 0)))} /></div>`;
}

function MatBang({ p, chon, onChon }: { p: Phong; chon: number | null; onChon: (i: number) => void }) {
  const d = dinh(p.hinh), ts = dsTuong(p.hinh);
  const xs = d.map(q => q[0]), ys = d.map(q => q[1]);
  const W = Math.max(...xs), H = Math.max(...ys), pad = Math.max(W, H) * 0.14 + 300;
  const fs = Math.max(W, H) / 22;
  const op = new Set(p.opTuong?.tuong || []);
  return html`<svg class="mb" viewBox=${`${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}`} role="img" aria-label="Mặt bằng phòng, chạm vào tường để chọn">
    <polygon class=${'vung-san' + (p.san ? ' co' : '')} points=${d.map(q => q.join(',')).join(' ')} />
    ${ts.map(t => {
      const dx = t.b[0] - t.a[0], dy = t.b[1] - t.a[1], L = Math.hypot(dx, dy) || 1;
      const nx = dy / L, ny = -dx / L, mx = (t.a[0] + t.b[0]) / 2 + nx * fs * 1.4, my = (t.a[1] + t.b[1]) / 2 + ny * fs * 1.4;
      const doc = Math.abs(dy) > Math.abs(dx);
      return html`<g key=${t.i} onClick=${() => onChon(t.i)}>
        <line x1=${t.a[0]} y1=${t.a[1]} x2=${t.b[0]} y2=${t.b[1]} stroke="transparent" stroke-width=${fs * 2} />
        <line class=${'tuong' + (chon === t.i ? ' chon' : '') + (op.has(t.i) ? ' op' : '')} vector-effect="non-scaling-stroke" x1=${t.a[0]} y1=${t.a[1]} x2=${t.b[0]} y2=${t.b[1]} />
        ${p.o.filter(o => o.tuong === t.i).map(o => {
          const u0 = o.cachGoc / L, u1 = (o.cachGoc + o.rong) / L;
          return html`<line key=${o.id} class=${'o-' + o.loai} vector-effect="non-scaling-stroke" x1=${t.a[0] + dx * u0} y1=${t.a[1] + dy * u0} x2=${t.a[0] + dx * u1} y2=${t.a[1] + dy * u1} />`;
        })}
        <text class="dai" x=${mx} y=${my} font-size=${fs} text-anchor="middle" dominant-baseline="middle"
          transform=${doc ? `rotate(-90 ${mx} ${my})` : ''}>${fmt(t.dai)}</text>
      </g>`;
    })}
    ${d.map((q, i) => html`<text key=${'c' + i} x=${q[0] + (q[0] > W / 2 ? 1 : -1) * fs * 0.7} y=${q[1] + (q[1] > H / 2 ? 1 : -1) * fs * 0.7} font-size=${fs * 0.85} text-anchor="middle" dominant-baseline="middle">${'ABCDEFGH'[i]}</text>`)}
  </svg>`;
}

export function SuaPhong({ p, ds, sua, xoa }: { p: Phong; ds: MatHang[]; sua: (f: (p: Phong) => void) => void; xoa: () => void }) {
  const [chon, setChon] = useState<number | null>(null);
  const [xem3d, setXem3d] = useState(false);
  const [chonHang, setChonHang] = useState<null | { loc: LocHang; gan: (h: MatHang) => void }>(null);
  const tim = (ma?: string) => ma ? ds.find(h => h.code === ma) : undefined;
  const ts = dsTuong(p.hinh);
  const loiHinh = hinhHopLe(p.hinh);
  const hopOp = tim(p.opTuong?.ma);
  const kl = loiHinh ? null : khoiLuong(p, hopOp ? quyCach(hopOp) : undefined);

  const doiHinh = (f: (h: HinhPhong) => HinhPhong) => {
    const moi = f(p.hinh);
    const doiKieu = moi.kieu !== p.hinh.kieu;
    // Đổi kiểu phòng thì thứ tự tường đổi theo: cửa và tường ốp cũ không còn đúng chỗ
    if (doiKieu && p.o.length && !confirm('Đổi hình phòng sẽ xoá các cửa đã nhập và đặt lại ốp cho mọi tường. Tiếp tục?')) return;
    sua(x => {
      x.hinh = moi;
      if (doiKieu) {
        x.o = [];
        if (x.opTuong) x.opTuong.tuong = dsTuong(moi).map(t => t.i);
        setChon(null);
      }
    });
  };
  const themO = (loai: LoaiO) => {
    const t = chon ?? 0;
    sua(x => { x.o.push({ id: maMoi(), tuong: t, loai, ...MAC_DINH_O[loai] }); });
  };
  const mo = (loc: LocHang, gan: (h: MatHang) => void) => setChonHang({ loc, gan });

  const h = p.hinh;
  return html`<div class="luoi2">
    <div class="the">
      <div class="muc-hd"><h2>Kích thước</h2><button class="xoa" onClick=${xoa}>Xoá phòng</button></div>
      <div class="hai">
        <div><label>Tên phòng</label><input value=${p.ten} onInput=${(e: any) => sua(x => { x.ten = e.target.value; })} /></div>
        <${So} nhan="Cao trần" v=${p.caoTran} onV=${(n: number) => sua(x => { x.caoTran = n; })} />
      </div>
      <label>Hình phòng</label>
      <div class="chip-hang">
        <button class=${'chip' + (h.kieu === 'chuNhat' ? ' on' : '')} onClick=${() => doiHinh(o => ({ kieu: 'chuNhat', dai: o.dai, rong: o.rong }))}>Chữ nhật</button>
        <button class=${'chip' + (h.kieu === 'chuL' ? ' on' : '')} onClick=${() => doiHinh(o => ({ kieu: 'chuL', dai: o.dai, rong: o.rong, catDai: Math.round(o.dai / 3), catRong: Math.round(o.rong / 3) }))}>Chữ L</button>
      </div>
      <div class="hai">
        <${So} nhan="Dài (ngang)" v=${h.dai} onV=${(n: number) => doiHinh(o => ({ ...o, dai: n }))} />
        <${So} nhan="Rộng (dọc)" v=${h.rong} onV=${(n: number) => doiHinh(o => ({ ...o, rong: n }))} />
        ${h.kieu === 'chuL' && html`
          <${So} nhan="Góc khuyết: dài" v=${h.catDai} onV=${(n: number) => doiHinh(o => ({ ...o, catDai: n }) as HinhPhong)} />
          <${So} nhan="Góc khuyết: rộng" v=${h.catRong} onV=${(n: number) => doiHinh(o => ({ ...o, catRong: n }) as HinhPhong)} />`}
      </div>
      ${loiHinh ? html`<div class="ghi loi">${loiHinh}</div>` : html`
        <div style="margin-top:12px"><${MatBang} p=${p} chon=${chon} onChon=${setChon} /></div>
        <div class="muc-hd" style="align-items:center"><div class="mo nho">Chạm vào một tường để chọn, rồi thêm cửa. Nét nâu là tường có ốp.</div>
          <button class="phu" style="flex:none" onClick=${() => setXem3d(true)}>Xem 3D</button></div>`}
      ${xem3d && !loiHinh && html`<${Xem3D} p=${p} tim=${tim} onDong=${() => setXem3d(false)} />`}

      <h3>Cửa và ô trống ${chon != null && ts[chon] && html`<span class="mo">· đang chọn tường ${ts[chon].ten}</span>`}</h3>
      <div class="chip-hang">${(Object.keys(TEN_O) as LoaiO[]).map(l => html`<button class="phu" onClick=${() => themO(l)} disabled=${!!loiHinh}>+ ${TEN_O[l]}</button>`)}</div>
      ${p.o.map((o, k) => {
        const loi = loiO(o, p);
        const doiO = (f: (o: O) => void) => sua(x => f(x.o[k]));
        return html`<div key=${o.id} style="border-top:1px solid var(--line);margin-top:10px;padding-top:6px">
          <div class="muc-hd"><b>${TEN_O[o.loai]}</b><button class="nhe" onClick=${() => sua(x => { x.o.splice(k, 1); })}>Xoá</button></div>
          <div class="ba">
            <div><label>Tường</label><select value=${o.tuong} onChange=${(e: any) => doiO(x => { x.tuong = +e.target.value; })}>${ts.map(t => html`<option value=${t.i}>${t.ten} (${fmt(t.dai)})</option>`)}</select></div>
            <${So} nhan="Rộng" v=${o.rong} onV=${(n: number) => doiO(x => { x.rong = n; })} />
            <${So} nhan="Cao" v=${o.cao} onV=${(n: number) => doiO(x => { x.cao = n; })} />
            <${So} nhan=${'Cách góc ' + (ts[o.tuong]?.ten[0] || '')} v=${o.cachGoc} onV=${(n: number) => doiO(x => { x.cachGoc = n; })} />
            ${o.loai === 'cuaSo' && html`<${So} nhan="Cách sàn" v=${o.cachSan} onV=${(n: number) => doiO(x => { x.cachSan = n; })} />`}
          </div>
          ${loi && html`<div class="ghi loi">${loi}</div>`}
        </div>`;
      })}
    </div>

    <div class="the">
      <h2>Vật tư hoàn thiện</h2>
      ${kl && html`<div class="so">
        <div><b>${fmt(kl.sanM2, 2)}</b><span>m² sàn</span></div>
        <div><b>${fmt(kl.chuViM, 2)}</b><span>m chu vi</span></div>
        <div><b>${fmt(kl.phaoM, 2)}</b><span>m phào (trừ cửa)</span></div>
        <div><b>${fmt(kl.tuongM2, 2)}</b><span>m² tường tới trần</span></div>
      </div>`}

      <h3>Sàn</h3>
      ${p.san ? html`<div class="dong"><${The} h=${tim(p.san.ma) || { muc: 'san', code: p.san.ma }} ghiChu=${spThiCongSan(tim(p.san.ma)) ? (laXuongCa(tim(p.san.ma)) ? 'Lát xương cá' : 'Lát thường') : 'Không nhận ra dòng sàn'} /></div>
        <div class="ba">
          <${So} nhan="Hao hụt" dv="%" step=${1} v=${p.san.haoHut} onV=${(n: number) => sua(x => { x.san!.haoHut = n; })} />
          ${spThiCongSan(tim(p.san.ma)) === 'Sàn LVT' && html`<div><label>Keo dán (LVT)</label><select value=${p.san.keo || ''} onChange=${(e: any) => sua(x => { x.san!.keo = e.target.value || undefined; })}>
            <option value="">Không tính keo</option><option value="min">Sàn phụ mịn</option><option value="giap">Sàn phụ giáp</option></select></div>`}
        </div>
        <div class="hang-nut"><button class="phu" onClick=${() => mo({ muc: 'san', tieuDe: 'Chọn mã sàn' }, h => sua(x => { x.san = { ma: h.code, haoHut: haoHutMacDinh(h) }; }))}>Đổi mã</button>
          <button class="xoa" onClick=${() => sua(x => { delete x.san; })}>Bỏ sàn</button></div>`
      : html`<button class="phu" onClick=${() => mo({ muc: 'san', tieuDe: 'Chọn mã sàn' }, h => sua(x => { x.san = { ma: h.code, haoHut: haoHutMacDinh(h) }; }))}>+ Chọn sàn</button>`}

      <h3>Phào chân tường</h3>
      ${p.phao ? html`<div class="dong"><${The} h=${tim(p.phao.ma) || { muc: 'pk', code: p.phao.ma }} /></div>
        <div class="ba"><${So} nhan="Hao hụt" dv="%" step=${1} v=${p.phao.haoHut} onV=${(n: number) => sua(x => { x.phao!.haoHut = n; })} /></div>
        <div class="hang-nut"><button class="phu" onClick=${() => mo({ muc: 'pk', dong: /phào chân tường/i, tieuDe: 'Chọn phào chân tường' }, h => sua(x => { x.phao = { ma: h.code, haoHut: 5 }; }))}>Đổi mã</button>
          <button class="xoa" onClick=${() => sua(x => { delete x.phao; })}>Bỏ phào</button></div>`
      : html`<button class="phu" onClick=${() => mo({ muc: 'pk', dong: /phào chân tường/i, tieuDe: 'Chọn phào chân tường' }, h => sua(x => { x.phao = { ma: h.code, haoHut: 5 }; }))}>+ Chọn phào</button>`}

      <h3>Ốp tường</h3>
      ${p.opTuong ? html`<div class="dong"><${The} h=${hopOp || { muc: 'tuong', code: p.opTuong.ma }} /></div>
        <div class="hai"><${So} nhan="Cao ốp" v=${p.opTuong.cao} onV=${(n: number) => sua(x => { x.opTuong!.cao = n; })} />
          <div><label>Nhanh</label><div class="chip-hang">${[900, 1200, p.caoTran].map(c => html`<button class=${'chip' + (p.opTuong!.cao === c ? ' on' : '')} onClick=${() => sua(x => { x.opTuong!.cao = c; })}>${c === p.caoTran ? 'Tới trần' : c}</button>`)}</div></div></div>
        <label>Tường ốp</label>
        <div class="chip-hang">${ts.map(t => html`<button class=${'chip' + (p.opTuong!.tuong.includes(t.i) ? ' on' : '')} onClick=${() => sua(x => {
          const a = x.opTuong!.tuong; const k = a.indexOf(t.i);
          if (k >= 0) a.splice(k, 1); else a.push(t.i);
          a.sort((m, n) => m - n);
        })}>${t.ten}</button>`)}</div>
        ${p.opTuong.cao > p.caoTran && html`<div class="ghi canh">Cao ốp lớn hơn cao trần.</div>`}
        ${kl && kl.opTuong.length > 0 && html`<table style="margin-top:8px"><thead><tr><th>Tường</th><th class="s">Dài</th><th class="s">m² ốp</th><th class="s">Số tấm</th></tr></thead><tbody>
          ${kl.opTuong.map(t => html`<tr><td>${t.ten}</td><td class="s">${fmt(t.dai)}</td><td class="s">${fmt(t.m2, 2)}</td><td class="s">${fmt(t.tam)}</td></tr>`)}
        </tbody></table><div class="mo nho">Tấm dựng đứng, xếp riêng từng tường, chưa tính tận dụng đầu thừa. m² ốp đã trừ cửa.</div>`}
        <div class="hang-nut"><button class="phu" onClick=${() => mo({ muc: 'tuong', tieuDe: 'Chọn tấm ốp tường' }, h => sua(x => { x.opTuong!.ma = h.code; }))}>Đổi mã</button>
          <button class="xoa" onClick=${() => sua(x => { delete x.opTuong; })}>Bỏ ốp tường</button></div>`
      : html`<button class="phu" onClick=${() => mo({ muc: 'tuong', tieuDe: 'Chọn tấm ốp tường' }, h => sua(x => { x.opTuong = { ma: h.code, cao: x.caoTran, tuong: dsTuong(x.hinh).map(t => t.i) }; }))}>+ Chọn tấm ốp</button>`}

      <h3>Ốp trần</h3>
      ${p.opTran ? html`<div class="dong"><${The} h=${tim(p.opTran.ma) || { muc: 'tuong', code: p.opTran.ma }} /></div>
        <div class="ba"><${So} nhan="Hao hụt" dv="%" step=${1} v=${p.opTran.haoHut} onV=${(n: number) => sua(x => { x.opTran!.haoHut = n; })} /></div>
        <div class="mo nho">Trần tính theo m² sàn cộng hao hụt, chưa xếp tấm.</div>
        <div class="hang-nut"><button class="xoa" onClick=${() => sua(x => { delete x.opTran; })}>Bỏ ốp trần</button></div>`
      : html`<button class="phu" onClick=${() => mo({ muc: 'tuong', tieuDe: 'Chọn tấm ốp trần' }, h => sua(x => { x.opTran = { ma: h.code, haoHut: 10 }; }))}>+ Chọn tấm ốp trần</button>`}
    </div>
    ${chonHang && html`<${ChonHang} ds=${ds} loc=${chonHang.loc} onDong=${() => setChonHang(null)} onChon=${(h: MatHang) => { chonHang.gan(h); setChonHang(null); }} />`}
  </div>`;
}
