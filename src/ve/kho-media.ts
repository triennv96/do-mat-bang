// Ảnh / ghi âm / bản vẽ tay của đính kèm: lưu trong IndexedDB của trình duyệt (rộng hơn localStorage nhiều),
// giữ bản sao trong bộ nhớ để vẽ đồng bộ; thiếu thì tải từ đám mây (nếu đã đăng nhập) rồi báo vẽ lại.

const DB = 'dbg-media', BANG = 'media';
const nho = new Map<string, string>();
const dangTai = new Set<string>();
const ngheDoi = new Set<() => void>();
let taiXa: ((k: string) => Promise<string | null>) | null = null;
let dayXa: ((k: string, v: string) => void) | null = null;

let moDB: Promise<IDBDatabase> | null = null;
const db = () => moDB ||= new Promise((ok, loi) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(BANG);
  r.onsuccess = () => ok(r.result);
  r.onerror = () => loi(r.error);
});
const giaoDich = async <T>(che: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const d = await db();
  return new Promise((ok, loi) => { const rq = f(d.transaction(BANG, che).objectStore(BANG)); rq.onsuccess = () => ok(rq.result); rq.onerror = () => loi(rq.error); });
};

const baoDoi = () => ngheDoi.forEach(f => f());
export const ngheMedia = (f: () => void) => { ngheDoi.add(f); return () => { ngheDoi.delete(f); }; };
/** Đặt hàm tải một tệp từ đám mây khi máy này chưa có. */
export const datTaiXa = (f: typeof taiXa) => { taiXa = f; };
/** Đặt hàm đẩy tệp mới lên đám mây. */
export const datDayXa = (f: typeof dayXa) => { dayXa = f; };

/** Lấy ngay (đồng bộ). Chưa có trong bộ nhớ → trả '' và tải ngầm, xong báo vẽ lại. */
export function layMedia(k: string): string {
  const v = nho.get(k);
  if (v !== undefined) return v;
  const cu = localStorage.getItem('dbg:dk:' + k);      // bản cũ lưu trong localStorage
  if (cu) { nho.set(k, cu); return cu; }
  if (!dangTai.has(k)) {
    dangTai.add(k);
    (async () => {
      let d = await giaoDich('readonly', s => s.get(k)).catch(() => undefined) as string | undefined;
      if (!d && taiXa) { d = (await taiXa(k).catch(() => null)) || undefined; if (d) await giaoDich('readwrite', s => s.put(d!, k)).catch(() => {}); }
      if (d) { nho.set(k, d); baoDoi(); }
      dangTai.delete(k);
    })();
  }
  return '';
}
/** Lấy chắc chắn (chờ tải xong). */
export async function layMediaCho(k: string): Promise<string> {
  const v = layMedia(k);
  if (v) return v;
  const d = await giaoDich('readonly', s => s.get(k)).catch(() => undefined) as string | undefined;
  if (d) { nho.set(k, d); return d; }
  const x = taiXa ? await taiXa(k).catch(() => null) : null;
  if (x) { nho.set(k, x); await giaoDich('readwrite', s => s.put(x, k)).catch(() => {}); }
  return x || '';
}
export async function ghiMedia(k: string, v: string, day = true) {
  nho.set(k, v);
  await giaoDich('readwrite', s => s.put(v, k));
  if (day) dayXa?.(k, v);
}
/** Xoá hết ảnh / ghi âm trên máy (khi đổi tài khoản). */
export async function xoaHetMedia() {
  nho.clear();
  for (const k of Object.keys(localStorage)) if (k.startsWith('dbg:dk:')) localStorage.removeItem(k);
  await giaoDich('readwrite', s => s.clear()).catch(() => {});
}
export async function xoaMedia(k: string) {
  nho.delete(k);
  localStorage.removeItem('dbg:dk:' + k);
  await giaoDich('readwrite', s => s.delete(k)).catch(() => {});
}
/** Chuyển ảnh cũ trong localStorage sang IndexedDB cho rộng chỗ. */
export async function chuyenMediaCu() {
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith('dbg:dk:')) continue;
    const v = localStorage.getItem(k)!;
    try { await giaoDich('readwrite', s => s.put(v, k.slice(7))); localStorage.removeItem(k); nho.set(k.slice(7), v); } catch { return; }
  }
}
