import type { CongTrinh, MatHang, Muc } from './core/kieu.ts';

export const API_FT = 'https://script.google.com/macros/s/AKfycbxAoqYvNwfN0c-1ZG8C0gKWRjmJOuhuOcDkKsBzvb4dx2jW2_QLnNLzYXUoxVoWlPmhgA/exec';
export const anh = (id?: string, w = 160) => id ? `https://lh3.googleusercontent.com/d/${id}=w${w}` : '';

export interface DanhMuc { hang: MatHang[]; capNhat: Record<Muc, string>; layLuc: number }

const K_FT = 'dbg:ft', K_CT = 'dbg:congTrinh', K_GIA = 'dbg:giaVatTu';
const doc = <T,>(k: string, macDinh: T): T => { try { return JSON.parse(localStorage.getItem(k) || '') ?? macDinh; } catch { return macDinh; } };
const ghi = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));

export const danhMucDaLuu = () => doc<DanhMuc | null>(K_FT, null);

/** Tải danh mục + tồn kho từ Find Tiles; mất mạng thì dùng bản đã lưu. */
export async function taiDanhMuc(): Promise<DanhMuc> {
  const r = await fetch(API_FT);
  if (!r.ok) throw new Error('Find Tiles trả lỗi ' + r.status);
  const j = await r.json();
  const hang: MatHang[] = [], capNhat = {} as Record<Muc, string>;
  for (const s of j.sections) {
    if (s.error) throw new Error(`Mục ${s.title}: ${s.error}`);
    capNhat[s.id as Muc] = s.updated;
    for (const i of s.items) hang.push({ ...i, muc: s.id });
  }
  const dm = { hang, capNhat, layLuc: Date.now() };
  ghi(K_FT, dm);
  return dm;
}

export const dsCongTrinh = () => doc<CongTrinh[]>(K_CT, []);
export const luuCongTrinh = (ds: CongTrinh[]) => ghi(K_CT, ds);

/** Đơn giá bán vật tư nhập tay, nhớ theo mã: sàn/tấm theo m², phào theo thanh. */
export type GiaVatTu = Record<string, number>;
export const docGiaVatTu = () => doc<GiaVatTu>(K_GIA, {});
export const luuGiaVatTu = (g: GiaVatTu) => ghi(K_GIA, g);

export type Tinh = [string, ([number, string] | [number, string, number, number])[]];
export const taiXa = async (): Promise<Tinh[]> => (await fetch('./xa.json')).json();

export const maMoi = () => Math.random().toString(36).slice(2, 9);
