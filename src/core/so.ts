/** Đọc số kiểu VN/EN như Find Tiles: "10,25 m2" → 10.25, "2.07662" → 2.07662, "1,094.5" → 1094.5 */
export function docSo(v: unknown): number {
  const m = String(v ?? '').match(/\d[\d.,]*/);
  if (!m) return NaN;
  let t = m[0];
  if (t.includes(',') && t.includes('.')) t = t.replace(/,/g, '');
  else if (t.includes(',')) t = t.replace(',', '.');
  return parseFloat(t);
}

/** Đọc tiền nhập tay: "1.250.000" hay "1250000" → 1250000 */
export function docTien(v: unknown): number {
  const s = String(v ?? '').replace(/[^\d]/g, '');
  return s ? parseInt(s, 10) : NaN;
}

export const lamTronLen = (x: number) => Math.ceil(x - 1e-9);

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371, r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r, dLng = (lng2 - lng1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** 5565000 → "Năm triệu năm trăm sáu mươi lăm nghìn đồng" (giống Báo giá thi công). */
export function docSoTien(n: number): string {
  n = Math.round(n);
  if (n === 0) return 'Không đồng';
  const cs = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  const baSo = (so: number, du: boolean) => {
    const tr = Math.floor(so / 100), ch = Math.floor(so % 100 / 10), dv = so % 10, s: string[] = [];
    if (du || tr > 0) s.push(cs[tr] + ' trăm');
    if (ch > 1) {
      s.push(cs[ch] + ' mươi');
      if (dv === 1) s.push('mốt'); else if (dv === 4) s.push('tư'); else if (dv === 5) s.push('lăm'); else if (dv) s.push(cs[dv]);
    } else if (ch === 1) {
      s.push('mười');
      if (dv === 5) s.push('lăm'); else if (dv) s.push(cs[dv]);
    } else if (dv) {
      if (du || tr > 0) s.push('lẻ');
      s.push(cs[dv]);
    }
    return s.join(' ');
  };
  const nhom: number[] = [];
  while (n > 0) { nhom.push(n % 1000); n = Math.floor(n / 1000); }
  const donVi = ['', ' nghìn', ' triệu', ' tỷ', ' nghìn tỷ'], kq: string[] = [];
  for (let i = nhom.length - 1; i >= 0; i--) if (nhom[i]) kq.push(baSo(nhom[i], i < nhom.length - 1) + donVi[i]);
  const s = kq.join(' ') + ' đồng';
  return s.charAt(0).toUpperCase() + s.slice(1);
}
