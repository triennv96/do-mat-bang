// Thước laser Bluetooth: nhận số đo đẩy thẳng vào bàn phím số đang mở.
// Nhận sẵn: Leica DISTO, Bosch GLM-C / PLR-C (giao thức cộng đồng giải mã), các thước gửi số dạng chữ
// (cổng nối tiếp BLE: Nordic UART, HM-10 FFE0, FFF0, ISSC…). Thước lạ gửi số nhị phân thì "dạy" 1–2 lần:
// đo một lần, gõ số đang hiện trên thước, app tự dò cách mã hoá rồi nhớ theo tên thước.

const DISTO_SV = '3ab10100-f831-4395-b29d-570977d5bf94';
const DISTO_DO = '3ab10101-f831-4395-b29d-570977d5bf94';
const BOSCH_SV = '02a6c0d0-0451-4000-b000-fb3210111989';
const BOSCH_DO = '02a6c0d1-0451-4000-b000-fb3210111989';
const BOSCH_BAT = new Uint8Array([0xc0, 0x55, 0x02, 0x01, 0x00, 0x1a]);   // bật gửi số đo
/** Các dịch vụ "cổng nối tiếp" hay gặp trên thước giá rẻ (Mileseey, Duka/Atuman, Uni-T, hàng OEM…). */
const DV_CHUNG = [
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e',   // Nordic UART
  '0000ffe0-0000-1000-8000-00805f9b34fb',   // HM-10 / CC254x
  '0000fff0-0000-1000-8000-00805f9b34fb',
  '0000ffb0-0000-1000-8000-00805f9b34fb',
  '0000ffd0-0000-1000-8000-00805f9b34fb',
  '0000ae30-0000-1000-8000-00805f9b34fb',
  '0000fee7-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',   // ISSC / Microchip transparent UART
  '0000180a-0000-1000-8000-00805f9b34fb',   // thông tin thiết bị (để đọc hãng)
];

export const coBluetooth = () => typeof navigator !== 'undefined' && !!(navigator as any).bluetooth;
export const laIOS = () => typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent);

// ---------- Đọc số từ gói tin ----------
/** Số dạng chữ: "1.234m", "1234 mm", "D=1,234"… → mm, hoặc null. */
export function docChu(chu: string): number | null {
  const m = chu.match(/(\d+(?:[.,]\d+)?)\s*(mm|cm|m|ft|in)?/i);
  if (!m) return null;
  const v = parseFloat(m[1].replace(',', '.'));
  const dv = (m[2] || '').toLowerCase();
  const mm = dv === 'mm' ? v : dv === 'cm' ? v * 10 : dv === 'm' ? v * 1000 : dv === 'ft' ? v * 304.8 : dv === 'in' ? v * 25.4 : (v > 300 ? v : v * 1000);
  return mm > 0 && mm < 300000 ? Math.round(mm) : null;
}
const laChu = (b: Uint8Array) => b.length > 0 && [...b].every(x => x === 9 || x === 10 || x === 13 || (x >= 32 && x < 127));

/** Một cách mã hoá số trong gói nhị phân. */
export interface CachDoc { kieu: 'f32' | 'u16' | 'u32' | 'i32'; vi: number; be: boolean; heSo: number; dau?: number[] }
export function docTheo(b: Uint8Array, c: CachDoc): number | null {
  const n = c.kieu === 'u16' ? 2 : 4;
  if (b.length < c.vi + n) return null;
  if (c.dau && c.dau.some((x, i) => b[i] !== x)) return null;
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const v = c.kieu === 'f32' ? dv.getFloat32(c.vi, !c.be) : c.kieu === 'u16' ? dv.getUint16(c.vi, !c.be) : c.kieu === 'u32' ? dv.getUint32(c.vi, !c.be) : dv.getInt32(c.vi, !c.be);
  const mm = v * c.heSo;
  return Number.isFinite(mm) && mm > 0 && mm < 300000 ? Math.round(mm) : null;
}
/** Mọi cách mã hoá trong gói cho ra đúng số mm (sai ±2 mm). */
export function doCachDoc(b: Uint8Array, mm: number): CachDoc[] {
  const ra: CachDoc[] = [];
  const thu: [CachDoc['kieu'], number[]][] = [['f32', [1000, 1, 10]], ['u32', [1, 0.1, 10, 0.01]], ['i32', [1, 0.1]], ['u16', [1, 0.1, 10]]];
  for (const [kieu, heSos] of thu) for (const be of [false, true]) for (const heSo of heSos)
    for (let vi = 0; vi + (kieu === 'u16' ? 2 : 4) <= b.length; vi++) {
      const c: CachDoc = { kieu, vi, be, heSo };
      const v = docTheo(b, c);
      if (v !== null && Math.abs(v - mm) <= 2) ra.push({ ...c, dau: [...b.slice(0, Math.min(2, vi))] });
    }
  return ra;
}
const KHOA_HOC = (ten: string) => 'dbg:laser:' + ten;
const docHoc = (ten: string): CachDoc[] => { try { return JSON.parse(localStorage.getItem(KHOA_HOC(ten)) || '[]'); } catch { return []; } };

