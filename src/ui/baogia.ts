import { html } from 'htm/preact';
import type { CongTrinh } from '../core/kieu.ts';
import { docSoTien } from '../core/so.ts';
import { CFG, NGUON_GIA, fmt, tenLoai, type KetQua } from '../tinh.ts';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const ngay = (d = new Date()) => [d.getDate(), d.getMonth() + 1].map(n => String(n).padStart(2, '0')).join('/') + '/' + d.getFullYear();

/** Dựng tờ báo giá A4 (chỉ dòng có giá). Dòng chưa có giá không in, đã chặn ở màn hình. */
export function veBanIn(ct: CongTrinh, kq: KetQua): string {
  const v = ct.viTri;
  const diaDiem = [v?.xa, v?.tinh].filter(Boolean).join(', ');
  const info = [['Khách hàng', ct.khach], ['Công trình', ct.ten], ['Địa điểm', diaDiem],
    ['Khoảng cách từ nhà máy', kq.km != null ? `Khoảng ${fmt(kq.km, 1)} km đường chim bay (vùng ${kq.vung})` : '']].filter(r => r[1]);
  let stt = 0;
  const vt = kq.vatTu.filter(d => d.thanhTien != null).map(d => `<tr><td class="c">${++stt}</td><td>${d.idThem ? esc(d.hang ? d.ma : d.ten) : esc(tenLoai[d.loai]) + ': ' + esc(d.ma)}<div style="font-size:10.5px">${esc([d.hang?.line, d.hang?.color || d.hang?.design, d.hang?.colorGroup, d.hang?.size].filter(Boolean).join(' · '))}${d.dvtGia !== d.dvt ? ` · ${fmt(d.soLuong)} ${esc(d.dvt)}` : ''}</div></td><td class="c">${esc(d.dvtGia)}</td><td class="s">${fmt(d.klGia, 2)}</td><td class="s">${fmt(d.donGia!)}</td><td class="s">${fmt(d.thanhTien!)}</td></tr>`).join('');
  stt = 0;
  const tc = kq.thiCong.map(d => `<tr><td class="c">${++stt}</td><td>${esc(d.sp)}: ${esc(d.hm)}${d.ghiChu ? `<div style="font-size:10.5px;font-style:italic">${esc(d.ghiChu)}</div>` : ''}</td><td class="c">${esc(d.dvt)}</td><td class="s">${fmt(d.sl, 2)}</td><td class="s">${fmt(d.dg)}</td><td class="s">${fmt(d.tt)}</td></tr>`).join('');
  const dau = '<tr><th style="width:30px">STT</th><th>Hạng mục</th><th style="width:44px">ĐVT</th><th style="width:70px">Khối lượng</th><th style="width:86px">Đơn giá</th><th style="width:100px">Thành tiền</th></tr>';
  const tong = kq.tongVT + kq.tongTC;
  const spCo = [...new Set(kq.thiCong.map(d => d.sp))];
  return `<div class="bi">
    <div class="bi-dau"><div><div class="bi-cty">${esc(CFG.tenCongTy)}</div><div>${esc(CFG.diaChi)}</div></div><div>Ngày: ${ngay()}</div></div>
    <div class="bi-tieude">BÁO GIÁ VẬT TƯ VÀ THI CÔNG</div>
    <table class="tt">${info.map(r => `<tr><td>${r[0]}:</td><td><b>${esc(r[1])}</b></td></tr>`).join('')}</table>
    ${vt ? `<h4>A. Vật tư</h4><table><thead>${dau}</thead><tbody>${vt}<tr class="dam"><td colspan="5" class="c">Cộng vật tư</td><td class="s">${fmt(kq.tongVT)}</td></tr></tbody></table>` : ''}
    ${tc ? `<h4>${vt ? 'B' : 'A'}. Thi công</h4><table><thead>${dau}</thead><tbody>${tc}<tr class="dam"><td colspan="5" class="c">Cộng thi công</td><td class="s">${fmt(kq.tongTC)}</td></tr></tbody></table>` : ''}
    <table style="margin-top:8px"><tr class="dam"><td class="c">TỔNG CỘNG</td><td class="s" style="width:100px">${fmt(tong)}</td></tr></table>
    <p style="font-style:italic;margin:6px 0">Bằng chữ: ${docSoTien(tong)}.</p>
    ${ct.ghiChu ? `<p><b>Ghi chú:</b> ${esc(ct.ghiChu).replace(/\n/g, '<br>')}</p>` : ''}
    ${spCo.map(sp => CFG.ghiChuSanPham[sp] ? `<p style="font-size:11px;margin:3px 0"><b>${esc(sp)}:</b> ${esc(CFG.ghiChuSanPham[sp])}</p>` : '').join('')}
    ${tc ? `<p style="font-size:11px;margin:3px 0"><b>Lưu ý:</b> ${esc(CFG.luuY)}</p>` : ''}
    <div class="bi-ky"><div><br><b>KHÁCH HÀNG</b><i>(Ký, ghi rõ họ tên)</i><div class="cho"></div></div>
      <div><i>Ngày ${ngay()}</i><b>ĐẠI DIỆN CÔNG TY</b><i>(Ký, ghi rõ họ tên)</i><div class="cho"></div></div></div>
  </div>`;
}

