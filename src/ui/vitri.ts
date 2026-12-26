import { html } from 'htm/preact';
import { useState } from 'preact/hooks';
import type { ViTri } from '../core/kieu.ts';
import type { Tinh } from '../data.ts';
import { CFG, fmt } from '../tinh.ts';

/** Nhận "lat, lng" hoặc link Google Maps dạng @lat,lng / !3dlat!4dlng / q=lat,lng (giống Báo giá thi công). */
export function docToaDo(s: string): [number, number] | null {
  s = (s || '').trim();
  const m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || s.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/) ||
    s.match(/[?&](?:q|query|ll|destination)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i) || s.match(/^(-?\d+\.\d+)\s*[,; ]\s*(-?\d+\.\d+)$/);
  if (!m) return null;
  const lat = +m[1], lng = +m[2];
  return lat > 8 && lat < 23.5 && lng > 102 && lng < 110 ? [lat, lng] : null;
}

function tamTinh(t: Tinh): [number, number] | null {
  const co = t[1].filter(x => x.length >= 4) as [number, string, number, number][];
  if (!co.length) return null;
  return [co.reduce((s, x) => s + x[2], 0) / co.length, co.reduce((s, x) => s + x[3], 0) / co.length];
}

export function ChonViTri({ xa, v, km, vung, onV }: { xa: Tinh[] | null; v?: ViTri; km?: number; vung?: number; onV: (v: ViTri | undefined) => void }) {
  const [tay, setTay] = useState('');
  const [loi, setLoi] = useState('');
  const [tinhChon, setTinhChon] = useState(v?.tinh || '');
  const t = xa?.find(x => x[0] === tinhChon);

  const chonXa = (ten: string) => {
    if (!t) return;
    const x = t[1].find(z => z[1].toLowerCase() === ten.trim().toLowerCase());
    if (!x) { setLoi(ten ? `Không có "${ten}" trong ${t[0]}. Chọn từ gợi ý.` : ''); return; }
    setLoi('');
    if (x.length >= 4) onV({ tinh: t[0], maXa: x[0], xa: x[1], lat: x[2], lng: x[3], nguon: 'xa' });
    else {
      const c = tamTinh(t);
      onV({ tinh: t[0], maXa: x[0], xa: x[1], lat: c?.[0], lng: c?.[1], nguon: 'uocTinh' });
    }
  };
  const gps = () => {
    if (!navigator.geolocation) return setLoi('Trình duyệt không hỗ trợ lấy vị trí.');
    setLoi('Đang lấy vị trí…');
    navigator.geolocation.getCurrentPosition(
      p => { setLoi(''); onV({ ...(v || { tinh: tinhChon }), lat: p.coords.latitude, lng: p.coords.longitude, nguon: 'gps' }); },
      e => setLoi(e.code === 1 ? 'Chưa được phép lấy vị trí. Bật quyền vị trí cho trình duyệt rồi thử lại.' : 'Không lấy được vị trí, thử lại hoặc dán tọa độ.'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  };
  const nhapTay = () => {
    const ll = docToaDo(tay);
    if (!ll) return setLoi('Không đọc được tọa độ. Ví dụ: 21.0285, 105.8542 hoặc link Google Maps có @21.02,105.85.');
    setLoi('');
    onV({ ...(v || { tinh: tinhChon }), lat: ll[0], lng: ll[1], nguon: 'nhapTay' });
  };

  const nguon = { xa: 'theo tọa độ xã', uocTinh: 'ước theo trung tâm tỉnh', gps: 'theo GPS', nhapTay: 'theo tọa độ nhập tay' } as const;
  return html`<div>
    <div class="hai">
      <div><label>Tỉnh / Thành phố</label>
        <select value=${tinhChon} onChange=${(e: any) => setTinhChon(e.target.value)} disabled=${!xa}>
          <option value="">${xa ? '— Chọn —' : 'Đang tải…'}</option>${xa?.map(x => html`<option>${x[0]}</option>`)}</select></div>
      <div><label>Xã / Phường</label>
        <input list="ds-xa" placeholder="Gõ để tìm" value=${v?.tinh === tinhChon ? v?.xa || '' : ''} disabled=${!t} onChange=${(e: any) => chonXa(e.target.value)} />
        <datalist id="ds-xa">${t?.[1].map(x => html`<option value=${x[1]} />`)}</datalist></div>
    </div>
    <div class="hang-nut">
      <button class="phu" onClick=${gps}>📍 Dùng vị trí hiện tại</button>
      ${v && html`<button class="nhe" onClick=${() => onV(undefined)}>Xoá vị trí</button>`}
    </div>
    <details style="margin-top:8px"><summary class="mo nho" style="cursor:pointer">Dán tọa độ hoặc link Google Maps</summary>
      <div class="hai" style="margin-top:6px"><input value=${tay} onInput=${(e: any) => setTay(e.target.value)} placeholder="21.0285, 105.8542" /><button class="phu" onClick=${nhapTay}>Dùng tọa độ này</button></div>
    </details>
    ${loi && html`<div class="ghi canh">${loi}</div>`}
    ${km != null && html`<div class="so">
      <div><b>${fmt(km, 1)} km</b><span>chim bay từ nhà máy · ${v && nguon[v.nguon]}</span></div>
      <div><b>Vùng ${vung}</b><span>${['', `< ${CFG.nguong1} km`, `${CFG.nguong1}–${CFG.nguong2} km`, `> ${CFG.nguong2} km`][vung || 0]}</span></div>
    </div>`}
  </div>`;
}
