// Đồng bộ theo tài khoản (Supabase): đăng nhập Google, mỗi người chỉ thấy công trình của mình
// và những công trình người khác gửi cho mình (Hộp nhận). Máy vẫn lưu trước (chạy được khi mất mạng),
// có mạng thì đẩy lên; bản nào sửa sau thì thắng.
import { createClient, type Session } from '@supabase/supabase-js';
import type { CongTrinh } from './mohinh.ts';

const URL_SB = 'https://szzxubtdxwmybotbhztk.supabase.co';
const KHOA_CONG_KHAI = 'sb_publishable_y-YJwhXAg26TmnEGGTxe0A_4WaoF0yX';   // khoá công khai, quyền do RLS chặn
export const sb = createClient(URL_SB, KHOA_CONG_KHAI, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
const KHO_DK = 'dinh-kem';

export interface NguoiDung { id: string; email: string; ten: string; anh?: string }
const thanhNguoi = (s: Session | null): NguoiDung | null => s ? {
  id: s.user.id, email: (s.user.email || '').toLowerCase(),
  ten: s.user.user_metadata?.full_name || s.user.user_metadata?.name || s.user.email || '',
  anh: s.user.user_metadata?.avatar_url,
} : null;

export async function nguoiHienTai(): Promise<NguoiDung | null> { return thanhNguoi((await sb.auth.getSession()).data.session); }
export const ngheDangNhap = (f: (n: NguoiDung | null) => void) => sb.auth.onAuthStateChange((_e, s) => f(thanhNguoi(s))).data.subscription;
export const dangNhapGoogle = () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
export const dangXuat = () => sb.auth.signOut();

/** Mốc sửa (ms) để so bản nào mới hơn. */
export const mocSua = (c: CongTrinh) => c.capNhat || Date.parse(c.suaLuc || '') || 0;

export interface BanXa { id: string; ten: string; du_lieu: CongTrinh; xoa: boolean; sua_luc: string; chu: string }
/** Mọi công trình của mình trên mây (kể cả đã xoá, để máy này xoá theo). */
export async function keoCuaToi(uid: string): Promise<BanXa[]> {
  const { data, error } = await sb.from('cong_trinh').select('id,ten,du_lieu,xoa,sua_luc,chu').eq('chu', uid);
  if (error) throw error;
  return data as BanXa[];
}
export async function keoMot(id: string): Promise<BanXa | null> {
  const { data, error } = await sb.from('cong_trinh').select('id,ten,du_lieu,xoa,sua_luc,chu').eq('id', id).maybeSingle();
  if (error) throw error;
  return data as BanXa | null;
}
export async function dayCT(c: CongTrinh) {
  const { error } = await sb.from('cong_trinh').upsert({ id: c.id, ten: c.ten, du_lieu: c, xoa: false, sua_luc: new Date(mocSua(c) || Date.now()).toISOString() });
  if (error) throw error;
}
export async function xoaCTXa(id: string) {
  const { error } = await sb.from('cong_trinh').update({ xoa: true, sua_luc: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

// ---------- Chia sẻ / Hộp nhận ----------
export interface ThuNhan { cong_trinh_id: string; email: string; quyen: 'xem' | 'sua'; ghi_chu: string | null; gui_boi: string | null; gui_luc: string; cong_trinh: { ten: string; sua_luc: string; du_lieu: CongTrinh } | null }
export async function hopNhan(email: string): Promise<ThuNhan[]> {
  const { data, error } = await sb.from('chia_se').select('cong_trinh_id,email,quyen,ghi_chu,gui_boi,gui_luc,cong_trinh(ten,sua_luc,du_lieu)').eq('email', email).order('gui_luc', { ascending: false });
  if (error) throw error;
  return data as any;
}
export async function guiCongTrinh(c: CongTrinh, email: string, quyen: 'xem' | 'sua', ghiChu: string, tu: string) {
  await dayCT(c);
  const { error } = await sb.from('chia_se').upsert({ cong_trinh_id: c.id, email: email.trim().toLowerCase(), quyen, ghi_chu: ghiChu || null, gui_boi: tu });
  if (error) throw error;
}
export async function daChiaCho(id: string): Promise<{ email: string; quyen: string }[]> {
  const { data } = await sb.from('chia_se').select('email,quyen').eq('cong_trinh_id', id);
  return (data as any) || [];
}
export async function boChiaSe(id: string, email: string) {
  const { error } = await sb.from('chia_se').delete().eq('cong_trinh_id', id).eq('email', email);
  if (error) throw error;
}

// ---------- Ảnh / ghi âm ----------
const thanhBlob = async (dataUrl: string) => (await fetch(dataUrl)).blob();
const docBlob = (b: Blob): Promise<string> => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(b); });
export async function dayMedia(ctId: string, k: string, dataUrl: string) {
  const b = await thanhBlob(dataUrl);
  const { error } = await sb.storage.from(KHO_DK).upload(`${ctId}/${k}`, b, { upsert: true, contentType: b.type || 'application/octet-stream' });
  if (error && !/exists/i.test(error.message)) throw error;
}
export async function taiMedia(ctId: string, k: string): Promise<string | null> {
  const { data, error } = await sb.storage.from(KHO_DK).download(`${ctId}/${k}`);
  if (error || !data) return null;
  return docBlob(data);
}
