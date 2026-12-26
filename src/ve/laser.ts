// Thước laser Bluetooth: nhận số đo đẩy thẳng vào bàn phím số đang mở.
// Hỗ trợ dòng Leica DISTO (dịch vụ GATT công bố) và các thước gửi số dạng chữ qua cổng nối tiếp BLE (Nordic UART).
const DISTO_SV = '3ab10100-f831-4395-b29d-570977d5bf94';
const DISTO_DO = '3ab10101-f831-4395-b29d-570977d5bf94';
const UART_SV = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const UART_TX = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';

export const coBluetooth = () => typeof navigator !== 'undefined' && !!(navigator as any).bluetooth;

/** Kết nối thước; mỗi lần đo gọi nhan(mm). Trả về tên thiết bị và hàm ngắt. */
export async function ketNoiLaser(nhan: (mm: number) => void, mat: () => void): Promise<{ ten: string; ngat: () => void }> {
  const bt = (navigator as any).bluetooth;
  const tb = await bt.requestDevice({ acceptAllDevices: true, optionalServices: [DISTO_SV, UART_SV] });
  tb.addEventListener('gattserverdisconnected', mat);
  const gatt = await tb.gatt.connect();
  let dangKy = false;
  try {
    const sv = await gatt.getPrimaryService(DISTO_SV);
    const c = await sv.getCharacteristic(DISTO_DO);
    c.addEventListener('characteristicvaluechanged', (e: any) => {
      const m = (e.target.value as DataView).getFloat32(0, true);   // mét
      if (m > 0 && m < 300) nhan(Math.round(m * 1000));
    });
    await c.startNotifications(); dangKy = true;
  } catch { /* không phải DISTO */ }
  if (!dangKy) {
    const sv = await gatt.getPrimaryService(UART_SV);
    const c = await sv.getCharacteristic(UART_TX);
    let dem = '';
    c.addEventListener('characteristicvaluechanged', (e: any) => {
      dem += new TextDecoder().decode(e.target.value);
      const m = dem.match(/(\d+(?:[.,]\d+)?)\s*(mm|m)?\s*[\r\n]/);
      if (!m) return;
      dem = '';
      const v = parseFloat(m[1].replace(',', '.'));
      nhan(Math.round(m[2] === 'mm' || v > 300 ? v : v * 1000));
    });
    await c.startNotifications();
  }
  return { ten: tb.name || 'Thước laser', ngat: () => gatt.disconnect() };
}