export interface Thuoc {
  ten: string; kieu: 'disto' | 'bosch' | 'chung';
  ngat: () => void;
  /** Dạy app đọc gói vừa nhận: mm = số đang hiện trên thước. 'ok' | 'them' (cần đo thêm 1 lần) | 'khong'. */
  day: (mm: number) => 'ok' | 'them' | 'khong';
  daHoc: () => boolean;
  quen: () => void;
}

/** Kết nối thước; mỗi lần đo gọi nhan(mm). laGoi: gói chưa đọc được (để mời dạy). */
export async function ketNoiLaser(nhan: (mm: number) => void, mat: () => void, laGoi?: (hex: string) => void): Promise<Thuoc> {
  const bt = (navigator as any).bluetooth;
  const tb = await bt.requestDevice({ acceptAllDevices: true, optionalServices: [DISTO_SV, BOSCH_SV, ...DV_CHUNG] });
  tb.addEventListener('gattserverdisconnected', mat);
  const gatt = await tb.gatt.connect();
  const ten: string = tb.name || 'Thước laser';
  let kieu: Thuoc['kieu'] = 'chung';
  let ungVien = docHoc(ten);
  let goiCuoi: Uint8Array | null = null;
  let truocMm = 0, truocLuc = 0;
  const day1 = (mm: number) => {         // bỏ số lặp (một số thước gửi 2 lần cùng một số đo)
    const bay = Date.now();
    if (mm === truocMm && bay - truocLuc < 700) return;
    truocMm = mm; truocLuc = bay; nhan(mm);
  };

  // 1) Leica DISTO
  try {
    const c = await (await gatt.getPrimaryService(DISTO_SV)).getCharacteristic(DISTO_DO);
    c.addEventListener('characteristicvaluechanged', (e: any) => {
      const m = (e.target.value as DataView).getFloat32(0, true);
      if (m > 0 && m < 300) day1(Math.round(m * 1000));
    });
    await c.startNotifications(); kieu = 'disto';
  } catch { /* không phải DISTO */ }

  // 2) Bosch GLM 50 C / 100 C / 120 C, PLR 30/40/50 C
  if (kieu === 'chung') try {
    const c = await (await gatt.getPrimaryService(BOSCH_SV)).getCharacteristic(BOSCH_DO);
    c.addEventListener('characteristicvaluechanged', (e: any) => {
      const dv = e.target.value as DataView;
      const b = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
      if (b.length >= 11 && b[0] === 0xc0 && b[1] === 0x55 && b[2] === 0x10 && b[3] === 0x06) {
        const m = dv.getFloat32(7, true);
        if (m > 0 && m < 300) day1(Math.round(m * 1000));
      }
    });
    await c.startNotifications();
    await (c.writeValueWithResponse ? c.writeValueWithResponse(BOSCH_BAT) : c.writeValue(BOSCH_BAT));
    kieu = 'bosch';
  } catch { /* không phải Bosch */ }

  // 3) Thước khác: nghe mọi đặc tính có thông báo trên các dịch vụ cổng nối tiếp
  if (kieu === 'chung') {
    let dem = '', soNghe = 0;
    const xuLy = (b: Uint8Array) => {
      for (const c of ungVien) { const v = docTheo(b, c); if (v !== null) { day1(v); return; } }
      if (laChu(b)) {
        dem += new TextDecoder().decode(b);
        if (/[\r\n;]/.test(dem) || dem.length > 24) { const v = docChu(dem); dem = ''; if (v !== null) { day1(v); return; } }
        else return;
      }
      goiCuoi = b.slice();
      laGoi?.([...b].map(x => x.toString(16).padStart(2, '0')).join(' '));
    };
    for (const uuid of DV_CHUNG) {
      let sv: any;
      try { sv = await gatt.getPrimaryService(uuid); } catch { continue; }
      for (const c of await sv.getCharacteristics().catch(() => [])) {
        if (!c.properties.notify && !c.properties.indicate) continue;
        c.addEventListener('characteristicvaluechanged', (e: any) => { const dv = e.target.value as DataView; xuLy(new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength)); });
        try { await c.startNotifications(); soNghe++; } catch { /* bỏ qua */ }
      }
    }
    if (!soNghe) { gatt.disconnect(); throw new Error('Thước này không mở cổng dữ liệu Bluetooth cho trình duyệt (có thể chỉ dùng được với app riêng của hãng).'); }
  }

  return {
    ten, kieu,
    ngat: () => gatt.disconnect(),
    daHoc: () => ungVien.length > 0,
    quen: () => { ungVien = []; localStorage.removeItem(KHOA_HOC(ten)); },
    day: (mm: number) => {
      if (!goiCuoi) return 'khong';
      const moi = doCachDoc(goiCuoi, mm);
      if (!moi.length) return 'khong';
      // Đã có ứng viên từ lần dạy trước → giữ phần trùng
      const giao = ungVien.length ? moi.filter(c => ungVien.some(u => u.kieu === c.kieu && u.vi === c.vi && u.be === c.be && u.heSo === c.heSo)) : moi;
      ungVien = giao.length ? giao : moi;
      localStorage.setItem(KHOA_HOC(ten), JSON.stringify(ungVien));
      return ungVien.length === 1 || ungVien.every(c => c.kieu === ungVien[0].kieu && c.heSo === ungVien[0].heSo && c.vi === ungVien[0].vi) ? 'ok' : 'them';
    },
  };
}