async function taiPdf(ct: CongTrinh, kq: KetQua) {
  const el = document.getElementById('banIn')!;
  el.innerHTML = veBanIn(ct, kq);
  el.classList.add('pdf');
  try {
    const html2pdf = (await import('html2pdf.js')).default as any;
    const ten = 'Bao-gia-' + (ct.khach || ct.ten || 'cong-trinh').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/[^\w]+/g, '-') + '.pdf';
    await html2pdf().set({
      margin: [12, 0, 14, 0], filename: ten, image: { type: 'jpeg', quality: 0.95 },
      html2canvas: { scale: 2, windowWidth: 794, scrollX: 0, scrollY: 0, backgroundColor: '#fff' },   // scroll 0: đang cuộn thì ra trang trắng
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: 'css', avoid: ['tr', '.bi-ky'] },
    }).from(el.firstElementChild).save();
  } finally { el.classList.remove('pdf'); }
}

export function ManBaoGia({ ct, kq, sua }: { ct: CongTrinh; kq: KetQua; sua: (f: (c: CongTrinh) => void) => void }) {
  const chan = [
    kq.vung ? '' : 'Chưa có vị trí công trình.',
    kq.thieuGia.length ? `${kq.thieuGia.length} mã vật tư chưa có đơn giá (nhập ở tab Vật tư).` : '',
    !kq.vatTu.length && !kq.thiCong.length ? 'Chưa có hạng mục nào.' : '',
  ].filter(Boolean);
  const inRa = () => { document.getElementById('banIn')!.innerHTML = veBanIn(ct, kq); window.print(); };
  return html`<div class="luoi2">
    <div class="the">
      <h2>Thi công ${kq.vung && html`<span class="mo">· vùng ${kq.vung}</span>`}</h2>
      ${kq.thiCong.length ? html`<table class="bang"><thead><tr><th>Hạng mục</th><th class="s">KL</th><th class="s">Đơn giá</th><th class="s">Thành tiền</th></tr></thead><tbody>
        ${kq.thiCong.map(d => html`<tr><td>${d.sp}: ${d.hm}${d.muc && html`<div class="mo nho">Mức ${d.muc} (${d.muc === 1 ? '≤' : '>'} ${fmt(d.nguong)} ${d.dvt})</div>`}</td>
          <td class="s" data-n="Khối lượng">${fmt(d.sl, 2)} ${d.dvt}</td><td class="s" data-n="Đơn giá">${fmt(d.dg)}</td><td class="s" data-n="Thành tiền">${fmt(d.tt)}</td></tr>`)}
      </tbody></table>` : html`<div class="mo">${kq.vung ? 'Chưa có hạng mục thi công.' : 'Chọn vị trí ở tab Công trình để áp giá theo vùng.'}</div>`}
      <div class="mo nho" style="margin-top:6px">Mức 1/2 xét riêng từng hạng mục theo tổng khối lượng cả công trình. Tấm tường tính trên m² vật tư cấp. Giá: ${NGUON_GIA}.</div>
      <label>Ghi chú in trên báo giá</label>
      <textarea rows="3" value=${ct.ghiChu} onInput=${(e: any) => sua(c => { c.ghiChu = e.target.value; })} placeholder="Tầng, điều kiện mặt bằng, thời gian…"></textarea>
    </div>
    <div class="the">
      <h2>Tổng</h2>
      <table><tbody>
        <tr><td>Vật tư</td><td class="s">${fmt(kq.tongVT)}</td></tr>
        <tr><td>Thi công</td><td class="s">${fmt(kq.tongTC)}</td></tr>
        <tr><td><b>Tổng cộng</b></td><td class="s tong">${fmt(kq.tongVT + kq.tongTC)}</td></tr>
      </tbody></table>
      <div class="mo nho" style="margin-top:4px">${docSoTien(kq.tongVT + kq.tongTC)}</div>
      ${chan.map(c => html`<div class="ghi canh">${c}</div>`)}
      ${kq.canhBao.map(c => html`<div class="ghi tin">${c}</div>`)}
      <div class="hang-nut">
        <button onClick=${inRa} disabled=${chan.length > 0}>In báo giá</button>
        <button class="phu" onClick=${() => taiPdf(ct, kq).catch(e => alert('Chưa tạo được PDF: ' + e.message))} disabled=${chan.length > 0}>Tải PDF</button>
      </div>
    </div>
  </div>`;
}
