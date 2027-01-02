// Màn vẽ chính: thanh trên, chip phòng, cột công cụ, vùng vẽ, bảng phải, thanh phím tắt.
import { html } from 'htm/preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { BanVe, hinhPhong, type Bong, type Chon, type CongCu } from './banve.ts';
import { BIEU_NHOM, DS_MON, MAU_SAN, MON, NHOM, TEN_NHOM, timMon, VL_OP, type NhomMon } from './danhmuc.ts';
import { apSat, diemRai, khoangCach, taoVat } from './vat.ts';
import { BangMatCat, BangThang } from './bang-thang.ts';
import { MatDung } from './matdung.ts';
import { cotGoc } from './cotgoc.ts';
import { SapXep } from './sapxep.ts';
import { coBluetooth, ketNoiLaser, laIOS, type Thuoc } from './laser.ts';
import { BangGia, CaiDat, DinhKemBang, DuToan, HoanThienCT, apMacDinh, apVatLieuThem, inPhieuCua, docKho, duToan, ghiKho, type DichDK } from './trang.ts';
import { apThang, hinhThang, layThang, type Thang } from './thang.ts';
import { chuyenMediaCu, datDayXa, datTaiXa, ghiMedia, layMediaCho, ngheMedia, xoaHetMedia, xoaMedia } from './kho-media.ts';
import { boChiaSe, dangNhapGoogle, dangXuat, daChiaCho, dayCT, dayMedia, guiCongTrinh, hopNhan, keoCuaToi, keoMot, mocSua, ngheDangNhap, nguoiHienTai, sb, taiMedia, xoaCTXa, type NguoiDung, type ThuNhan } from './dongbo.ts';
import { Xem3D } from './xem3d.ts';
import { nanNet, oChung,
  datDai, datGoc, dinh, gocTrong, khepPhong, MAC_DINH_O, maMoi, moGoc, phongChuL, phongChuNhat, phongMau, tenGoc, tenTuong, TEN_MAU, tongKet,
  type MauHinh, type KhoaO, type KieuMo, CHU_O, kieuMoO, maTuDong, datSoO, giaTriO, trangThaiO, maO, soCanhO, rongCanhO, boDoNgang, boSoO,
  type CongTrinh, type LoaiO, type O, type Phong, type Vat, type KhoaVat, datSoVat, giaTriVat, trangThaiVat, tinhHoanThien, conThieu, CHU_THIEU, themDiem, xoaDiem, xoaTuong,
} from './mohinh.ts';

const KHOA = 'dbg:ve';
const homNay = () => new Date().toISOString().slice(0, 10);
const phongTrong = (ten: string): Phong => ({ id: maMoi(), ten, goc: [0, 0], tuong: [], khep: false, caoTran: 2700, day: 100, o: [] });
const ctMoi = (): CongTrinh => ({ id: maMoi(), ten: 'Công trình 1', phong: [phongTrong('Phòng 1')], suaLuc: homNay() });
function docLuu(): CongTrinh {
  try { const c = JSON.parse(localStorage.getItem(KHOA) || ''); if (c?.phong?.length) return c; } catch { /* bỏ qua */ }
  return ctMoi();
}
const m2 = (v: number) => v.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const MON_SO = ['cuaDi', 'cuaSo', 'oThoang', 'oTrong'];
type KhoaSoVat = KhoaVat | 'rong' | 'sau' | 'cao' | 'cachSan' | 'goc';

// Đọc tên cạnh: chữ cái đọc theo tên chữ tiếng Việt (A = a, B = bê, C = xê…), số đọc tiếng Việt
const CHU_ANH: Record<string, string> = { A: 'a', B: 'bê', C: 'xê', D: 'đê', E: 'e', F: 'ép', G: 'gờ', H: 'hát', I: 'i', J: 'gi', K: 'ca', L: 'lờ', M: 'mờ', N: 'nờ', O: 'o', P: 'pê', Q: 'cu', R: 'rờ', S: 'ét', T: 'tê', U: 'u', V: 'vê', W: 'vê kép', X: 'ích', Y: 'i dài', Z: 'dét' };
// Đọc mọi tên tường trong câu (VD "Cửa đi (tường A1–B)")
const docCau = (cau: string) => cau.replace(/\b[A-Z]\d*–[A-Z]\d*\b/g, m => docTen(m));
const docTen = (ten: string) => ten.replace(/[A-Z]/g, c => ' ' + (CHU_ANH[c] || c) + ' ').replace(/[–-]/g, ' ').replace(/\s+/g, ' ').trim();
const noiChu = (chu: string) => {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(chu.replace(/\s*\(\s*/g, ', ').replace(/\)/g, '').replace(/·/g, ',').replace(/≈/g, '').replace(/\s*,(\s*,)+/g, ',').replace(/\s*,\s*/g, ', '));
  u.lang = 'vi-VN'; u.rate = 1.05;
  const giong = speechSynthesis.getVoices().find(g => g.lang.toLowerCase().startsWith('vi'));
  if (giong) u.voice = giong;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
};
// Số còn thiếu ngoài conThieu: đồ đặt tự do (cách tường theo 2 chiều) và cầu thang (rộng, dài các vế)
type MucThieu = { loai: 'tuong' | 'o' | 'vat'; id: string; ten: string; khoa: string[]; chu?: Record<string, string> };
const KHOA_THANG: Record<string, string> = { r1: 'rộng vế 1', d1: 'dài', r2: 'rộng vế 2', d2: 'dài theo vế 2', khe: 'khe giữa 2 vế' };
const danhDau = (v: Vat, k: string) => { v.daDo = [...new Set([...(v.daDo || []), k])]; };
// Khoảng cách gần nhất tới tường theo mỗi trục của đồ: kcV (trước/sau), kcU (hai bên)
const kcTrucVat = (ph: Phong, vt: Vat) => {
  const ds = khoangCach(hinhPhong(ph).tuong, vt);
  const gan = (is: number[]) => ds.filter(x => is.includes(x.i)).sort((a, b) => a.kc - b.kc)[0];
  return { kcV: gan([0, 1]), kcU: gan([2, 3]) };
};
const conThieuDu = (ph: Phong): MucThieu[] => {
  const ds: MucThieu[] = conThieu(ph);
  for (const v of ph.vat || []) {
    const mon = MON[v.mon];
    if (v.tuong || !mon || mon.tran || mon.nhom === 'trangTri') continue;
    const da = v.daDo || [], khoa: string[] = [], chu: Record<string, string> = {};
    if (ph.khep) {
      const kc = kcTrucVat(ph, v);
      for (const k of ['kcU', 'kcV'] as const) {
        const x = kc[k];
        // dưới 5 mm = đang áp sát tường, không cần đo
        if (x && x.kc >= 5 && !da.includes(k)) { khoa.push(k); chu[k] = 'cách tường ' + tenTuong(ph, ph.tuong.findIndex(t => t.id === x.tuong)); }
      }
    }
    if (v.mon === 'cauThang') {
      const t = layThang(v);
      const ks = t.kieu === 'thang' ? ['r1', 'd1'] : t.kieu === 'L' ? ['r1', 'r2', 'd1', 'd2'] : t.kieu === 'U3' ? ['r1', 'd1', 'd2'] : t.kieu === 'xoan' ? ['d1'] : ['r1', 'r2', 'd1', 'khe'];
      for (const k of ks) if (!da.includes(k)) { khoa.push(k); chu[k] = t.kieu === 'thang' ? (k === 'r1' ? 'rộng' : 'dài') : t.kieu === 'xoan' ? 'đường kính' : t.kieu === 'U3' ? ({ r1: 'rộng vế', d1: 'dài tổng', d2: 'rộng tổng' } as any)[k] : KHOA_THANG[k]; }
    }
    if (khoa.length) ds.push({ loai: 'vat', id: v.id, ten: mon.ten, khoa, chu });
  }
  return ds;
};
const chuKhoa = (m: MucThieu, k: string) => m.chu?.[k] || CHU_THIEU[k] || k;
interface BanPhim { truoc?: () => void; nut2?: { ten: string; lam: () => void; bat?: boolean }; boPhan?: () => void; noi?: string; tieuDe: string; phu: string; xong: (v: number, tiep?: boolean) => void; ke?: () => void; boQua?: () => void; buoc?: string; donVi?: string; khac?: { ten: string; lam: () => void } }

// Biểu tượng nét tự vẽ
const I = (d: string) => html`<svg viewBox="0 0 24 24" class="ic"><path d=${d} /></svg>`;
const icKS = (d: string) => html`<svg viewBox="0 0 24 24" class="ic"><path d=${d} /></svg>`;
const IC_KS = {
  chup: icKS('M4 8h3l2-2.5h6L17 8h3v11H4zM12 9.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7'),
  ghim: icKS('M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11zM12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5'),
  sua: icKS('M4 6h16M4 12h10M4 18h7'),
  cot: icKS('M7 3h10v18H7zM7 8h10M7 16h10'),
  son: icKS('M4 4h13v5H4zM17 6.5h3v5h-8v3M11 14.5h2v6h-2z'),
  duToan: icKS('M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7'),
  thongTin: icKS('M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1'),
  latDoc: icKS('M3 12h18M7 9l5-5 5 5zM7 15l5 5 5-5z'),
  matDung: icKS('M4 4h16v16H4zM9 9h6v11H9z'),
  ghi: icKS('M4 20l4-1 11-11-3-3L5 16zM14 6l3 3'),
  xoay: icKS('M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5'),
  lat: icKS('M12 3v18M9 7L4 12l5 5zM15 7l5 5-5 5z'),
  nhan: icKS('M8 8h12v12H8zM4 16V4h12'),
  xoa: icKS('M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'),
  do2: icKS('M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2'),
  tran: icKS('M4 5h16M6 5v3h12V5M9 12h.01M15 12h.01M8 16h8'),
  tuong: icKS('M3 5h18v14H3zM3 10h18M3 14.5h18M9 5v5M15 10v4.5M9 14.5V19'),
  san: icKS('M6 7h14l-2 10H4zM10 7l-2 10M15 7l-2 10M5 12h14'),
};
const TB_DIM = [
  'Ẩn bớt kích thước · chỉ ghi số lòng trong sát tường',
  'DIM 1 · kích thước LÒNG TRONG từng cạnh (ghi ngoài tường) — chạm số để sửa',
  'DIM 2 · lòng trong + CHIA ĐOẠN theo cửa / đồ / thiết bị trên tường (ghi ngoài tường)',
  'DIM 3 · thêm kích thước PHỦ BÌ (mép ngoài) + cao trần — chạm số phủ bì để gõ, phần chênh dồn vào lòng trong',
];
const IC = {
  chon: I('M5 3l14 8-6 1.5L10 19z'),
  ve: I('M3 17h18v4H3zM5 17l4-4m2 4l4-4m2 4l3-3'),
  dat: I('M12 5v14M5 12h14'),
  do: I('M3 17L17 3l4 4L7 21zM7 13l2 2m2-6l2 2m2-6l2 2'),
  tong: I('M5 12l5 5L20 7'),
  hoan: I('M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3'),
  lam: I('M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3'),
  menu: I('M4 6h16M4 12h16M4 18h16'),
  khung: I('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'),
  xoa: I('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'),
  cot: I('M8 3h8v18H8zM8 8h8M8 16h8'),
};

export function App() {
  const [ct, setCtS] = useState<CongTrinh>(docLuu);
  const [idP, setIdPS] = useState(ct.phong[0].id);
  // Bản mới nhất giữ trong ref để thao tác liên tiếp (phím bấm nhanh) không đọc phải trạng thái cũ
  const ctR = useRef(ct), idR = useRef(idP);
  const setCtRaw = (c: CongTrinh) => { ctR.current = c; setCtS(c); };
  const setIdP = (id: string) => { idR.current = id; setIdPS(id); };
  const hien = () => ctR.current.phong.find(x => x.id === idR.current) || ctR.current.phong[0];
  const [cc, setCc] = useState<CongCu>(() => (ct.phong[0].tuong.length ? 'chon' : 've'));
  const [dim, setDim] = useState<0 | 1 | 2 | 3>(1);
  const [chon, setChon] = useState<Chon>(null);
  const [ban, setBanS] = useState<BanPhim | null>(null);
  // Số đang gõ giữ trong ref để phím bấm nhanh không bị mất
  const gtR = useRef('');
  const [gt, setGtS] = useState('');
  const datGt = (v: string) => {
    let x = v.replace(/,/g, '.').replace(/^0+(?=\d)/, '');
    const c = x.indexOf('.'); if (c >= 0) x = x.slice(0, c + 1) + x.slice(c + 1).replace(/\./g, '').slice(0, 2);
    gtR.current = x.slice(0, 7); setGtS(gtR.current);
  };
  const banR = useRef<BanPhim | null>(null);
  const setBan = (b: BanPhim | null) => { banR.current = b; datGt(''); setBanS(b); };
  // ✓ Xong: lưu số (nếu có) rồi đóng bàn phím. › Kế: lưu số (nếu có) rồi sang số kế tiếp.
  const xongSo = () => { const b = banR.current, v = +gtR.current; if (!b) return; if (gtR.current !== '' && v >= 0) b.xong(v, false); else { setBan(null); setSangSo(null); } };
  const keSo = () => { const b = banR.current, v = +gtR.current; if (!b) return; if (gtR.current !== '' && v >= 0) b.xong(v, true); else if (b.ke) b.ke(); else xongSo(); };
  const [sangSo, setSangSo] = useState<string | null>(null);
  const [datMon, setDatMon] = useState('cuaDi');
  const [nhomDat, setNhomDat] = useState<NhomMon>('ketCau');
  const [timDat, setTimDat] = useState('');
  const [bongVat, setBongVat] = useState<Vat | null>(null);
  const [htTab, setHtTab] = useState<'tran' | 'tuong' | 'san'>('tran');
  const [htT, setHtT] = useState(0);
  const [rai, setRai] = useState<{ mon: string; theo: 'soLuong' | 'khoangCach'; so: number }>({ mon: 'denRoi', theo: 'soLuong', so: 6 });
  const [bong, setBong] = useState<Bong | null>(null);
  const [nhac, setNhac] = useState<{ s: string; nut?: { ten: string; lam: () => void } } | null>(null);
  const [xem3d, setXem3d] = useState(false);
  const [menu, setMenu] = useState<'ct' | 'phong' | 'ht' | null>(null);
  const [moRong, setMoRong] = useState(false);
  const [phanDo, setPhanDo] = useState<3 | null>(null);   // Đo lần lượt: 3 = đang hỏi có kiểm chéo không
  const [tieng, setTieng] = useState(() => localStorage.getItem('dbg:tieng') !== '0');   // đọc tên cạnh khi đo lần lượt   // điện thoại: thẻ chọn gọn ⇄ bảng đầy đủ
  const [vua, setVua] = useState(0);
  const [thangBanS, setThangBanS] = useState<{ id: string; k: 'sua' | 'mc' } | null>(null);
  const thangBan = thangBanS && chon?.kieu === 'vat' && chon.id === thangBanS.id ? thangBanS.k : null;
  const setThangBan = (k: 'sua' | 'mc' | null, id?: string) => setThangBanS(k ? { id: id || (chon?.kieu === 'vat' ? chon.id : ''), k } : null);
  const [mcVe, setMcVe] = useState<number | null>(null);
  const [sapXep, setSapXep] = useState(false);
  const [laser, setLaser] = useState<Thuoc | null>(null);
  const kRef = useRef<Thuoc | null>(null);
  const [khaoSat, setKhaoSat] = useState<'ghim' | 'do2' | null>(null);
  const [moKS, setMoKS] = useState(false);
  const [moHT, setMoHT] = useState(false);   // điện thoại: H.thiện bung Trần/Tường/Sàn
  const [doDiem, setDoDiem] = useState<[number, number][]>([]);
  const [trang, setTrang] = useState<'caiDat' | 'duToan' | 'bangGia' | 'hoanThien' | 'dinhKem' | null>(null);
  const [dichDK, setDichDK] = useState<DichDK | null>(null);
  const [tangXemS, setTangXem] = useState<number | null>(null);
  // ---------- Tài khoản & đồng bộ ----------
  const [nguoi, setNguoi] = useState<NguoiDung | null>(null);
  const nguoiR = useRef<NguoiDung | null>(null); nguoiR.current = nguoi;
  const [db, setDb] = useState<{ tt: 'tat' | 'dang' | 'xong' | 'loi'; luc?: number; loi?: string }>({ tt: 'tat' });
  const [hop, setHop] = useState<ThuNhan[] | null>(null);
  const [moHop, setMoHop] = useState(false);
  const [, setVeLai] = useState(0);
  const daDay = useRef<Set<string>>(new Set(JSON.parse(localStorage.getItem('dbg:daDay') || '[]')));
  const luuDaDay = () => localStorage.setItem('dbg:daDay', JSON.stringify([...daDay.current].slice(-5000)));
  /** Đẩy ảnh / ghi âm của một công trình còn thiếu trên mây. */
  const dayMediaCT = async (c: CongTrinh) => {
    for (const d of c.dinhKem || []) {
      if (!d.noiDung.startsWith('ref:')) continue;
      const k = d.noiDung.slice(4);
      if (daDay.current.has(k)) continue;
      const v = await layMediaCho(k);
      if (!v) continue;
      await dayMedia(c.id, k, v); daDay.current.add(k); luuDaDay();
    }
  };
  const coTheDay = (c: CongTrinh) => c.quyenNhan !== 'xem';
  const laLoiQuyen = (e: any) => e?.code === '42501' || /row-level security/i.test(e?.message || '');
  /** Dọn sạch công trình + ảnh trên máy (khi đổi tài khoản / đăng xuất). Dữ liệu vẫn còn trong tài khoản. */
  const donMay = async () => {
    localStorage.removeItem(KHOA); localStorage.removeItem('dbg:kho'); localStorage.removeItem('dbg:daDay');
    daDay.current = new Set();
    await xoaHetMedia();
    const c = ctMoi();
    lich.current = { lui: [], toi: [] };
    setCtRaw(c); setIdP(c.phong[0].id); setChon(null); setBan(null); setSapXep(false); setCc('ve'); setVua(v => v + 1);
  };
  /** Đẩy một công trình; nếu mã trùng công trình của tài khoản khác: bản mở từ file thì tách mã mới, còn lại gỡ khỏi máy. */
  const dayAnToan = async (c: CongTrinh): Promise<CongTrinh | null> => {
    try { await dayCT(c); return c; }
    catch (e) {
      if (!laLoiQuyen(e) || c.nhanTu) throw e;
      if (c.tuFile) { const moi = { ...c, id: maMoi(), tuFile: undefined, capNhat: Date.now() }; await dayCT(moi); return moi; }
      return null;
    }
  };
  /** Kéo bản trên mây về, đẩy bản trên máy lên; bản nào sửa sau thắng. */
  /** Công trình chưa có gì (chưa vẽ tường, chưa đính kèm, chưa ghim). */
  const trong = (c: CongTrinh) => c.phong.every(x => !x.tuong.length) && !(c.dinhKem || []).length && !(c.ghim || []).length;
  const dongBoHet = async (moMoiNhat = false) => {
    const n = nguoiR.current; if (!n) return;
    setDb({ tt: 'dang' });
    try {
      const xa = await keoCuaToi(n.id);
      const kho = docKho();
      const hienTai = ctR.current;
      let thayHienTai: CongTrinh | null = null;
      for (const r of xa) {
        if (r.xoa) { delete kho[r.id]; continue; }
        const L = r.id === hienTai.id ? hienTai : kho[r.id];
        const moiHon = !L || mocSua(r.du_lieu) > mocSua(L);
        if (moiHon) { if (r.id === hienTai.id) thayHienTai = r.du_lieu; else kho[r.id] = r.du_lieu; }
      }
      ghiKho(kho);
      const xaMoc = new Map(xa.map(r => [r.id, mocSua(r.du_lieu)]));
      const go: string[] = [];
      let hienTaiMoi: CongTrinh | null = null;
      for (const c of [...Object.values(kho), thayHienTai ? null : hienTai]) {
        if (!c || !coTheDay(c) || c.nhanTu || trong(c)) continue;
        let x: CongTrinh | null = c;
        if (!xaMoc.has(c.id) || mocSua(c) > (xaMoc.get(c.id) || 0)) x = await dayAnToan(c);
        const laHT = c === hienTai;
        if (!x) { go.push(c.ten); if (laHT) hienTaiMoi = ctMoi(); else delete kho[c.id]; continue; }
        if (x.id !== c.id) { if (laHT) hienTaiMoi = x; else { delete kho[c.id]; kho[x.id] = x; } }
        await dayMediaCT(x);
      }
      ghiKho(kho);
      if (hienTaiMoi) { lich.current = { lui: [], toi: [] }; setCtRaw(hienTaiMoi); setIdP(hienTaiMoi.phong[0].id); setChon(null); setVua(v => v + 1); }
      if (go.length) setNhac({ s: `Đã gỡ khỏi máy ${go.length} công trình của tài khoản khác (${go.join(', ')})` });
      if (hienTai.nhanTu && coTheDay(hienTai)) { await dayCT(hienTai); await dayMediaCT(hienTai); }
      if (thayHienTai) { lich.current = { lui: [], toi: [] }; setCtRaw(thayHienTai); setIdP(thayHienTai.phong[0].id); setChon(null); setVua(v => v + 1); setNhac({ s: '☁ Đã lấy bản mới hơn từ tài khoản' }); }
      // Vừa đăng nhập mà trên màn đang là công trình trống → mở công trình sửa gần nhất của tài khoản
      const dangMo = thayHienTai || hienTaiMoi || hienTai;
      const ganNhat = Object.values(kho).filter(c => !trong(c) && !c.nhanTu).sort((a, b) => mocSua(b) - mocSua(a))[0];
      if (moMoiNhat && trong(dangMo) && !dangMo.nhanTu && ganNhat) {
        delete kho[ganNhat.id]; ghiKho(kho);
        lich.current = { lui: [], toi: [] }; setCtRaw(ganNhat); setIdP(ganNhat.phong[0].id); setChon(null); setSapXep(false); setCc('chon'); setVua(v => v + 1);
        const conLai = Object.keys(kho).length;
        setNhac({ s: `☁ Đã mở "${ganNhat.ten}"${conLai ? ` · còn ${conLai} công trình khác trong menu ≡` : ''}` });
      }
      setDb({ tt: 'xong', luc: Date.now() });
      hopNhan(n.email).then(setHop).catch(() => {});
    } catch (e: any) { setDb({ tt: 'loi', loi: e?.message || String(e) }); }
  };
  useEffect(() => {
    chuyenMediaCu();
    const bo = ngheMedia(() => setVeLai(t => t + 1));
    datTaiXa(k => nguoiR.current ? taiMedia(ctR.current.id, k) : Promise.resolve(null));
    datDayXa((k, v) => {
      if (!nguoiR.current || !coTheDay(ctR.current)) return;
      const c = ctR.current;
      dayCT(c).then(() => dayMedia(c.id, k, v)).then(() => { daDay.current.add(k); luuDaDay(); }).catch(() => {});
    });
    nguoiHienTai().then(setNguoi);
    const sub = ngheDangNhap(setNguoi);
    return () => { bo(); sub.unsubscribe(); };
  }, []);
  useEffect(() => {
    if (!nguoi) { setDb({ tt: 'tat' }); setHop(null); return; }
    (async () => {
      const cu = localStorage.getItem('dbg:chu');
      if (cu && cu !== nguoi.id) { await donMay(); setNhac({ s: 'Đã đổi tài khoản — đang tải công trình của ' + nguoi.email }); }
      localStorage.setItem('dbg:chu', nguoi.id);
      await dongBoHet(true);
    })();
  }, [nguoi?.id]);
  // Mỗi lần sửa: chờ 2 giây yên rồi đẩy lên
  useEffect(() => {
    if (!nguoi || !coTheDay(ct) || trong(ct)) return;
    const t = setTimeout(async () => {
      setDb(d => ({ ...d, tt: 'dang' }));
      try {
        if (ct.nhanTu) { const r = await keoMot(ct.id); if (r && mocSua(r.du_lieu) > mocSua(ct)) { setDb({ tt: 'loi', loi: 'Người khác vừa sửa công trình này — mở lại từ Hộp nhận để lấy bản mới' }); return; } }
        const x = await dayAnToan(ct);
        if (!x) { setNhac({ s: `"${ct.ten}" thuộc tài khoản khác — đã gỡ khỏi máy` }); lich.current = { lui: [], toi: [] }; const m = ctMoi(); setCtRaw(m); setIdP(m.phong[0].id); setChon(null); setVua(v => v + 1); setDb({ tt: 'xong', luc: Date.now() }); return; }
        if (x.id !== ct.id) { setCtRaw(x); return; }
        await dayMediaCT(x); setDb({ tt: 'xong', luc: Date.now() });
      } catch (e: any) { setDb({ tt: 'loi', loi: e?.message || String(e) }); }
    }, 2000);
    return () => clearTimeout(t);
  }, [ct, nguoi?.id]);
  // Mở lại tab / có mạng lại thì đồng bộ
  useEffect(() => {
    const f = () => { if (document.visibilityState === 'visible' && nguoiR.current) dongBoHet(); };
    document.addEventListener('visibilitychange', f); window.addEventListener('online', f);
    return () => { document.removeEventListener('visibilitychange', f); window.removeEventListener('online', f); };
  }, []);
  const dangNhap = async () => {
    const { error } = await dangNhapGoogle();
    if (error) setNhac({ s: 'Chưa đăng nhập được: ' + error.message });
  };
  const thoat = async () => {
    if (!confirm('Đăng xuất? Công trình vẫn nằm trong tài khoản; máy này sẽ được dọn sạch cho người khác dùng.')) return;
    setMenu(null);
    try { if (coTheDay(ctR.current)) { await dayAnToan(ctR.current); await dayMediaCT(ctR.current); } } catch { /* vẫn đăng xuất */ }
    await dangXuat();
    localStorage.removeItem('dbg:chu');
    await donMay();
    setNhac({ s: 'Đã đăng xuất và dọn máy' });
  };
  const guiNguoi = async () => {
    if (!nguoi) { setNhac({ s: 'Đăng nhập Google trước để gửi công trình cho người khác' }); return; }
    const email = prompt('Gửi công trình này cho ai? (email Google của người vẽ / người đo)');
    if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) return;
    const ghiChu = prompt('Lời nhắn kèm (không bắt buộc):', '') || '';
    const sua2 = confirm('Cho người nhận SỬA công trình này?\nOK = được sửa (người vẽ hoàn thiện) · Hủy = chỉ xem');
    try {
      await guiCongTrinh(ctR.current, email, sua2 ? 'sua' : 'xem', ghiChu, nguoi.email);
      await dayMediaCT(ctR.current);
      setNhac({ s: `✓ Đã gửi cho ${email.trim()} — họ đăng nhập là thấy trong Hộp nhận` });
    } catch (e: any) { setNhac({ s: 'Gửi không được: ' + (e?.message || e) }); }
    setMenu(null);
  };
  const moThuNhan = (t: ThuNhan) => {
    if (!t.cong_trinh) { setNhac({ s: 'Công trình này đã bị người gửi xoá' }); return; }
    const c: CongTrinh = { ...t.cong_trinh.du_lieu, nhanTu: t.gui_boi || '?', quyenNhan: t.quyen };
    const kho = docKho();
    if (ctR.current.id !== c.id) kho[ctR.current.id] = { ...ctR.current, suaLuc: homNay() };
    delete kho[c.id];
    try { ghiKho(kho); } catch { setNhac({ s: 'Bộ nhớ máy đầy' }); return; }
    lich.current = { lui: [], toi: [] };
    setCtRaw(c); setIdP(c.phong[0].id); setChon(null); setMoHop(false); setMenu(null); setSapXep(false); setCc(c.phong[0].tuong.length ? 'chon' : 've'); setVua(v => v + 1);
    setNhac({ s: `Đã mở "${c.ten}" của ${c.nhanTu}${c.quyenNhan === 'xem' ? ' (chỉ xem — sửa trên máy này không gửi lại)' : ' — sửa sẽ tự lưu cho cả hai'}` });
  };
  const xemChiaSe = async () => {
    const ds = await daChiaCho(ctR.current.id).catch(() => []);
    if (!ds.length) { setNhac({ s: 'Công trình này chưa gửi cho ai' }); return; }
    const bo = prompt(`Đã gửi cho:\n${ds.map((x, i) => `${i + 1}. ${x.email} (${x.quyen === 'sua' ? 'được sửa' : 'chỉ xem'})`).join('\n')}\n\nGõ số thứ tự để THU HỒI (bỏ trống = giữ nguyên):`);
    const i = Number(bo) - 1;
    if (ds[i]) { await boChiaSe(ctR.current.id, ds[i].email).catch(() => {}); setNhac({ s: `Đã thu hồi quyền của ${ds[i].email}` }); }
  };
  void sb;
  const [mdT, setMdT] = useState<number | null>(null);      // tường đang xem mặt đứng
  const [cgJ, setCgJ] = useState<number | null>(null);      // góc đang hỏi cột góc
  const [cgSo, setCgSo] = useState<[number, number]>([100, 100]);
  const [veKieu, setVeKieu] = useState<'tuong' | 'daGiac' | 'net'>('net');
  const [hienGoc, setHienGoc] = useState(false);
  const lich = useRef<{ lui: string[]; toi: string[] }>({ lui: [], toi: [] });

  const p = ct.phong.find(x => x.id === idP) || ct.phong[0];
  const tangXem = sapXep && tangXemS !== null ? tangXemS : (p.tang || 0);
  const soTang = Math.max(ct.soTang || 1, ...ct.phong.map(x => (x.tang || 0) + 1));
  const phongTang = ct.phong.filter(x => (x.tang || 0) === tangXem);
  useEffect(() => {
    try { localStorage.setItem(KHOA, JSON.stringify(ct)); } catch { setNhac({ s: 'Bộ nhớ máy đầy — xoá bớt ảnh/ghi âm đính kèm' }); }
  }, [ct]);
  apMacDinh(ct); apVatLieuThem(ct);
  useEffect(() => { if (!nhac) return; const t = setTimeout(() => setNhac(null), nhac.nut ? 7000 : 3500); return () => clearTimeout(t); }, [nhac]);

  /** Sửa công trình qua bản sao, có ghi lịch sử để hoàn tác. */
  const sua = (f: (c: CongTrinh, ph: Phong) => void) => {
    const truoc = JSON.stringify(ctR.current);
    const c: CongTrinh = JSON.parse(truoc);
    const ph = c.phong.find(x => x.id === hien().id)!;
    f(c, ph);
    c.suaLuc = homNay(); c.capNhat = Date.now();
    lich.current.lui.push(truoc); if (lich.current.lui.length > 200) lich.current.lui.shift();
    lich.current.toi = [];
    setCtRaw(c);
  };
  const hoanTac = (lai = false) => {
    const L = lich.current, tu = lai ? L.toi : L.lui, ve = lai ? L.lui : L.toi;
    const s = tu.pop(); if (!s) return;
    ve.push(JSON.stringify(ctR.current));
    const c = JSON.parse(s) as CongTrinh;
    c.capNhat = Date.now();
    setCtRaw(c);
    if (!c.phong.some(x => x.id === idR.current)) setIdP(c.phong[0].id);
    setChon(null); setBan(null); setSangSo(null); setBong(null); setBongVat(null);
  };

  // ---------- Cột góc ----------
  const cotMd = () => ct.cotGocMacDinh || 100;
  const chamCot = (j: number) => {
    const ph = hien(), n = ph.tuong.length, co = !!cotGoc(ph, j), d = cotMd();
    sua((_, p2) => { const a = p2.cotGoc || []; while (a.length < n) a.push(null); a[j] = co ? null : [d, d]; p2.cotGoc = a; });
    setNhac({ s: co ? `Góc ${tenGoc(j, ph)}: thu cột bằng tường` : `Góc ${tenGoc(j, ph)}: cột đưa ra ${d}` });
  };
  const datMoiCot = (ra: boolean) => {
    const ph = hien(), n = ph.tuong.length, d = cotMd();
    let k = 0;
    sua((_, p2) => { p2.cotGoc = Array.from({ length: n }, (_, j) => { const g = gocTrong(p2, j); const ok = ra && g !== null && Math.abs(g - 180) >= 1; if (ok) k++; return ok ? [d, d] as [number, number] : null; }); });
    setNhac({ s: ra ? `⇱ Đưa ra ${k} góc (${d} — số ước, đo lần lượt sẽ hỏi)` : `⇲ Thu mọi góc về bằng tường` });
  };
  const doiCc = (k: CongCu) => {
    setKhaoSat(null); setDoDiem([]);
    setCc(k); setBong(null); setBongVat(null); setBan(null); setSangSo(null); setMenu(null); setMdT(null); setCgJ(null);
    if (k === 've' || k === 'dat' || k === 'cot') setChon(null);
    if (k === 'dat' && datMon === 'cot') { setDatMon('cuaDi'); setNhomDat('ketCau'); }   // Đặt luôn mở bình thường, không dính cột
    if (k === 'cot' && !hien().khep) setNhac({ s: 'Khép phòng trước rồi mới đặt cột góc.' });
    if (k === 'do') batDauDo();
  };

  // Đo lần lượt: đọc to tên chỗ đang hỏi ("Tường A B")
  useEffect(() => {
    if (!ban?.noi || !tieng) return;
    noiChu(ban.noi);
  }, [ban?.noi, ban?.tieuDe, tieng]);
  // ---------- Nhập số ----------
  /** DIM 3: gõ kích thước phủ bì của một tường — trừ phần dày tường ở hai góc rồi ghi vào lòng trong. */
  const moSoNgoai = (idT: string, ngoai: number) => {
    const ph = hien(), i = ph.tuong.findIndex(t => t.id === idT);
    if (i < 0) return;
    const bu = ngoai - ph.tuong[i].dai;   // phần dày tường hai đầu
    setSangSo(idT); setChon({ kieu: 'tuong', id: idT });
    setBan({
      tieuDe: 'Phủ bì ' + tenTuong(ph, i), phu: `${ph.ten} · mép ngoài (lòng trong = phủ bì − ${Math.round(bu)})`,
      xong: v => {
        const trong = Math.round(v - bu);
        if (trong < 10) { setNhac({ s: 'Số phủ bì nhỏ hơn bề dày tường hai đầu.' }); return; }
        let lech = 0;
        sua((_, p2) => { lech = datDai(p2, idT, trong); });
        setNhac({ s: lech > 5 ? `Đã ghi lòng trong ${trong} — các số đo chưa khép, lệch ${Math.round(lech)} mm` : `Phủ bì ${Math.round(v)} ⇒ lòng trong ${trong}` });
        setBan(null); setSangSo(null);
      },
    });
  };
  const moSo = (idT: string, tuDo = false) => {
    const ph = hien();
    const i = ph.tuong.findIndex(t => t.id === idT);
    if (i < 0) return;
    setSangSo(idT); setChon({ kieu: 'tuong', id: idT });
    const chuaDo = ph.tuong.filter(t => !t.daDo).length;
    setBan({
      noi: tuDo ? 'Tường ' + docTen(tenTuong(ph, i)) : undefined,
      tieuDe: 'Tường ' + tenTuong(ph, i), phu: ph.ten + ' · đo mặt trong',
      buoc: tuDo ? `Phần 1/3 · Đo nhanh · ${chuaDo ? `còn ${chuaDo} tường chưa đo` : 'sửa lại tường này'}` : undefined,
      boPhan: tuDo ? () => sangChiTiet() : undefined,
      xong: (v, tiep) => {
        if (v < 10) { setNhac({ s: 'Số đo tường phải lớn hơn 0.' }); return; }
        let lech = 0;
        sua((_, p2) => { lech = datDai(p2, idT, v); });
        if (lech > 5) setNhac({ s: `Các số đo chưa khép: lệch ${Math.round(lech)} mm. Kiểm lại một cạnh.` });
        if (tiep) keTiep(idT, tuDo);
        else if (tuDo && !ph.tuong.some(t => !t.daDo && t.id !== idT)) doTran(idT);   // tường cuối → hỏi cao trần
        else { setBan(null); setSangSo(null); setChon({ kieu: 'tuong', id: idT }); if (tuDo) setCc('chon'); }
      },
      ke: () => keTiep(idT, tuDo, tuDo),
    });
  };
  // Tường kế tiếp (Tab / › Kế). Khi đo lần lượt thì nhảy tới tường chưa đo kế tiếp.
  const keTiep = (idT: string, tuDo: boolean, boQua = false) => {
    const ph = hien();
    const i = ph.tuong.findIndex(t => t.id === idT);
    const n = ph.tuong.length;
    let j = -1;
    for (let k = 1; k <= n; k++) { const t = ph.tuong[(i + k) % n]; if ((!tuDo || !t.daDo) && !(boQua && t.id === idT)) { j = (i + k) % n; break; } }
    if (j < 0) {
      setBan(null); setSangSo(null);
      if (tuDo) doTran(idT);
    } else moSo(ph.tuong[j].id, tuDo);
  };
  /** Đo lần lượt mọi số còn ước của cả công trình, bỏ qua được từng số. */
  // Đo lần lượt các số còn thiếu. tuy.phong: chỉ một phòng; tuy.sau: gọi khi hết (thay cho thông báo)
  type TuyThieu = { phong?: string; boTuong?: boolean; nhan?: string; sau?: () => void };
  const doThieu = (bo: Set<string> = new Set(), tuy: TuyThieu = {}) => {
    const dsPhong = ctR.current.phong.filter(x => !tuy.phong || x.id === tuy.phong);
    const dsThieu = (x: Phong) => conThieuDu(x).filter(m => !(tuy.boTuong && m.loai === 'tuong'));
    for (const ph of dsPhong) for (const m of dsThieu(ph)) for (const k of m.khoa) {
      const khoa = m.id + ':' + k;
      if (bo.has(khoa)) continue;
      const tongSo = dsPhong.reduce((s, x) => s + dsThieu(x).reduce((a, y) => a + y.khoa.filter(z => !bo.has(y.id + ':' + z)).length, 0), 0);
      if (ph.id !== idR.current) { setIdP(ph.id); setVua(v => v + 1); }
      setChon(m.loai === 'tuong' ? { kieu: 'tuong', id: m.id } : { kieu: m.loai, id: m.id } as any);
      const o = ph.o.find(x => x.id === m.id), vt = (ph.vat || []).find(x => x.id === m.id), t = ph.tuong.find(x => x.id === m.id);
      const diem = vt ? MON[vt.mon]?.kieu === 'tuongDiem' : false;
      const laKc = k === 'kcU' || k === 'kcV', laThang = k in KHOA_THANG;
      const hienTai = t ? t.dai : o ? giaTriO(ph, o, k as KhoaO) : vt && laKc ? kcTrucVat(ph, vt)[k]?.kc ?? 0 : vt && laThang ? layThang(vt)[k as keyof Thang] as number : vt ? giaTriVat(ph, vt, 'cachDau', !diem) : 0;
      setBan({
        noi: docCau(m.loai === 'tuong' ? m.ten : `${m.ten}, ${chuKhoa(m, k)}`),
        tieuDe: `${m.ten} · ${chuKhoa(m, k)}`, phu: `${ph.ten} · hiện ≈${Math.round(hienTai)}`, buoc: tuy.nhan ? `${tuy.nhan} · còn ${tongSo} số` : `còn ${tongSo}`,
        boPhan: tuy.sau,
        xong: v => {
          sua(c => {
            const p2 = c.phong.find(x => x.id === ph.id)!;
            if (m.loai === 'tuong') datDai(p2, m.id, v);
            else if (m.loai === 'o') { const x = p2.o.find(q => q.id === m.id); if (x) datSoO(p2, x, k as KhoaO, v); }
            else {
              const x = (p2.vat || []).find(q => q.id === m.id); if (!x) return;
              if (laKc) { const kc = kcTrucVat(p2, x)[k as 'kcU' | 'kcV']; if (kc) { x.x = Math.round(x.x! + kc.d[0] * (kc.kc - v)); x.y = Math.round(x.y! + kc.d[1] * (kc.kc - v)); } danhDau(x, k); }
              else if (laThang) { const t2: Thang = JSON.parse(JSON.stringify(layThang(x))); (t2 as any)[k] = Math.round(v); apThang(x, t2); danhDau(x, k); }
              else datSoVat(p2, x, 'cachDau', v, diem);
            }
          });
          doThieu(bo, tuy);
        },
        ke: () => { bo.add(khoa); doThieu(bo, tuy); }, boQua: () => { bo.add(khoa); doThieu(bo, tuy); },
      });
      return;
    }
    setBan(null); setChon(null);
    if (tuy.sau) { tuy.sau(); return; }
    setNhac({ s: bo.size ? `Đã đi hết — còn ${bo.size} số bỏ qua` : '✓ Đã đo đủ mọi số' });
  };
  const chamNen = (q: [number, number]) => {
    if (khaoSat === 'do2') { setDoDiem(d => d.length >= 2 ? [q] : [...d, q]); return; }
    if (khaoSat === 'ghim') {
      const id = maMoi();
      const so = (ct.ghim || []).filter(g => g.phong === p.id).length + 1;
      sua(c => { (c.ghim ||= []).push({ id, phong: p.id, x: Math.round(q[0]), y: Math.round(q[1]) }); });
      setKhaoSat(null);
      setDichDK({ loai: 'ghim', id, phong: p.id, ten: `Ghim ${so} · ${p.ten}` }); setTrang('dinhKem');
    }
  };
  const doCheo = () => {
    const ph = hien(), n = ph.tuong.length;
    if (!ph.khep || n < 4) { setNhac({ s: 'Đo chéo cần phòng khép kín từ 4 tường' }); return; }
    const chon2 = prompt(`Đo chéo giữa 2 góc cách nhau một góc (VD: ${tenGoc(0, ph)}${tenGoc(2, ph)}). Nhập tên 2 góc:`, tenGoc(0, ph) + tenGoc(2, ph));
    if (!chon2) return;
    const ten = chon2.toUpperCase().replace(/[^A-Z]/g, '');
    let i = -1;
    for (let k = 0; k < n; k++) { const a = tenGoc(k, ph), b = tenGoc((k + 2) % n, ph); if (ten === a + b || ten === b + a) { i = k; break; } }
    if (i < 0) { setNhac({ s: 'Chọn 2 góc cách nhau đúng một góc, VD ' + tenGoc(0, ph) + tenGoc(2, ph) }); return; }
    const a = ph.tuong[i].dai, b = ph.tuong[(i + 1) % n].dai, j = (i + 1) % n;
    setBan({
      tieuDe: `Đường chéo ${tenGoc(i, ph)}–${tenGoc((i + 2) % n, ph)}`, phu: `${ph.ten} · phòng tự nắn góc ${tenGoc(j, ph)} cho khớp`,
      xong: d => {
        const cos = (a * a + b * b - d * d) / (2 * a * b);
        if (!(cos > -1 && cos < 1)) { setNhac({ s: `Đường chéo phải nằm giữa ${Math.round(Math.abs(a - b))} và ${Math.round(a + b)}` }); return; }
        const g = Math.acos(cos) * 180 / Math.PI;
        let lech = 0;
        sua((_, p2) => { lech = datGoc(p2, j, g); });
        setBan(null);
        setNhac({ s: `Đã nắn góc ${tenGoc(j, ph)} = ${(Math.round(g * 10) / 10).toLocaleString('vi-VN')}°${lech > 5 ? ` · còn hở ${Math.round(lech)} mm` : ''}` });
      },
    });
  };
  const bamLaser = async () => {
    if (laser) {
      const chon = prompt(`${laser.ten} (${laser.kieu === 'bosch' ? 'Bosch' : laser.kieu === 'disto' ? 'Leica DISTO' : laser.daHoc() ? 'đã dạy' : 'loại chung'})\n1 = Ngắt thước\n2 = Dạy lại cách đọc số`, '1');
      if (chon === '1') { laser.ngat(); setLaser(null); }
      else if (chon === '2') { laser.quen(); setNhac({ s: 'Đã quên cách đọc cũ — bấm đo trên thước, app sẽ hỏi số' }); }
      return;
    }
    if (!coBluetooth()) { setNhac({ s: laIOS() ? 'Safari trên iPhone không có Bluetooth web — mở app này bằng trình duyệt Bluefy (miễn phí trên App Store)' : 'Trình duyệt này không có Bluetooth — dùng Chrome hoặc Edge trên Android/máy tính' }); return; }
    let dangHoi = false;
    try {
      const k: Thuoc = await ketNoiLaser(mm => {
        const b = banR.current;
        if (b) { b.xong(mm); setNhac({ s: `📏 ${mm} mm từ thước` }); }
        else setNhac({ s: `📏 Thước đo ${mm} mm — mở ô số (chạm số trên tường) để nhận` });
      }, () => { setLaser(null); setNhac({ s: 'Thước laser đã ngắt' }); }, hex => {
        if (dangHoi) return;
        dangHoi = true;
        setTimeout(() => {
          const v = prompt(`Thước gửi số app chưa biết đọc (${hex}).\nGõ số ĐANG HIỆN trên màn thước (mm, VD 2345) để app học cách đọc:`);
          const mm = v ? Math.round(parseFloat(v.replace(',', '.')) * (/[.,]/.test(v) && parseFloat(v) < 100 ? 1000 : 1)) : 0;
          if (mm > 0) {
            const kq = kRef.current?.day(mm);
            setNhac({ s: kq === 'ok' ? '✓ Đã học cách đọc thước này — từ giờ số tự vào' : kq === 'them' ? 'Gần được rồi — đo thêm MỘT lần khác khoảng cách để app chắc chắn' : 'Không tìm thấy số đó trong gói tin — thử đo lại, gõ đúng số trên màn thước' });
          }
          dangHoi = false;
        }, 50);
      });
      kRef.current = k;
      setLaser(k);
      setNhac({ s: `✓ Đã nối ${k.ten}${k.kieu === 'bosch' ? ' (Bosch)' : k.kieu === 'disto' ? ' (Leica DISTO)' : ''} — bấm đo trên thước, số tự vào ô đang nhập` });
    } catch (e: any) { if (e?.name !== 'NotFoundError') setNhac({ s: 'Không nối được thước: ' + (e?.message || e) }); }
  };
  const ketThucDo = (s?: string) => { setPhanDo(null); setBan(null); setSangSo(null); setCc('chon'); if (s) setNhac({ s }); };
  // Hết 3 phần: đọc "Đã đo xong các cạnh …" rồi mở Tổng kết
  const xongDo = (s?: string) => {
    const ph = hien();
    setPhanDo(null); setBan(null); setSangSo(null); setChon(null); setCc('tong');
    if (s) setNhac({ s });
    if (tieng) noiChu('Đã đo xong các cạnh ' + ph.tuong.map((_, k) => docTen(tenGoc(k, ph))).join(', '));
  };
  // Phần 2/3: cửa, ô, đồ còn số ước trên bản vẽ của phòng này; hết thì sang Phần 3/3
  const sangChiTiet = () => {
    const ph = hien();
    setBan(null); setSangSo(null);
    const tiep = () => { setBan(null); setSangSo(null); setChon(null); setPhanDo(3); };
    if (conThieuDu(ph).some(m => m.loai !== 'tuong')) doThieu(new Set(), { phong: ph.id, boTuong: true, nhan: 'Phần 2/3 · Đo chi tiết', sau: tiep });
    else tiep();
  };
  // Đo nhanh: hỏi cao trần ngay sau tường cuối, cùng bàn phím
  const doTran = (idTruoc?: string) => {
    const ph = hien();
    setSangSo(null); setChon(null);
    const sangKiem = sangChiTiet;
    setBan({
      noi: 'Cao trần', tieuDe: ph.ten + ' · Cao trần', phu: 'Đo đứng giữa phòng · từ sàn lên trần · hiện ' + ph.caoTran, buoc: 'Phần 1/3 · Đo nhanh',
      truoc: idTruoc ? () => moSo(idTruoc, true) : undefined,
      nut2: { ten: '⊓ Có giật cấp', bat: ph.tran === 'giat', lam: () => { sua((_, p2) => { p2.tran = p2.tran === 'giat' ? 'phang' : 'giat'; }); doTran(idTruoc); } },
      xong: v => {
        if (v < 1500 || v > 10000) { setNhac({ s: 'Cao trần phải từ 1500 đến 10000 mm.' }); return; }
        sua((_, p2) => { p2.caoTran = Math.round(v); });
        sangKiem();
      },
      boQua: sangKiem, boPhan: sangKiem,
    });
  };
  const doKiem = () => {
    const ph = hien();
    if (!ph.tuong.length) { ketThucDo(); return; }
    const i = Math.floor(Math.random() * ph.tuong.length), t = ph.tuong[i], ten = tenTuong(ph, i), cu = Math.round(t.dai);
    setChon({ kieu: 'tuong', id: t.id }); setSangSo(t.id);
    setBan({
      noi: 'Đo kiểm, tường ' + docTen(ten), tieuDe: '🔍 Tường ' + ten, phu: ph.ten + ' · đo kiểm, không đổi hình', buoc: 'Phần 3/3 · Kiểm chéo số tự tính',
      xong: v => {
        const d = Math.round(v - cu), sd = (d > 0 ? '+' : '') + d, ad = Math.abs(d);
        sua(c => { (c.kiemCheo ||= []).push({ phong: ph.id, tuong: t.id, ten, do: Math.round(v), cu, luc: Date.now() }); });
        xongDo(ad <= 5 ? `✓ Đo kiểm tường ${ten}: lệch ${sd} mm — khớp`
          : ad < 20 ? `Đo kiểm tường ${ten}: ${Math.round(v)} so với ${cu} — lệch ít ${sd} mm`
          : `⚠ Đo kiểm tường ${ten}: ${Math.round(v)} so với ${cu} — lệch ${sd} mm. Nên đo lại các tường hoặc góc.`);
      },
      boQua: () => xongDo(),
    });
  };
  useEffect(() => { if (cc !== 'do') setPhanDo(null); }, [cc]);
  const batDauDo = () => {
    const ph = hien();
    if (!ph.tuong.length) { setNhac({ s: 'Vẽ phòng trước rồi mới đo lần lượt.' }); setCc('ve'); return; }
    const t = ph.tuong.find(t => !t.daDo);
    setCc('do');
    if (!t) { doTran(ph.tuong[ph.tuong.length - 1].id); return; }
    setPhanDo(null);
    moSo(t.id, true);
  };

  // ---------- Vẽ ----------
  const onVe = (s: { tu: [number, number] | null; huong: number; dai: number; khep: boolean }) => {
    if (s.khep) { khepVaBao(); return; }
    sua((_, ph) => {
      if (s.tu) ph.goc = s.tu;
      ph.tuong.push({ id: maMoi(), huong: s.huong, dai: s.dai, daDo: false });
    });
  };
  /** Vẽ phác: nắn nét tay thành tường; nét khép thì khép luôn phòng. */
  const onNet = (net: [number, number][], khepTu: number) => {
    const r = nanNet(net, khepTu);
    if (!r) { setNhac({ s: 'Nét ngắn quá — vẽ to hơn, mỗi cạnh một nét thẳng.' }); return; }
    sua((_, ph) => {
      ph.goc = r.goc; ph.khep = false; ph.o = []; ph.vat = [];
      ph.tuong = r.tuong.map(t => ({ id: maMoi(), huong: t.huong, dai: t.dai, daDo: false }));
      if (r.khep) khepPhong(ph, true);
    });
    if (r.khep) { setCc('chon'); setNhac({ s: `✓ Đã nắn nét thành ${hien().tuong.length} tường — chạm số trên tường để nhập kích thước thật`, nut: { ten: 'Đo lần lượt', lam: batDauDo } }); }
    else { setVeKieu('tuong'); setNhac({ s: `Đã nắn ${r.tuong.length} tường — nét chưa về điểm đầu. Kéo tiếp từ chấm cam về vòng xanh để khép.` }); }
  };
  const khepVaBao = () => {
    if (hien().tuong.length < 2) { setNhac({ s: 'Cần ít nhất 2 tường để khép phòng.' }); return; }
    sua((_, ph) => khepPhong(ph, veKieu !== 'daGiac'));
    setCc('chon');
    setNhac({ s: `✓ Đã khép ${p.ten} — chạm số trên tường để nhập kích thước`, nut: { ten: 'Đo lần lượt', lam: batDauDo } });
  };
  const mau = (loai: 'cn' | 'l' | MauHinh) => {
    const ten = loai === 'cn' ? 'chữ nhật' : loai === 'l' ? 'chữ L' : TEN_MAU[loai].toLowerCase();
    if (p.tuong.length && !confirm(`Thay ${p.ten} bằng phòng ${ten} mới?`)) return;
    sua((_, ph) => {
      const m = loai === 'cn' ? phongChuNhat([0, 0], 4000, 3000, ph.ten) : loai === 'l' ? phongChuL([0, 0], 5000, 4000, 2000, 1500, ph.ten) : phongMau(loai, ph.ten);
      ph.goc = m.goc; ph.tuong = m.tuong; ph.khep = true; ph.o = []; ph.vat = [];
    });
    setVua(v => v + 1); setCc('chon');
    setNhac({ s: 'Chạm số trên từng tường để nhập kích thước thật', nut: { ten: 'Đo lần lượt', lam: batDauDo } });
  };
  // ---------- Góc ----------
  const moGocBan = (j: number) => {
    const ph = hien();
    const g = gocTrong(ph, j);
    if (g === null) return;
    setChon(null); setSangSo(null);
    setBan({
      tieuDe: (ph.tuong[j].diem ? 'Điểm ' : 'Góc ') + tenGoc(j, ph), donVi: '°',
      phu: `${ph.ten} · góc trong, hiện ${(Math.round(g * 10) / 10).toLocaleString('vi-VN')}°${ph.tuong[j].khoaGoc ? ' (đang giữ)' : ' (tự do)'}`,
      xong: v => {
        if (!(v > 0 && v < 360)) { setNhac({ s: 'Góc phải từ 1° đến 359°.' }); return; }
        let lech = 0;
        sua((_, p2) => { lech = datGoc(p2, j, v); });
        if (lech > 5) setNhac({ s: `Góc này làm phòng hở ${Math.round(lech)} mm. Bỏ số đo một cạnh để phòng tự khép.` });
        setBan(null);
      },
      ke: () => { const n = ph.tuong.length; moGocBan((j + 1) % n); },
      khac: ph.tuong[j].diem ? { ten: '✕ Xoá điểm', lam: () => { sua((_, p2) => xoaDiem(p2, j)); setBan(null); setNhac({ s: 'Đã bỏ điểm — tường liền lại' }); } } : ph.tuong[j].khoaGoc ? { ten: 'Thả tự do', lam: () => { sua((_, p2) => moGoc(p2, j)); setBan(null); } } : undefined,
    });
  };

  const xoaTrang = () => {
    if (p.tuong.length && !confirm(`Xoá trắng ${p.ten} để vẽ lại?`)) return;
    sua((_, ph) => { ph.tuong = []; ph.khep = false; ph.o = []; ph.vat = []; ph.goc = [0, 0]; });
    setChon(null); setCc('ve'); setVua(v => v + 1);
  };
  /** Xoá một tường: phòng khép mở ra tại chỗ đó, chuyển sang Vẽ để vẽ tiếp từ đầu hở. */
  const xoaTuongChon = (id: string) => {
    const ph = hien(); const i = ph.tuong.findIndex(t => t.id === id);
    if (i < 0) return;
    const ten = tenTuong(ph, i), soO = ph.o.filter(o => o.tuong === id).length + (ph.vat || []).filter(v => v.tuong === id).length;
    if (soO && !confirm(`Xoá tường ${ten} cùng ${soO} cửa/đồ gắn trên nó?`)) return;
    let ok = false;
    sua((_, p2) => { ok = xoaTuong(p2, id); });
    if (!ok) { setNhac({ s: 'Chuỗi tường đang hở: chỉ xoá được tường đầu hoặc tường cuối.' }); return; }
    setChon(null); setBan(null); setSangSo(null); setCc('ve');
    setNhac({ s: `Đã xoá tường ${ten} — vẽ tiếp từ chấm cam, kéo về vòng xanh để khép phòng` });
  };
  const xoaTuongCuoi = () => sua((_, ph) => { const t = ph.tuong.pop(); ph.o = ph.o.filter(o => o.tuong !== t?.id); ph.vat = (ph.vat || []).filter(v => v.tuong !== t?.id); ph.khep = false; });

  // ---------- Đặt ----------
  const datBong = () => {
    if (!bong) return;
    const id = maMoi();
    const md = MAC_DINH_O[bong.loai];
    const t = p.tuong.find(t => t.id === bong.tuong);
    if (t && bong.cach + md.rong > t.dai) { setNhac({ s: `Tường ngắn hơn ${md.ten.toLowerCase()} (${md.rong} mm).` }); return; }
    sua((_, ph) => {
      const o: O = { id, tuong: bong.tuong, loai: bong.loai, rong: md.rong, cao: md.cao, cachSan: md.cachSan, cach: bong.cach };
      ph.o.push(o);
      if (bong.daGo) datSoO(ph, o, 'cachDau', bong.cach);
    });
    setBong(null);
    setChon({ kieu: 'o', id });
    setNhac({ s: `Đã đặt ${md.ten.toLowerCase()}. Nhập số đo ở bảng bên phải, hoặc chạm tường khác để đặt tiếp.` });
  };
  const goCach = () => {
    if (!bong) return;
    const i = p.tuong.findIndex(t => t.id === bong.tuong);
    setBan({ tieuDe: 'Cách ' + tenGoc(i, p), phu: MAC_DINH_O[bong.loai].ten + ' · tường ' + tenTuong(p, i), xong: v => { setBong(b => b && { ...b, cach: v, daGo: true }); setBan(null); } });
  };
  const suaO = (o: O, f: (o: O) => void) => sua((_, ph) => { const x = ph.o.find(x => x.id === o.id); if (x) f(x); });
  const THU_TU: KhoaO[] = ['cachDau', 'rong', 'cachCuoi', 'cao', 'cachSan', 'denTran'];
  const chuO = (ph: Phong, o: O, k: KhoaO) => {
    const i = ph.tuong.findIndex(t => t.id === o.tuong);
    return k === 'cachDau' ? 'Cách góc ' + tenGoc(i, ph) : k === 'cachCuoi' ? 'Cách góc ' + tenGoc((i + 1) % ph.tuong.length, ph) : CHU_O[k];
  };
  /** Mở bàn phím cho một số của ô; › Kế sang số tiếp theo. */
  const soO = (idO: string, k: KhoaO) => {
    const ph = hien();
    const o = ph.o.find(x => x.id === idO); if (!o) return;
    const i = ph.tuong.findIndex(t => t.id === o.tuong);
    const st = trangThaiO(o, k);
    setBan({
      tieuDe: chuO(ph, o, k), phu: `${MAC_DINH_O[o.loai].ten} ${maO(ph, o)} · tường ${tenTuong(ph, i)} · hiện ${st === 'uoc' ? '≈' : ''}${Math.round(giaTriO(ph, o, k))}`,
      xong: v => {
        sua((_, p2) => { const x = p2.o.find(x => x.id === idO); if (x) datSoO(p2, x, k, v); });
        const j = THU_TU.indexOf(k);
        if (j < THU_TU.length - 1) soO(idO, THU_TU[j + 1]); else setBan(null);
      },
      ke: () => { const j = THU_TU.indexOf(k); if (j < THU_TU.length - 1) soO(idO, THU_TU[j + 1]); else setBan(null); },
      khac: st === 'do' ? { ten: 'Bỏ số đo', lam: () => { suaO(o, x => boSoO(x, k)); setBan(null); } } : undefined,
    });
  };
  const keoR = useRef<string | null>(null);
  const keoO = (id: string, cach: number, xong: boolean) => {
    if (xong) { keoR.current = null; return; }
    if (keoR.current !== id) { keoR.current = id; lich.current.lui.push(JSON.stringify(ctR.current)); lich.current.toi = []; }
    const c2 = JSON.parse(JSON.stringify(ctR.current)) as CongTrinh;
    const o = c2.phong.find(x => x.id === idR.current)!.o.find(o => o.id === id);
    if (o) { o.cach = cach; boDoNgang(o); }
    setCtRaw(c2);
  };

  // ---------- Đồ vật ----------
  const monDat = MON[datMon] || MON.cuaDi;
  const chonMon = (k: string) => {
    setDatMon(k);
    const m = MON[k];
    setBongVat(null);
    setBong(b => (b && m.loaiO ? { ...b, loai: m.loaiO } : null));
  };
  const datVat = () => {
    const b = bongVat; if (!b) return;
    const id = maMoi();
    sua((_, ph) => { (ph.vat ||= []).push({ ...b, id }); });
    setBongVat(null); setChon({ kieu: 'vat', id });
    setNhac({ s: `Đã đặt ${MON[b.mon].ten.toLowerCase()} — chạm tiếp để đặt thêm, hoặc chọn món khác` });
    if (MON[b.mon].hinh === 'cauThang') { doiCc('chon'); setChon({ kieu: 'vat', id }); kcLanLuot(id, 0); }
  };
  /** Hỏi lần lượt khoảng cách từ mép vật tới từng tường (như sau khi đặt cầu thang). */
  const kcLanLuot = (id: string, j: number) => {
    const ph = hien();
    const vt = (ph.vat || []).find(x => x.id === id); if (!vt) { setBan(null); return; }
    const ds = khoangCach(hinhPhong(ph).tuong, vt);
    if (j >= ds.length || j < 0) { setBan(null); return; }
    const kc = ds[j], i = ph.tuong.findIndex(t => t.id === kc.tuong);
    setBan({
      tieuDe: 'Cách tường ' + (i >= 0 ? tenTuong(ph, i) : ''), phu: MON[vt.mon].ten + ' · mép ' + (MON[vt.mon].hinh === 'cauThang' ? 'thang' : 'vật') + ` · hiện ≈${Math.round(kc.kc)}`,
      buoc: `${j + 1}/${ds.length}`,
      xong: v => { suaV(id, x => { x.x = Math.round(x.x! + kc.d[0] * (kc.kc - v)); x.y = Math.round(x.y! + kc.d[1] * (kc.kc - v)); }); kcLanLuot(id, j + 1); },
      ke: () => kcLanLuot(id, j + 1), boQua: () => kcLanLuot(id, j + 1),
      khac: j > 0 ? { ten: '‹ Trước', lam: () => kcLanLuot(id, j - 1) } : undefined,
    });
  };
  const H = hinhPhong(p);
  const doiBong = (f: (v: Vat) => Vat) => setBongVat(b => (b ? (b.tuong ? f(b) : apSat(H.tuong, f(b))) : b));
  const goCachVat = () => {
    if (!bongVat?.tuong) return;
    const i = p.tuong.findIndex(t => t.id === bongVat.tuong);
    const diem = MON[bongVat.mon].kieu === 'tuongDiem';
    setBan({ tieuDe: 'Cách ' + tenGoc(i, p) + (diem ? ' (tới tâm)' : ''), phu: MON[bongVat.mon].ten + ' · tường ' + tenTuong(p, i), xong: v => { setBongVat(b => b && { ...b, cach: v, do: 'cachDau', soDo: v }); setBan(null); } });
  };
  const suaV = (id: string, f: (v: Vat, ph: Phong) => void) => sua((_, ph) => { const x = (ph.vat || []).find(x => x.id === id); if (x) f(x, ph); });
  const keoVR = useRef<string | null>(null);
  const doiVat = (id: string, vt: Vat, xong: boolean) => {
    if (xong) { keoVR.current = null; return; }
    if (keoVR.current !== id) { keoVR.current = id; lich.current.lui.push(JSON.stringify(ctR.current)); lich.current.toi = []; }
    const c2 = JSON.parse(JSON.stringify(ctR.current)) as CongTrinh;
    const ph = c2.phong.find(x => x.id === idR.current)!;
    const k = (ph.vat || []).findIndex(x => x.id === id);
    if (k >= 0) ph.vat![k] = { ...vt, id, daDo: vt.daDo?.filter(x => !x.startsWith('kc')) };   // kéo đi thì số cách tường không còn đúng
    setCtRaw(c2);
  };
  const dsKhoaVat = (vt: Vat): KhoaSoVat[] => {
    const m = MON[vt.mon];
    if (m.kieu === 'tuongDiem') return ['cachDau', 'cachCuoi', 'cachSan'];
    if (m.kieu === 'tuongRong') return m.hetTuong ? ['sau', 'cao', 'cachSan'] : ['cachDau', 'rong', 'cachCuoi', 'sau', 'cao', 'cachSan'];
    return ['rong', 'sau', 'cao', 'cachSan', 'goc'];
  };
  const chuVat = (ph: Phong, vt: Vat, k: KhoaSoVat) => {
    const m = MON[vt.mon], diem = m.kieu === 'tuongDiem';
    const i = ph.tuong.findIndex(t => t.id === vt.tuong);
    if (k === 'cachDau') return 'Cách góc ' + tenGoc(i, ph) + (diem ? ' (tới tâm)' : '');
    if (k === 'cachCuoi') return 'Cách góc ' + tenGoc((i + 1) % ph.tuong.length, ph) + (diem ? ' (tới tâm)' : '');
    return { rong: m.hetTuong ? 'Dài' : 'Rộng', sau: m.kieu === 'tuongRong' ? 'Sâu (đua ra khỏi tường)' : 'Sâu', cao: 'Cao', cachSan: m.tran ? 'Cách sàn (đáy, treo trần)' : diem ? 'Cao bậu (đáy cách sàn)' : 'Cách sàn (đáy)', goc: 'Góc xoay (độ)' }[k];
  };
  const giaVat = (ph: Phong, vt: Vat, k: KhoaSoVat) => k === 'cachDau' || k === 'cachCuoi' ? giaTriVat(ph, vt, k, MON[vt.mon].kieu !== 'tuongDiem') : k === 'goc' ? (vt.goc || 0) : vt[k];
  const soVat = (id: string, k: KhoaSoVat) => {
    const ph = hien();
    const vt = (ph.vat || []).find(x => x.id === id); if (!vt) return;
    const m = MON[vt.mon];
    const ds = dsKhoaVat(vt), j = ds.indexOf(k);
    const ke = () => { if (j < ds.length - 1) soVat(id, ds[j + 1]); else setBan(null); };
    setBan({
      tieuDe: chuVat(ph, vt, k), phu: `${m.ten} · hiện ${Math.round(giaVat(ph, vt, k))}`, donVi: k === 'goc' ? '°' : undefined,
      xong: v => {
        suaV(id, (x, p2) => {
          const diem = m.kieu === 'tuongDiem';
          if (k === 'cachDau' || k === 'cachCuoi') datSoVat(p2, x, k, v, diem);
          else if (k === 'goc') x.goc = ((v % 360) + 360) % 360;
          else { x[k] = Math.max(k === 'cachSan' ? 0 : 1, v); if (k === 'rong' && x.do === 'cachCuoi' && x.soDo !== undefined) datSoVat(p2, x, 'cachCuoi', x.soDo, diem); }
        });
        ke();
      },
      ke,
      khac: k === 'goc' ? { ten: 'Về 0°', lam: () => { suaV(id, x => { x.goc = 0; }); setBan(null); } } : undefined,
    });
  };
  const chamKc = (id: string, huong: [number, number], kc: number) => {
    const vt = (hien().vat || []).find(x => x.id === id); if (!vt) return;
    setBan({
      tieuDe: MON[vt.mon].ten + ' · cách tường', phu: `dời theo hướng này · hiện ${Math.round(kc)}`,
      xong: v => {
        const e = khoangCach(hinhPhong(hien()).tuong, vt).find(q => q.d[0] * huong[0] + q.d[1] * huong[1] > 0.99);
        suaV(id, x => { x.x = Math.round(x.x! + huong[0] * (kc - v)); x.y = Math.round(x.y! + huong[1] * (kc - v)); if (e) danhDau(x, e.i < 2 ? 'kcV' : 'kcU'); });
        setBan(null);
      },
    });
  };
  const nhanBanVat = (vt: Vat) => {
    const id = maMoi();
    sua((_, ph) => {
      const t = vt.tuong && ph.tuong.find(t => t.id === vt.tuong);
      const moi: Vat = { ...JSON.parse(JSON.stringify(vt)), id, do: undefined, soDo: undefined };
      if (t) moi.cach = Math.min((vt.cach || 0) + Math.max(vt.rong, 100) + 200, Math.max(0, t.dai - (MON[vt.mon].kieu === 'tuongDiem' ? 0 : vt.rong)));
      else { moi.x = (vt.x || 0) + 300; moi.y = (vt.y || 0) + 300; }
      (ph.vat ||= []).push(moi);
    });
    setChon({ kieu: 'vat', id });
  };
  const xoaVat = (id: string) => { sua((_, ph) => { ph.vat = (ph.vat || []).filter(x => x.id !== id); }); setChon(null); };
  const xoayVat = (id: string, deg: number) => suaV(id, x => { x.goc = (((x.goc || 0) + deg) % 360 + 360) % 360; });
  const raiDen = () => {
    const ds = diemRai(p, rai.theo, rai.so);
    if (!ds.length) { setNhac({ s: 'Khép phòng trước rồi mới rải đèn.' }); return; }
    const pts = rai.theo === 'soLuong' ? ds.slice(0, Math.max(rai.so, 1)) : ds;
    sua((_, ph) => { for (const [x, y] of pts) (ph.vat ||= []).push(taoVat(MON[rai.mon], ph, { x, y, goc: 0 })); });
    setNhac({ s: `Đã rải ${pts.length} ${MON[rai.mon].ten.toLowerCase()} · Ctrl+Z để bỏ` });
  };

  const moDinhKem = (d: { loai: string; id: string }) => {
    const ph = hien();
    let ten = ph.ten;
    if (d.loai === 'tuong') { const i = ph.tuong.findIndex(t => t.id === d.id); ten = `tường ${tenTuong(ph, i)}`; }
    if (d.loai === 'o') { const o = ph.o.find(x => x.id === d.id); if (o) ten = maO(ph, o); }
    if (d.loai === 'vat') { const v = (ph.vat || []).find(x => x.id === d.id); if (v) ten = MON[v.mon]?.ten || 'đồ vật'; }
    if (d.loai === 'ct') ten = ct.ten;
    setDichDK({ loai: d.loai as any, id: d.id, phong: ph.id, ten }); setTrang('dinhKem'); setMenu(null);
  };
  const doiCT = (id: string | null) => {
    const kho = docKho();
    kho[ct.id] = { ...ct, suaLuc: homNay() };
    const moi = id ? kho[id] : ctMoi();
    if (!moi) return;
    if (!id) moi.ten = 'Công trình ' + (Object.keys(kho).length + 1);
    delete kho[moi.id];
    try { ghiKho(kho); } catch { setNhac({ s: 'Bộ nhớ máy đầy' }); return; }
    sua(x => { for (const k of Object.keys(x)) delete (x as any)[k]; Object.assign(x, JSON.parse(JSON.stringify(moi))); });
    setIdP(moi.phong[0].id); setChon(null); setMenu(null); setSapXep(false); setCc(moi.phong[0].tuong.length ? 'chon' : 've'); setVua(v => v + 1);
  };
  const xoaCT = (id: string) => { const kho = docKho(); if (!confirm(`Xoá công trình "${kho[id]?.ten}"? Không hoàn tác được.`)) return; delete kho[id]; ghiKho(kho); if (nguoiR.current) xoaCTXa(id).catch(() => {}); setMenu(null); setTimeout(() => setMenu('ct'), 0); };
  const guiCho = async () => {
    const tong = duToan(ct).reduce((s, h) => s + h.kl * h.gia, 0);
    const chu = `${ct.ten}${ct.khach ? ' · ' + ct.khach : ''}\n` + ct.phong.filter(x => x.khep).map(x => `- ${x.ten}: ${m2(tongKet(x).dienTich)} m²`).join('\n') + (tong ? `\nDự toán: ${Math.round(tong).toLocaleString('vi-VN')} đ` : '');
    const tep = new File([await goiCT()], ct.ten + '.json', { type: 'application/json' });
    try {
      if ((navigator as any).canShare?.({ files: [tep] })) await navigator.share({ title: ct.ten, text: chu, files: [tep] });
      else if (navigator.share) await navigator.share({ title: ct.ten, text: chu });
      else { await navigator.clipboard.writeText(chu); setNhac({ s: 'Đã chép tóm tắt vào bộ nhớ — dán vào Zalo/Messenger' }); }
    } catch { /* người dùng huỷ */ }
    setMenu(null);
  };
  const moMatCat = () => {
    const th = (p.vat || []).find(x => MON[x.mon]?.hinh === 'cauThang');
    if (!th) { setNhac({ s: 'Phòng này chưa có cầu thang để xem mặt cắt' }); return; }
    doiCc('chon'); setChon({ kieu: 'vat', id: th.id }); setThangBan('mc', th.id); setMcVe(null);
  };

  // ---------- Phòng ----------
  const themPhong = () => {
    const ph = phongTrong('Phòng ' + (ct.phong.length + 1));
    ph.tang = tangXem;
    if (ct.caoTran) ph.caoTran = ct.caoTran;
    if (ct.dayTuong) ph.day = ct.dayTuong;
    // Đặt bên phải các phòng cùng tầng để không chồng lên nhau
    const xs = phongTang.flatMap(x => x.tuong.length ? dinh(x).map(q => q[0]) : []), ys = phongTang.flatMap(x => x.tuong.length ? dinh(x).map(q => q[1]) : []);
    if (xs.length) ph.goc = [Math.max(...xs) + 1500, Math.min(...ys)];
    setSapXep(false);
    sua(c => { c.phong.push(ph); });
    setIdP(ph.id); setChon(null); setCc('ve'); setVua(v => v + 1);
  };
  const xoaPhong = () => {
    if (!confirm(`Xoá ${p.ten}? Bấm hoàn tác để lấy lại.`)) return;
    const con = ct.phong.filter(x => x.id !== p.id);
    sua(c => { c.phong = c.phong.filter(x => x.id !== p.id); if (!c.phong.length) c.phong.push(phongTrong('Phòng 1')); });
    setIdP(con[0]?.id || ''); setMenu(null); setChon(null);
  };
  const nhanBan = () => {
    const ph: Phong = { ...JSON.parse(JSON.stringify(p)), id: maMoi(), ten: p.ten + ' (bản sao)' };
    const doi = new Map(ph.tuong.map(t => { const m = maMoi(); const cu = t.id; t.id = m; return [cu, m]; }));
    ph.o.forEach(o => { o.id = maMoi(); o.tuong = doi.get(o.tuong) || o.tuong; });
    (ph.vat || []).forEach(v => { v.id = maMoi(); if (v.tuong) v.tuong = doi.get(v.tuong) || v.tuong; });
    sua(c => c.phong.push(ph)); setIdP(ph.id); setMenu(null);
  };
  const xoayPhong = (deg: number) => sua((_, ph) => {
    const r = deg * Math.PI / 180, [gx, gy] = ph.goc;
    ph.tuong.forEach(t => { t.huong = Math.atan2(Math.sin(t.huong + r), Math.cos(t.huong + r)); });
    (ph.vat || []).forEach(v => {
      if (v.tuong || v.x === undefined) return;
      const dx = v.x - gx, dy = v.y! - gy;
      v.x = Math.round(gx + dx * Math.cos(r) - dy * Math.sin(r)); v.y = Math.round(gy + dx * Math.sin(r) + dy * Math.cos(r));
      v.goc = ((v.goc || 0) + deg + 360) % 360;
    });
  });
  const latDoc = () => sua((_, ph) => {
    // Lật gương thì góc rẽ đổi dấu: đảo luôn góc đang giữ, kẻo lần giải sau ép phòng lật ngược lại
    ph.tuong.forEach(t => { t.huong = Math.atan2(-Math.sin(t.huong), Math.cos(t.huong)); if (t.re !== undefined) t.re = -t.re; });
    (ph.vat || []).forEach(v => {
      if (v.tuong || v.y === undefined) return;
      v.y = 2 * ph.goc[1] - v.y; v.goc = (360 - (v.goc || 0)) % 360; v.lat = !v.lat;
    });
  });
  const latPhong = () => sua((_, ph) => {
    // Lật trái ↔ phải: đảo hướng ngang, rồi đảo thứ tự để giữ chiều đi
    ph.tuong.forEach(t => { t.huong = Math.atan2(Math.sin(t.huong), -Math.cos(t.huong)); if (t.re !== undefined) t.re = -t.re; });
    // Lật gương quanh đỉnh A: cửa và đồ gắn tường giữ khoảng cách tới góc đầu; đồ tự do lật toạ độ và hướng
    (ph.vat || []).forEach(v => {
      if (v.tuong || v.x === undefined) return;
      v.x = 2 * ph.goc[0] - v.x; v.goc = (180 - (v.goc || 0) + 360) % 360; v.lat = !v.lat;
    });
  });

  const suaTenCT = () => {
    const ten = prompt('Tên công trình', ct.ten); if (ten === null) return;
    const tran = prompt('Chiều cao trần (mm)', String(p.caoTran)); if (tran === null) return;
    sua((c, ph) => { c.ten = ten.trim() || c.ten; const n = +tran; if (n > 1500 && n < 10000) c.phong.forEach(x => { if (x.id === ph.id || x.caoTran === ph.caoTran) x.caoTran = n; }); });
  };

  const xuatAnh = () => {
    const svg = document.querySelector('.ban-ve') as SVGSVGElement | null; if (!svg) return;
    const cl = svg.cloneNode(true) as SVGSVGElement;
    const st = document.createElement('style');
    st.textContent = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules].map(r => r.cssText); } catch { return []; } }).join('\n');
    cl.prepend(st);
    const r = svg.getBoundingClientRect();
    cl.setAttribute('width', String(r.width)); cl.setAttribute('height', String(r.height));
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas'); cv.width = r.width * 2; cv.height = r.height * 2;
      const g = cv.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.scale(2, 2); g.drawImage(img, 0, 0);
      const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = `${ct.ten} - ${p.ten}.png`; a.click();
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(cl));
    setMenu(null);
  };
  /** Công trình kèm luôn ảnh / ghi âm / bản vẽ tay (trường media) để mở trên máy khác vẫn đủ. */
  const goiCT = async (): Promise<string> => {
    const media: Record<string, string> = {};
    for (const d of ct.dinhKem || []) if (d.noiDung.startsWith('ref:')) { const k = d.noiDung.slice(4); const v = await layMediaCho(k); if (v) media[k] = v; }
    return JSON.stringify({ ...ct, media });
  };
  const xuatJson = async () => {
    setMenu(null);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([await goiCT()], { type: 'application/json' }));
    a.download = ct.ten + '.json'; a.click();
  };
  const nhapJson = () => {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
    f.onchange = async () => {
      try {
        const c = JSON.parse(await f.files![0].text()); if (!c.phong?.length) throw 0;
        for (const [k, v] of Object.entries(c.media || {})) await ghiMedia(k, v as string, false);
        delete c.media; c.tuFile = true;
        sua(x => { for (const k of Object.keys(x)) delete (x as any)[k]; Object.assign(x, c); }); setIdP(c.phong[0].id); setVua(v => v + 1);
      }
      catch { alert('File không đúng định dạng.'); }
    };
    f.click(); setMenu(null);
  };
  const ctMoiBam = () => {
    if (!confirm('Bắt đầu công trình mới? Công trình hiện tại sẽ bị thay (hoàn tác được).')) return;
    const c = ctMoi(); sua(x => Object.assign(x, c)); setIdP(c.phong[0].id); setCc('ve'); setMenu(null); setVua(v => v + 1);
  };

  // ---------- Phím tắt ----------
  const ref = useRef<any>({});
  ref.current = { ban: banR.current, cc, chon, bong, bongVat, p, dim, xem3d, nhomDat };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const s = ref.current;
      if ((e.target as HTMLElement).closest('input,textarea,select')) return;
      if (s.xem3d) { if (e.key === 'Escape') setXem3d(false); return; }
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key.toLowerCase() === 'z') { e.preventDefault(); hoanTac(e.shiftKey); return; }
      if (ctrl && e.key.toLowerCase() === 'y') { e.preventDefault(); hoanTac(true); return; }
      if (ctrl && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (s.chon?.kieu === 'vat') { const vt = (s.p.vat || []).find((x: Vat) => x.id === s.chon.id); if (vt) nhanBanVat(vt); }
        else if (s.chon?.kieu === 'o') { const o = s.p.o.find((x: O) => x.id === s.chon.id); const t = o && s.p.tuong.find((t: any) => t.id === o.tuong); if (o && t) { const id = maMoi(); sua((_, ph) => { ph.o.push({ ...JSON.parse(JSON.stringify(o)), id, ma: undefined, do: [], soDo: {}, cach: Math.max(0, Math.min(o.cach + o.rong + 300, t.dai - o.rong)) }); }); setChon({ kieu: 'o', id }); } }
        else nhanBan();
        return;
      }
      if (s.ban) {
        if (/^[0-9]$/.test(e.key)) { datGt(gtR.current + e.key); e.preventDefault(); return; }
        if ((e.key === '.' || e.key === ',') && banR.current?.donVi === '°') { datGt(gtR.current + '.'); e.preventDefault(); return; }
        if (e.key === 'Backspace') { datGt(gtR.current.slice(0, -1)); e.preventDefault(); return; }
        if (e.key === 'Enter') { e.preventDefault(); if (s.cc === 'do' || e.shiftKey) keSo(); else xongSo(); return; }
        if (e.key === 'Tab') { e.preventDefault(); keSo(); return; }
        if (e.key === 'Escape') { setKhaoSat(null); setDoDiem([]); setBan(null); setSangSo(null); if (s.cc === 'do') setCc('chon'); return; }
        return;
      }
      if (e.key === 'Escape') { setBong(null); setBongVat(null); setChon(null); setMenu(null); if (s.cc === 'tong') setCc('chon'); return; }
      if (e.key === 'Enter') {
        if (s.cc === 'dat' && s.bong) { datBong(); return; }
        if (s.cc === 'dat' && s.bongVat) { datVat(); return; }
        if (s.chon?.kieu === 'vat') { const vt = (s.p.vat || []).find((x: Vat) => x.id === s.chon.id); if (vt && MON[vt.mon].hinh === 'cauThang') setThangBan('sua', vt.id); else if (vt) soVat(vt.id, dsKhoaVat(vt)[0]); return; }
        if (s.chon?.kieu === 'tuong') { moSo(s.chon.id); return; }
        if (s.chon?.kieu === 'phong') { suaSoPhong(); return; }
      }
      if (e.key === 'Tab' && s.chon?.kieu === 'tuong') {
        e.preventDefault();
        const i = s.p.tuong.findIndex((t: any) => t.id === s.chon.id);
        const n = s.p.tuong.length;
        setChon({ kieu: 'tuong', id: s.p.tuong[(i + (e.shiftKey ? n - 1 : 1)) % n].id });
        return;
      }
      if (e.key === ' ') { e.preventDefault(); doiCc('chon'); return; }
      const c = e.key.toLowerCase();
      if (c === 'w') doiCc('ve');
      else if (c === 'n') doiCc('do');
      else if (c === 'g') doiCc('tong');
      else if (c === 'd') setDim((d: number) => ((d + 1) % 4) as 0 | 1 | 2 | 3);
      else if (/^[1-7]$/.test(c)) {
        // Đang đặt: món thứ n của nhóm đang mở; chưa đặt: 1–4 là các loại cửa
        if (s.cc === 'dat') { const ds = DS_MON.filter(x => x.nhom === s.nhomDat); if (ds[+c - 1]) { setTimDat(''); chonMon(ds[+c - 1].k); } }
        else if (+c <= 4) { doiCc('dat'); setNhomDat('ketCau'); setTimDat(''); chonMon(MON_SO[+c - 1]); }
      }
      else if (c === 'c') doiCc('cot');
      else if ((c === 'e' || e.key === 'Delete' || e.key === 'Backspace') && s.chon?.kieu === 'vat') xoaVat(s.chon.id);
      else if ((c === 'e' || e.key === 'Delete' || e.key === 'Backspace') && s.chon?.kieu === 'tuong') xoaTuongChon(s.chon.id);
      else if (c === 'q' && s.chon?.kieu === 'vat') { const vt = (s.p.vat || []).find((x: Vat) => x.id === s.chon.id); if (vt && !vt.tuong) { if (e.shiftKey) suaV(vt.id, x => { x.lat = !x.lat; }); else xoayVat(vt.id, 90); } }
      else if (c === 'q' && s.cc === 'dat' && s.bongVat && !s.bongVat.tuong) doiBong(b => ({ ...b, goc: ((b.goc || 0) + 90) % 360 }));
      else if ((c === 'e' || e.key === 'Delete' || e.key === 'Backspace') && s.chon?.kieu === 'o') { sua((_, ph) => { ph.o = ph.o.filter(o => o.id !== s.chon.id); }); setChon(null); }
      else if (c === 'q' && s.chon?.kieu === 'o') { const o = s.p.o.find((o: O) => o.id === s.chon.id); if (o) suaO(o, x => { if (e.shiftKey) x.lat = !x.lat; else x.vao = !x.vao; }); }
      else if ((c === 'e' || e.key === 'Delete') && s.chon?.kieu === 'phong') xoaPhong();
      else if (c === 'q' && s.chon?.kieu === 'phong') { if (e.shiftKey) latPhong(); else xoayPhong(90); }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });

  /** Chọn phòng › Sửa số: mở bàn phím từ tường chưa đo đầu tiên, Kế đi lần lượt các tường. */
  const suaSoPhong = () => { const ph = hien(); const t = ph.tuong.find(t => !t.daDo) || ph.tuong[0]; if (t) moSo(t.id, true); };
  const hoiCotGoc = () => { const ph = hien(); const j0 = ph.tuong.findIndex((_, j) => { const g = gocTrong(ph, j); return g !== null && Math.abs(g - 180) >= 1; }); if (j0 < 0) return; setChon(null); setCgJ(j0); setCgSo(cotGoc(ph, j0) || [ct.cotGocMacDinh || 100, ct.cotGocMacDinh || 100]); };
  // ---------- Các phần giao diện ----------
  const tk = tongKet(p);
  const goiY = {
    chon: 'Chạm để CHỌN (tường, phòng, cửa, đồ) · chạm SỐ để sửa nhanh · kéo nền = dời · lăn = phóng',
    ve: veKieu === 'net' ? (p.tuong.length ? 'Phòng đã có tường · Xoá trắng để phác lại' : 'Vẽ phác: vẽ tay một nét quanh phòng · nhấc tay là tự nắn thành tường · 2 ngón = kéo/phóng') : veKieu === 'daGiac' ? (p.khep ? 'Phòng đã khép · + Phòng để vẽ phòng khác' : 'Đa giác: chạm từng đỉnh · chạm lại đỉnh đầu để khép · kéo nền = dời')
      : !p.tuong.length ? 'Kéo để vẽ tường (tự vuông góc) · kéo về vòng xanh để khép phòng · 2 ngón = kéo/thu phóng'
      : p.khep ? 'Phòng đã khép · + Phòng để vẽ phòng khác' : 'Vẽ tiếp từ chấm cam · kéo về vòng xanh để khép',
    dat: monDat.kieu === 'tuDo' ? 'Chạm CHỖ BẤT KỲ trong phòng ⇒ kéo / xoay / chọn cỡ ⇒ ✓ Đặt' : 'Chạm lên tường ⇒ kéo dọc tường hoặc gõ khoảng cách ⇒ ✓ Đặt',
    cot: `Chạm GÓC = cột đưa ra ${ct.cotGocMacDinh || 100} / chạm lần nữa = thu bằng tường · Hỏi từng góc để nhập số`,
    do: 'Đo lần lượt: gõ số đo từng tường, Enter để sang tường kế',
    tong: 'Tổng kết: diện tích, chu vi, số đo còn thiếu',
  }[cc];

  const congCu: [CongCu, string, any, string][] = [
    ['chon', 'Chọn', IC.chon, 'Space'], ['ve', 'Vẽ', IC.ve, 'W'], ['dat', 'Đặt', IC.dat, '1–7'], ['cot', 'Cột', IC.cot, 'C'],
    ['do', 'Đo lần lượt', IC.do, 'N'], ['tong', 'Tổng kết', IC.tong, 'G'],
  ];

  const banPhim = ban && html`<div class="ban-phim">
    <div class="bp-dau">
      <div><b class="cam">${ban.tieuDe}</b><small>${ban.phu}</small></div>
      <div class="bp-so"><span class=${gt ? '' : 'mo'}>${gt ? gt.replace('.', ',') : '0'}</span><small>${ban.donVi || 'mm'}</small></div>
      ${ban.noi && html`<button class="nut-x nut-tieng" title=${tieng ? 'Tắt tiếng đọc tên cạnh' : 'Bật tiếng đọc tên cạnh'} onClick=${() => { const t = !tieng; setTieng(t); localStorage.setItem('dbg:tieng', t ? '1' : '0'); if (!t) speechSynthesis?.cancel(); }}>${tieng ? '🔊' : '🔇'}</button>`}
      <button class="nut-x" onClick=${() => { setBan(null); setSangSo(null); speechSynthesis?.cancel(); if (cc === 'do') setCc('chon'); }}>✕</button>
    </div>
    <div class="bp-so-hang">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => html`<button onClick=${() => datGt(gtR.current + n)}>${n}</button>`)}</div>
    <div class=${'bp-hang' + (ban.truoc || ban.nut2 ? ' nhieu' : '')}>
      ${ban.truoc && html`<button class="nut-truoc" onClick=${ban.truoc}>‹ Trước</button>`}
      ${ban.donVi === '°' ? html`<button onClick=${() => datGt(gtR.current + '.')}>,</button>` : html`<button onClick=${() => datGt(gtR.current.slice(0, -1))}>⌫</button>`}
      ${ban.ke ? html`<button class="nhat" onClick=${keSo}>› Kế</button>` : ban.boQua ? html`<button onClick=${ban.boQua}>Bỏ qua ›</button>` : null}
      ${ban.nut2 && html`<button class=${'nut-phu' + (ban.nut2.bat ? ' bat' : '')} onClick=${ban.nut2.lam}>${ban.nut2.ten}${ban.nut2.bat ? ' ✓' : ''}</button>`}
      <button class="chinh" onClick=${xongSo}>✓ Xong</button>
    </div>
    ${ban.donVi === '°' && html`<div class="bp-hang"><button onClick=${() => datGt(gtR.current.slice(0, -1))}>⌫</button>${ban.khac ? html`<button onClick=${ban.khac.lam}>${ban.khac.ten}</button>` : html`<span />`}<span /></div>`}
    ${(ban.buoc || ban.boPhan) && html`<div class="bp-chan"><div class="bp-buoc">⚡ ${ban.buoc}${ban.ke ? ` · Enter = lưu và sang ${ban.tieuDe.startsWith('Tường') ? 'tường' : 'số'} kế` : ''}</div>${ban.boPhan && html`<button class="bo-phan" onClick=${ban.boPhan}>⏭ Bỏ qua phần này</button>`}</div>`}
    ${ban.donVi === '°' && html`<div class="bp-buoc">Góc đang giữ thì không đổi khi sửa số đo. Góc tự do (≈) thì tự xoay để phòng khép.</div>`}
  </div>`;

  useEffect(() => { setMoRong(false); }, [chon?.kieu, chon?.kieu === 'tuong' ? chon.id : '']);
  const tuongChon = chon?.kieu === 'tuong' ? p.tuong.find(t => t.id === chon.id) : null;
  const oChon = chon?.kieu === 'o' ? p.o.find(o => o.id === chon.id) : null;
  const vatChon = chon?.kieu === 'vat' ? (p.vat || []).find(x => x.id === chon.id) : null;
  const ht = tinhHoanThien(p, ct.phong);

  const dsTuong = html`<div class="nhom"><div class="nhan">Tường (chạm để chọn)</div>
    ${p.tuong.map((t, i) => html`<button class=${'dong-tuong' + (tuongChon?.id === t.id ? ' chon' : '')} onClick=${() => setChon({ kieu: 'tuong', id: t.id })} onDblClick=${() => moSo(t.id)}>
      <span>${tenTuong(p, i)}</span><b class=${t.daDo ? '' : 'uoc'}>${t.daDo ? '' : '≈'}${Math.round(t.dai)}</b></button>`)}
    ${!p.tuong.length && html`<p class="mo nho">Chưa có tường. Chọn Vẽ rồi kéo trên vùng vẽ.</p>`}
  </div>`;
  const coXien = p.tuong.some((_, j) => { const g = gocTrong(p, j); return g !== null && Math.abs(g - 90) > 0.05 && Math.abs(g - 270) > 0.05; });
  const dsGoc = p.tuong.length >= 3 && (coXien || hienGoc) ? html`<div class="nhom"><div class="nhan">Góc (chạm để sửa)</div>
    ${p.tuong.map((t, j) => { const g = gocTrong(p, j); return g === null ? null : html`<button class="dong-tuong" onClick=${() => moGocBan(j)}>
      <span>${tenGoc(j, p)} ${t.khoaGoc ? html`<small class="khoa-nho">${t.gocDo ? 'đã nhập' : 'giữ'}</small>` : null}</span><b class=${t.khoaGoc ? '' : 'uoc'}>${t.khoaGoc ? '' : '≈'}${(Math.round(g * 10) / 10).toLocaleString('vi-VN')}°</b></button>`; })}
  </div>` : null;

  /** Thẻ thao tác chung như isHUM: 6 nút luôn cùng chỗ. */
  const the6 = (f: { sua?: () => void; xoay?: () => void; lat?: () => void; nhan?: () => void; ghi?: () => void; xoa?: () => void }) => html`<div class="the6">
    ${([['✎', 'Sửa số', f.sua], ['⟳', 'Xoay', f.xoay], ['⇋', 'Lật', f.lat], ['⧉', 'Nhân bản', f.nhan], ['📎', 'Ghi chú/Ảnh', f.ghi], ['🗑', 'Xoá', f.xoa]] as const).map(([ic, t, lam]) => html`<button class=${t === 'Xoá' ? 'xoa' : ''} disabled=${!lam} onClick=${lam}><span>${ic}</span><small>${t}</small></button>`)}</div>`;
  let bang: any;
  if (ban) bang = banPhim;
  else if (phanDo && cc === 'do') bang = html`<div class="bang-trong the-phan">
    <div class="tp-dau"><b>✓ Đã đo đủ số · Phần 3/3: Kiểm chéo số tự tính?</b><button class="nut-x" onClick=${() => ketThucDo()}>✕</button></div>
    <p class="tp-mo">Máy chọn ngẫu nhiên một tường để đo lại, so với số đang có để biết lệch nhiều hay ít. Số đo kiểm <b>không</b> làm đổi hình đã dựng.</p>
    <div class="tp-nut"><button onClick=${() => xongDo()}>Bỏ qua</button><button class="chinh" onClick=${doKiem}>🔍 Đo kiểm 1 số</button></div>
  </div>`;
  else if (menu === 'phong') bang = html`<div class="bang-trong">
    <div class="bp-dau"><b>${p.ten}</b><button class="nut-x" onClick=${() => setMenu(null)}>✕</button></div>
    <label class="o-nhap">Tên phòng<input value=${p.ten} onChange=${(e: any) => sua((_, ph) => { ph.ten = e.target.value.trim() || ph.ten; })} /></label>
    <div class="nhan">Màu phòng</div>
    <div class="hang-mau">${['', '#f6e7d4', '#e3efe0', '#dfeaf5', '#f3e0e6', '#efe8f6', '#f5f0d6'].map(m => html`<button class=${'o-mau-p' + ((p.mau || '') === m ? ' chon' : '')} style=${{ background: m || '#fff' }} onClick=${() => sua((_, ph) => { ph.mau = m || undefined; })}>${m ? '' : '∅'}</button>`)}</div>
    <div class="luoi2">
      <label class="o-nhap">Trần (mm)<input type="number" value=${p.caoTran} onChange=${(e: any) => sua((_, ph) => { ph.caoTran = Math.max(1800, +e.target.value || 2700); })} /></label>
      <label class="o-nhap">Dày tường (mm)<input type="number" value=${p.day} onChange=${(e: any) => sua((_, ph) => { ph.day = Math.min(400, Math.max(50, +e.target.value || 100)); })} /></label>
    </div>
    <button class="hang cam" onClick=${xoaTrang}>✎ Xoá trắng phòng — vẽ lại</button>
    <div class="luoi3"><button class="o-vuong chinh" onClick=${nhanBan}>Nhân bản</button><button class="o-vuong" onClick=${() => xoayPhong(90)}>↻ 90°</button><button class="o-vuong" onClick=${() => xoayPhong(180)}>180°</button></div>
    <div class="luoi2"><button class="o-vuong" onClick=${latPhong}>⇋ Lật trái ↔ phải</button><button class="o-vuong" onClick=${() => xoayPhong(-90)}>↺ 270°</button></div>
    <div class="chan-bang"><button class="do-chu" onClick=${xoaPhong}>${IC.xoa} Xoá phòng</button><button class="chinh rong" onClick=${() => setMenu(null)}>Xong</button></div>
  </div>`;
  else if (cc === 'tong') bang = html`<div class="bang-trong">
    <div class="bp-dau"><b>Tổng kết · ${ct.ten}</b><button class="nut-x" title="Đóng (Esc)" onClick=${() => setCc('chon')}>✕</button></div>
    ${(() => {
      const soT = ct.phong.reduce((s, x) => s + x.tuong.length, 0), daDo = ct.phong.reduce((s, x) => s + x.tuong.filter(t => t.daDo).length, 0);
      const thieu = ct.phong.flatMap(x => conThieuDu(x).map(m => ({ ...m, ph: x })));
      const mauThuan = ct.phong.reduce((s, x) => { const t = tongKet(x); return s + (t.lech > 5 ? 1 : 0) + t.loi.length; }, 0);
      const dt = duToan(ct).filter(h => !(ct.duToan?.bo || []).includes(h.k + '|' + h.ten)).reduce((s, h) => s + h.kl * h.gia, 0);
      const pt = soT ? Math.round(daDo / soT * 100) : 0;
      return html`<div class="luoi4 tk-o">
        <div class="o-tk"><b>${pt}%</b><small>tường có số</small></div>
        <div class=${'o-tk' + (thieu.length ? ' cam' : ' xanh')}><b>${thieu.reduce((s, m) => s + m.khoa.length, 0)}</b><small>còn thiếu</small></div>
        <div class=${'o-tk' + (mauThuan ? ' do' : '')}><b>${mauThuan}</b><small>mâu thuẫn</small></div>
        <button class="o-tk" onClick=${() => { setDichDK(null); setTrang('dinhKem'); }}><b>${(ct.dinhKem || []).length}</b><small>đính kèm</small></button></div>
        <button class="the-dt" onClick=${() => setTrang('duToan')}><small>Dự toán</small><b>${Math.round(dt).toLocaleString('vi-VN')} đ</b><span>Xem →</span></button>
        <div class="thanh"><i style=${{ width: pt + '%' }} /></div>
        ${(() => {
          const kc = (ct.kiemCheo || []).filter(k => ct.phong.some(x => x.id === k.phong));
          if (!kc.length) return null;
          const lech = (k: { do: number; cu: number }) => Math.abs(k.do - k.cu);
          const khop = kc.filter(k => lech(k) <= 5).length, it = kc.filter(k => lech(k) > 5 && lech(k) < 20).length, nhieu = kc.length - khop - it;
          return html`<div class=${'the-kiem' + (nhieu ? ' do' : it ? ' cam' : '')}>
            <b>🔍 Kiểm chéo ${kc.length} số tự tính</b>
            <small>${khop} khớp (≤ 5 mm) · ${it} lệch ít (${'<'} 20 mm) · ${nhieu} lệch nhiều</small>
            ${kc.slice(-4).reverse().map(k => { const d = k.do - k.cu; return html`<div class="kc-dong"><span>${ct.phong.find(x => x.id === k.phong)?.ten} · ${k.ten}</span><b>${k.do} / ${k.cu} (${d > 0 ? '+' : ''}${d})</b></div>`; })}
          </div>`;
        })()}
        ${thieu.length > 0 && html`<div class="nhan">Còn thiếu</div>
          <div class="ds-thieu">${thieu.slice(0, 30).map(m => html`<button onClick=${() => { setIdP(m.ph.id); setChon(m.loai === 'tuong' ? { kieu: 'tuong', id: m.id } : { kieu: m.loai, id: m.id } as any); setVua(v => v + 1); }}>
            <b>${m.ph.ten}</b> · ${m.ten}: ${m.khoa.map(k => chuKhoa(m, k)).join(', ')}</button>`)}
            ${thieu.length > 30 && html`<small class="mo">… và ${thieu.length - 30} mục nữa</small>`}</div>
          <button class="hang-chinh" onClick=${() => doThieu()}>📏 Đo lần lượt các chỗ còn thiếu</button>`}
        <div class="luoi2"><button class="o-vuong" onClick=${() => { setDichDK(null); setTrang('dinhKem'); }}>📎 Đính kèm</button><button class="o-vuong" onClick=${guiCho}>↗ Gửi cho</button></div>
        <button class="hang" onClick=${() => { if (!inPhieuCua(ct)) setNhac({ s: 'Chưa có cửa nào để in phiếu' }); }}>🖨 Phiếu cửa (${ct.phong.reduce((s, x) => s + x.o.length, 0)}) · mỗi cửa 1 trang → In / PDF</button>`;
    })()}
    ${ct.phong.map(ph => { const t = tongKet(ph, ct.phong); return html`<button class=${'the-tk' + (ph.id === p.id ? ' chon' : '')} onClick=${() => { setIdP(ph.id); setVua(v => v + 1); }}>
      <div class="tk-dau"><b>${ph.ten}</b><span class="so-lon">${m2(t.dienTich)} m²</span></div>
      <div class="tk-dong"><span>Chu vi</span><b>${m2(t.chuVi)} m</b></div>
      <div class="tk-dong"><span>Chân tường (trừ cửa đi)</span><b>${m2(t.chanTuong)} m</b></div>
      <div class="tk-dong"><span>Tường (đã trừ cửa)</span><b>${m2(t.tuongM2)} m²</b></div>
      <div class="tk-dong"><span>Đã đo</span><b>${t.daDo}/${t.soTuong} tường</b></div>
      ${(() => { const h = tinhHoanThien(ph, ct.phong); return html`
        ${h.san > 0 && html`<div class="tk-dong"><span>Sàn ${MAU_SAN.find(x => x[0] === ph.san)?.[1] || ''}</span><b>${m2(h.san)} m²</b></div>`}
        ${h.op > 0 && html`<div class="tk-dong"><span>Ốp tường (đã trừ cửa)</span><b>${m2(h.op)} m²</b></div>`}
        ${h.len > 0 && html`<div class="tk-dong"><span>Len chân tường</span><b>${m2(h.len)} m</b></div>`}
        ${Object.keys(h.dem).length > 0 && html`<div class="tk-dong"><span>Đồ đã đặt</span><b>${NHOM.filter(n => h.dem[n]).map(n => `${TEN_NHOM[n]} ${h.dem[n]}`).join(' · ')}</b></div>`}`; })()}
      <div class="thanh"><i style=${{ width: t.phanTram + '%' }} /></div>
      ${!ph.khep && ph.tuong.length > 0 && html`<p class="canh-bao">Phòng chưa khép</p>`}
      ${t.lech > 5 && html`<p class="canh-bao">Số đo lệch ${Math.round(t.lech)} mm</p>`}
      ${t.loi.map(l => html`<p class="canh-bao">${l}</p>`)}
    </button>`; })}
    <div class="tk-dong tong"><span>Tổng diện tích</span><b>${m2(ct.phong.reduce((s, ph) => s + tongKet(ph).dienTich, 0))} m²</b></div>
  </div>`;
  else if (menu === 'ht') {
    const t = p.tuong[Math.min(htT, Math.max(0, p.tuong.length - 1))];
    const nutC = (chon: boolean, ten: any, lam: () => void) => html`<button class=${'o-chon' + (chon ? ' chon' : '')} onClick=${lam}>${ten}</button>`;
    const theOp = (mat: 'opTrong' | 'opNgoai', ten: string) => {
      const op = t?.[mat];
      return html`<div class="the-op">
        <div class="hang-op"><b>${ten}</b><div class="phan-doan">
          <button class=${!op ? 'chon' : ''} onClick=${() => sua((_, ph) => { delete ph.tuong.find(x => x.id === t.id)![mat]; })}>Không ốp</button>
          <button class=${op ? 'chon' : ''} onClick=${() => sua((_, ph) => { const x = ph.tuong.find(x => x.id === t.id)!; x[mat] = x[mat] || { cao: ph.caoTran, vl: 'Nano' }; })}>Có ốp</button></div></div>
        ${op && html`<label class="dong-nhap"><span>Cao ốp</span><input type="number" value=${op.cao} onChange=${(e: any) => sua((_, ph) => { ph.tuong.find(x => x.id === t.id)![mat]!.cao = Math.max(100, +e.target.value || ph.caoTran); })} /></label>
          <div class="chip-nho trai">${VL_OP.map(([vl, mau]) => html`<button class=${op.vl === vl ? 'chon' : ''} onClick=${() => sua((_, ph) => { ph.tuong.find(x => x.id === t.id)![mat]!.vl = vl; })}><i class="o-mau" style=${{ background: mau }} />${vl}</button>`)}</div>`}
      </div>`;
    };
    bang = html`<div class="bang-trong bang-cua">
      <div class="bp-dau"><b>${{ tran: 'Trần', tuong: 'Tường', san: 'Sàn' }[htTab]} · ${p.ten}${htTab === 'tran' ? ' · cao ' + p.caoTran : ''}</b><button class="nut-x" onClick=${() => setMenu(null)}>✕</button></div>
      <div class="phan-doan rong3">${(['tran', 'tuong', 'san'] as const).map(k => html`<button class=${htTab === k ? 'chon' : ''} onClick=${() => setHtTab(k)}>${{ tran: 'Trần', tuong: 'Tường', san: 'Sàn' }[k]}</button>`)}</div>
      ${htTab === 'tran' && html`
        <label class="dong-nhap rong"><span>Cao trần phòng (mm)</span><input type="number" value=${p.caoTran} onChange=${(e: any) => sua((_, ph) => { ph.caoTran = Math.max(1800, +e.target.value || 2700); })} /></label>
        <div class="nhan">Loại trần</div>
        <div class="luoi-chon c3">${nutC(!p.tran || p.tran === 'khong', 'Không tính', () => sua((_, ph) => { ph.tran = 'khong'; }))}${nutC(p.tran === 'phang', 'Phẳng', () => sua((_, ph) => { ph.tran = 'phang'; }))}${nutC(p.tran === 'giat', 'Giật cấp', () => sua((_, ph) => { ph.tran = 'giat'; }))}</div>
        <div class="nhan">Đặt đèn nhanh</div>
        <div class="luoi-chon c3">${nutC(rai.mon === 'denRoi', 'Âm trần / rọi', () => setRai({ ...rai, mon: 'denRoi' }))}${nutC(rai.mon === 'denTran', 'Ốp trần', () => setRai({ ...rai, mon: 'denTran' }))}${nutC(rai.mon === 'denChum', 'Đèn chùm', () => setRai({ ...rai, mon: 'denChum', so: 1 }))}</div>
        <div class="luoi-chon c2">${nutC(rai.theo === 'soLuong', 'Theo số lượng', () => setRai({ ...rai, theo: 'soLuong', so: 6 }))}${nutC(rai.theo === 'khoangCach', 'Theo khoảng cách', () => setRai({ ...rai, theo: 'khoangCach', so: 1200 }))}</div>
        <label class="dong-nhap rong"><span>${rai.theo === 'soLuong' ? 'Số đèn' : 'Khoảng cách (mm)'}</span><input type="number" value=${rai.so} onChange=${(e: any) => setRai({ ...rai, so: Math.max(1, +e.target.value || 1) })} /></label>
        <button class="hang-chinh" onClick=${raiDen}>💡 Rải đèn</button>`}
      ${htTab === 'tuong' && (t ? html`
        <div class="dieu-huong"><button onClick=${() => setHtT((htT - 1 + p.tuong.length) % p.tuong.length)}>‹</button><b>Tường ${tenTuong(p, p.tuong.indexOf(t))} · ${Math.round(t.dai)} mm (${p.tuong.indexOf(t) + 1}/${p.tuong.length})</b><button onClick=${() => setHtT((htT + 1) % p.tuong.length)}>›</button></div>
        ${theOp('opTrong', 'Mặt TRONG')}
        ${theOp('opNgoai', 'Mặt NGOÀI')}
        <button class="hang" onClick=${() => sua((_, ph) => { const x = ph.tuong.find(x => x.id === t.id)!; ph.tuong.forEach(y => { y.opTrong = x.opTrong && { ...x.opTrong }; y.opNgoai = x.opNgoai && { ...x.opNgoai }; }); })}>⇉ Áp cách ốp này cho mọi tường</button>
        ${ht.op > 0 && html`<div class="tk-dong"><span>Tổng ốp của phòng</span><b>${m2(ht.op)} m²</b></div>`}` : html`<p class="mo nho">Chưa có tường.</p>`)}
      ${htTab === 'san' && html`
        <div class="nhan">Len chân tường</div>
        <div class="luoi-chon c2">${nutC(!p.len, 'Không', () => sua((_, ph) => { ph.len = false; }))}${nutC(!!p.len, 'Có len chân', () => sua((_, ph) => { ph.len = true; }))}</div>
        <div class="nhan">Mẫu sàn</div>
        <div class="luoi-san">${MAU_SAN.map(([k, ten, mau]) => html`<button class=${'o-san' + ((p.san || '') === k ? ' chon' : '')} onClick=${() => sua((_, ph) => { ph.san = k || undefined; })}><i class="o-mau" style=${{ background: mau }} />${ten}</button>`)}</div>
        ${(ht.san > 0 || ht.len > 0) && html`<div class="tk-dong"><span>${ht.san > 0 ? `Sàn ${m2(ht.san)} m²` : ''}</span><b>${ht.len > 0 ? `Len ${m2(ht.len)} m` : ''}</b></div>`}`}
      <div class="chan-bang"><span /><button class="chinh rong" onClick=${() => setMenu(null)}>Xong</button></div>
    </div>`;
  }
  else if (mdT !== null && p.tuong[mdT]) {
    bang = html`<${MatDung} p=${p} iT=${mdT} setI=${(i: number) => { setMdT(i); setChon({ kieu: 'tuong', id: p.tuong[i].id }); }} chon=${chon} onChon=${(c: Chon) => setChon(c)} sua=${sua} setBan=${setBan} soO=${soO} soVat=${soVat}
      onDinhKem=${() => moDinhKem({ loai: 'tuong', id: p.tuong[mdT].id })} onNhac=${(s: string) => setNhac({ s })} onDong=${() => setMdT(null)} />`;
  }
  else if (cgJ !== null && p.tuong[cgJ]) {
    const n = p.tuong.length, c = cotGoc(p, cgJ);
    const thang = (j: number) => { const g = gocTrong(p, j); return g === null || Math.abs(g - 180) < 1; };   // điểm thẳng: không hỏi
    const dsG = p.tuong.map((_, j) => j).filter(j => !thang(j));
    const tiep = (j0: number) => { const lui = j0 < cgJ; let j = j0; while (j >= 0 && j < n && thang(j)) j += lui ? -1 : 1; if (j < 0) return; if (j >= n) { setCgJ(null); setNhac({ s: 'Đã xong cột góc' }); } else { setCgJ(j); const c2 = cotGoc(hien(), j); if (c2) setCgSo(c2); } };
    const dat = (v: [number, number] | null, j: number) => sua((_, ph) => { const a = ph.cotGoc || []; while (a.length < n) a.push(null); a[j] = v; ph.cotGoc = a; });
    bang = html`<div class="bang-trong bang-cua">
      <div class="bp-dau"><div><b class="cam">▣ Góc ${tenGoc(cgJ, p)} (${dsG.indexOf(cgJ) + 1}/${dsG.length}) · cột ĐƯA RA?</b><br /><small class="mo">Đang: ${c ? `cột đưa ${c[0]}×${c[1]}` : 'cột bằng tường'}</small></div><button class="nut-x" onClick=${() => setCgJ(null)}>✕</button></div>
      <div class="luoi2">
        <label class="dong-nhap doc"><span>↔ Ngang (theo tường ${tenTuong(p, cgJ)})</span><input type="number" value=${cgSo[0]} onChange=${(e: any) => setCgSo([Math.max(0, +e.target.value || 0), cgSo[1]])} /></label>
        <label class="dong-nhap doc"><span>↕ Dọc (theo tường ${tenTuong(p, (cgJ - 1 + n) % n)})</span><input type="number" value=${cgSo[1]} onChange=${(e: any) => setCgSo([cgSo[0], Math.max(0, +e.target.value || 0)])} /></label>
      </div>
      <div class="luoi2"><button class="o-chon chon" onClick=${() => { dat(cgSo, cgJ); tiep(cgJ + 1); }}>✓ Có · đưa ${cgSo[0] === cgSo[1] ? cgSo[0] : cgSo.join('×')}</button><button class="o-chon" onClick=${() => { dat(null, cgJ); tiep(cgJ + 1); }}>✕ Không</button></div>
      <div class="luoi3"><button class="o-vuong" disabled=${dsG.indexOf(cgJ) <= 0} onClick=${() => tiep(cgJ - 1)}>‹ Trước</button><button class="o-vuong" onClick=${() => { for (let j = cgJ; j < n; j++) if (!thang(j)) dat(cgSo, j); setCgJ(null); setNhac({ s: `Đã áp cột ${cgSo.join('×')} cho góc ${tenGoc(cgJ, p)} → ${tenGoc(n - 1, p)}` }); }}>Áp cho mọi góc còn lại</button><button class="o-vuong" onClick=${() => setCgJ(null)}>Xong</button></div>
    </div>`;
  }
  else if (vatChon && MON[vatChon.mon]?.hinh === 'cauThang' && thangBan === 'sua') {
    bang = html`<${BangThang} p=${p} vt=${vatChon} suaV=${suaV} onMatCat=${() => { setThangBan('mc'); setMcVe(null); }} onXoa=${() => { xoaVat(vatChon.id); setThangBan(null); }} onXong=${() => setThangBan(null)} />`;
  }
  else if (vatChon && MON[vatChon.mon]?.hinh === 'cauThang' && thangBan === 'mc') {
    bang = html`<${BangMatCat} p=${p} vt=${vatChon} i=${mcVe} suaV=${suaV} setBan=${setBan} onChonVe=${setMcVe} onNhac=${(s: string) => setNhac({ s })} onAnh=${() => moDinhKem({ loai: 'vat', id: vatChon.id })} onXong=${() => { if (mcVe !== null) setMcVe(null); else setThangBan(null); }} />`;
  }
  else if (vatChon && MON[vatChon.mon]?.hinh === 'cauThang') {
    const n = hinhThang(layThang(vatChon), vatChon.rong / 2, vatChon.sau / 2, p.caoTran).bac;
    const kieu = { thang: '', L: ' 2 vế vuông góc', U: ' 2 vế song song', U3: ' 3 vế', xoan: ' xoắn ốc' }[layThang(vatChon).kieu];
    bang = html`<div class="bang-trong bang-cua">
      <div class="bp-dau"><div><b>Cầu thang${kieu} ${n} bậc</b> <span class="the-uoc">≈ ước</span></div><button class="nut-x" onClick=${() => setChon(null)}>✕</button></div>
      ${the6({ sua: () => setThangBan('sua'), xoay: () => xoayVat(vatChon.id, 90), lat: () => suaV(vatChon.id, x => { const t = layThang(x); t.rePhai = !t.rePhai; x.thang = t; }), nhan: () => nhanBanVat(vatChon), ghi: () => moDinhKem({ loai: 'vat', id: vatChon.id }), xoa: () => xoaVat(vatChon.id) })}
      <div class="so-to">${vatChon.rong}×${vatChon.sau}<small> · ${vatChon.goc || 0}°</small></div>
      <div class="nhan">Thêm</div>
      <button class="hang" onClick=${() => kcLanLuot(vatChon.id, 0)}>📏 Đo thang (còn ${khoangCach(H.tuong, vatChon).length})</button>
      <button class="hang" onClick=${() => { setThangBan('mc'); setMcVe(null); }}>⟋ Mặt cắt gầm</button>
    </div>`;
  }
  else if (vatChon) {
    const m = MON[vatChon.mon];
    const diem = m.kieu === 'tuongDiem';
    const i = vatChon.tuong ? p.tuong.findIndex(t => t.id === vatChon.tuong) : -1;
    bang = html`<div class="bang-trong bang-cua">
      <div class="bp-dau"><div><b>${m.ten}${i >= 0 ? ' · tường ' + tenTuong(p, i) : ''}</b></div><button class="nut-x" onClick=${() => setChon(null)}>✕</button></div>
      ${the6({ sua: () => soVat(vatChon.id, dsKhoaVat(vatChon)[0]), xoay: vatChon.tuong ? undefined : () => xoayVat(vatChon.id, 90), lat: vatChon.tuong ? undefined : () => suaV(vatChon.id, x => { x.lat = !x.lat; }), nhan: () => nhanBanVat(vatChon), ghi: () => moDinhKem({ loai: 'vat', id: vatChon.id }), xoa: () => xoaVat(vatChon.id) })}
      ${!diem && html`<div class="so-to">${Math.round(vatChon.rong)}×${Math.round(vatChon.sau)}<small> mm</small></div>`}
      ${vatChon.tuong && html`<div class="chu-giai"><span class="st-do">■ số đo</span><span class="st-tinh">■ tự tính</span><span class="st-uoc">■ ≈ ước theo hình</span></div>`}
      ${dsKhoaVat(vatChon).map(k => {
        const coSt = k === 'cachDau' || k === 'cachCuoi';
        const st = coSt ? trangThaiVat(vatChon, k) : 'thuong';
        const v = Math.round(giaVat(p, vatChon, k));
        return html`<button class="the-so" onClick=${() => soVat(vatChon.id, k)}>
          <span><span class="ten-so">${chuVat(p, vatChon, k)}</span>${coSt && html`<small>${st === 'do' ? 'đã đo' : st === 'tinh' ? 'tự tính' : 'chưa đo'}</small>`}</span>
          <b class=${'st-' + st + (v < 0 ? ' am' : '')}>${st === 'uoc' ? '≈' : ''}${v}${k === 'goc' ? '°' : ''}</b></button>`;
      })}
      ${m.co && html`<div class="nhan">Cỡ nhanh</div><div class="chip-nho trai">${m.co.map(([nh, r, d]) => html`<button class=${vatChon.rong === r && vatChon.sau === d ? 'chon' : ''} onClick=${() => suaV(vatChon.id, (x, p2) => { x.rong = r; x.sau = d; if (x.do === 'cachCuoi' && x.soDo !== undefined) datSoVat(p2, x, 'cachCuoi', x.soDo, diem); })}>${nh}</button>`)}</div>`}
      <label class="dong-nhap doc"><span>Ghi chú</span><textarea rows="2" value=${vatChon.ghiChu || ''} placeholder="Mã hàng, màu, vị trí…" onChange=${(e: any) => suaV(vatChon.id, x => { x.ghiChu = e.target.value.trim() || undefined; })} /></label>
      <p class="mo nho">${vatChon.tuong ? 'Kéo trên bản vẽ để dời dọc tường · chạm số trên bản vẽ để sửa nhanh' : 'Kéo để dời, gần tường tự áp sát · chạm số khoảng cách trên bản vẽ để dời đúng số'}</p>
    </div>`;
  }
  else if (oChon) {
    const t = p.tuong.find(t => t.id === oChon.tuong)!;
    const i = p.tuong.indexOf(t);
    const md = MAC_DINH_O[oChon.loai];
    const kieu: KieuMo = kieuMoO(oChon);
    const coCanh = oChon.loai === 'cuaDi' || oChon.loai === 'cuaSo';
    const CHAT_LIEU = oChon.loai === 'cuaSo'
      ? ['Nhôm kính', 'Nhựa lõi thép', 'Gỗ tự nhiên', 'Sắt', 'Kính cường lực']
      : ['Gỗ tự nhiên', 'Gỗ công nghiệp', 'Composite', 'Nhôm kính', 'Nhựa lõi thép', 'Thép vân gỗ', 'Sắt', 'Kính cường lực'];
    const nut = (chon: boolean, ten: string, lam: () => void) => html`<button class=${'o-chon' + (chon ? ' chon' : '')} onClick=${lam}>${ten}</button>`;
    bang = html`<div class="bang-trong bang-cua">
      <div class="bp-dau"><div><b>${md.ten} · tường ${tenTuong(p, i)}</b></div><button class="nut-x" onClick=${() => setChon(null)}>✕</button></div>
      ${the6({ sua: () => soO(oChon.id, THU_TU.find(k => trangThaiO(oChon, k) === 'uoc') || 'rong'), xoay: coCanh ? () => suaO(oChon, x => { x.vao = !x.vao; }) : undefined, lat: coCanh ? () => suaO(oChon, x => { x.lat = !x.lat; }) : undefined,
        nhan: () => { const id = maMoi(); sua((_, ph) => { ph.o.push({ ...JSON.parse(JSON.stringify(oChon)), id, ma: undefined, do: [], soDo: {}, cach: Math.max(0, Math.min(oChon.cach + oChon.rong + 300, t.dai - oChon.rong)) }); }); setChon({ kieu: 'o', id }); },
        ghi: () => moDinhKem({ loai: 'o', id: oChon.id }), xoa: () => { sua((_, ph) => { ph.o = ph.o.filter(o => o.id !== oChon.id); }); setChon(null); } })}
      <div class="chu-giai"><span class="st-do">■ số đo</span><span class="st-tinh">■ tự tính</span><span class="st-uoc">■ ≈ ước theo hình</span></div>
      ${THU_TU.map(k => { const st = trangThaiO(oChon, k); const v = Math.round(giaTriO(p, oChon, k)); return html`<button class="the-so" onClick=${() => soO(oChon.id, k)}>
        <span><span class="ten-so">${chuO(p, oChon, k)}</span><small>${st === 'do' ? 'đã đo' : st === 'tinh' ? 'tự tính' : 'chưa đo'}</small></span>
        <b class=${'st-' + st + (v < 0 ? ' am' : '')}>${st === 'uoc' ? '≈' : ''}${v}</b></button>`; })}
      ${coCanh && html`<div class=${'luoi-chon c' + (oChon.loai === 'cuaSo' ? 3 : 2)}>
        ${nut(kieu === 'quay', 'Mở quay', () => suaO(oChon, x => { x.kieuMo = 'quay'; }))}
        ${nut(kieu === 'truot', 'Trượt', () => suaO(oChon, x => { x.kieuMo = 'truot'; }))}
        ${oChon.loai === 'cuaSo' && nut(kieu === 'coDinh', 'Cố định', () => suaO(oChon, x => { x.kieuMo = 'coDinh'; }))}
      </div>`}
      <div class="nhan">▤ Thông tin ${md.ten.toLowerCase()}</div>
      <label class="dong-nhap"><span>Mã</span><input value=${oChon.ma || ''} placeholder=${maTuDong(p, oChon) + ' (tự đánh)'} onChange=${(e: any) => suaO(oChon, x => { x.ma = e.target.value.trim() || undefined; })} /></label>
      ${coCanh && html`<div class="dong-nhap"><span>Số cánh</span><div class="phan-doan so-canh">
        <button class=${!oChon.soCanh ? 'chon' : ''} onClick=${() => suaO(oChon, x => { delete x.soCanh; })}>Tự (${soCanhO({ ...oChon, soCanh: 0 })})</button>
        ${[1, 2, 3, 4].map(n => html`<button class=${oChon.soCanh === n ? 'chon' : ''} onClick=${() => suaO(oChon, x => { x.soCanh = n; })}>${n}</button>`)}
      </div></div>`}
      ${coCanh && soCanhO(oChon) > 1 && html`<p class="mo nho">Rộng từng cánh: ${rongCanhO(oChon).map(w => Math.round(w)).join(' + ')} mm</p>`}
      ${coCanh && html`<label class="dong-nhap"><span>Chất liệu</span><input value=${oChon.chatLieu || ''} placeholder="chọn bên dưới hoặc gõ" onChange=${(e: any) => suaO(oChon, x => { x.chatLieu = e.target.value.trim() || undefined; })} /></label>
      <div class="chip-nho">${CHAT_LIEU.map(c => html`<button class=${oChon.chatLieu === c ? 'chon' : ''} onClick=${() => suaO(oChon, x => { x.chatLieu = x.chatLieu === c ? undefined : c; })}>${c}</button>`)}</div>`}
      <label class="dong-nhap doc"><span>Ghi chú</span><textarea rows="2" value=${oChon.ghiChu || ''} placeholder="Màu, phụ kiện, khoá…" onChange=${(e: any) => suaO(oChon, x => { x.ghiChu = e.target.value.trim() || undefined; })} /></label>
      <p class="mo nho">Kéo cửa trên bản vẽ để dời dọc tường · chạm số trên bản vẽ để sửa nhanh · <b>Q</b> đổi chiều mở · <b>⇧Q</b> lật bản lề</p>
    </div>`;
  } else if (tuongChon) {
    const i = p.tuong.indexOf(tuongChon);
    const soO2 = p.o.filter(o => o.tuong === tuongChon.id).length;
    const theGon = html`<div class="the-gon chi-dt">
      <div class="tg-dau"><b>Tường ${tenTuong(p, i)}</b><span class=${'huy-hieu' + (tuongChon.daDo ? ' xanh' : '')}>${tuongChon.daDo ? '✓ đã đo' : '≈ ước'}</span>
        <b class="tg-so" onClick=${() => moSo(tuongChon.id)}>${Math.round(tuongChon.dai)}</b>
        <button class="nut-x" title="Thêm thao tác" onClick=${() => setMoRong(true)}>⋯</button><button class="nut-x" onClick=${() => setChon(null)}>✕</button></div>
      <div class="luoi2"><button class="tg-phu" onClick=${() => { const n = p.tuong.length; setChon({ kieu: 'tuong', id: p.tuong[(i + 1) % n].id }); }}>→ Tường kế</button><button class="tg-phu" onClick=${() => doiCc('dat')}>＋ Đặt cửa</button></div>
      <div class="tg-hang"><button onClick=${() => moSo(tuongChon.id)}>${IC_KS.sua}<small>Sửa số</small></button>
        <button class="tg-chinh" onClick=${() => setMdT(i)}>${IC_KS.matDung} Mặt đứng</button>
        <button onClick=${() => moDinhKem({ loai: 'tuong', id: tuongChon.id })}>${IC_KS.ghi}<small>Ghi chú/Ảnh</small></button></div>
    </div>`;
    bang = html`${theGon}<div class="bang-trong day-du">
      <div class="bp-dau"><div><b>Tường ${tenTuong(p, i)}</b> <span class=${'huy-hieu' + (tuongChon.daDo ? ' xanh' : '')}>${tuongChon.daDo ? '✓ đã đo' : '≈ ước'}</span></div><button class="nut-x" onClick=${() => setChon(null)}>✕</button></div>
      ${the6({ sua: () => moSo(tuongChon.id), ghi: () => moDinhKem({ loai: 'tuong', id: tuongChon.id }), xoa: p.khep || i === 0 || i === p.tuong.length - 1 ? () => xoaTuongChon(tuongChon.id) : undefined })}
      <div class="so-to">${Math.round(tuongChon.dai)}<small> mm</small></div>
      <div class="nhan">Thao tác</div>
      <button class="hang" onClick=${() => setMdT(i)}>▥ Mặt đứng</button>
      <button class="hang" onClick=${() => setBan({ tieuDe: `Điểm đo trên tường ${tenTuong(p, i)}`, phu: `cách góc ${tenGoc(i, p)} · tường gãy thì nhập góc ở điểm này sau`, xong: v => {
        let id: string | null = null;
        sua((_, ph) => { id = themDiem(ph, tuongChon.id, v); });
        setBan(null);
        if (!id) setNhac({ s: `Điểm phải nằm trong tường (0 – ${Math.round(tuongChon.dai)})` });
        else { setNhac({ s: 'Đã thêm điểm đo — chạm số từng đoạn để nhập, chạm điểm để nhập góc' }); setChon({ kieu: 'tuong', id: tuongChon.id }); }
      } })}>＋ Điểm đo (tường không thẳng)</button>
      <button class="hang" onClick=${() => { const n = p.tuong.length; setChon({ kieu: 'tuong', id: p.tuong[(i + 1) % n].id }); }}>→ Tường kế <kbd>Tab</kbd></button>
      ${[i, (i + 1) % p.tuong.length].map(j => { const g = gocTrong(p, j); return g === null ? null : html`<button class="hang" onClick=${() => moGocBan(j)}>∠ Góc ${tenGoc(j, p)}: <b>${p.tuong[j].khoaGoc ? '' : '≈'}${(Math.round(g * 10) / 10).toLocaleString('vi-VN')}°</b></button>`; })}
      <button class="hang" onClick=${() => { doiCc('dat'); }}>＋ Đặt cửa / cửa sổ ${soO2 ? `(${soO2} ô)` : ''}</button>
      ${tuongChon.daDo && html`<button class="hang" onClick=${() => sua((_, ph) => { const t = ph.tuong.find(t => t.id === tuongChon.id)!; t.daDo = false; })}>≈ Bỏ số đo (cho tự tính)</button>`}
      ${!p.khep && i === p.tuong.length - 1 && html`<button class="hang do-chu" onClick=${() => { xoaTuongCuoi(); setChon(null); }}>${IC.xoa} Xoá tường cuối</button>`}
      <div class="nhan">Thêm</div>
      <button class="hang" onClick=${() => setChon({ kieu: 'phong' })}>▢ Chọn cả phòng</button>
    </div>`;
  } else {
    bang = html`<div class="bang-trong">
      <div class="dau-phong"><b>${p.ten}</b>${p.khep ? html`<div class="so-lon">${m2(tk.dienTich)} m²</div><small class="xanh-chu">khép kín ✓</small>` : html`<small class="mo">${p.tuong.length ? 'chuỗi tường hở' : 'chưa vẽ'}</small>`}</div>
      ${dsTuong}
      ${dsGoc}
      <div class="nhom"><div class="nhan">Phòng</div>
        ${p.tuong.length >= 3 && !coXien && html`<button class="hang" onClick=${() => setHienGoc(!hienGoc)}>∠ ${hienGoc ? 'Ẩn góc' : 'Chỉnh góc / tường xiên (phòng không vuông)'}</button>`}
        <button class="hang" onClick=${() => { setChon({ kieu: 'phong' }); setMenu('phong'); }}>▢ Chọn phòng (xoay, lật, nhân bản…)</button>
        <div class="luoi3 ht-nut">${(['tran', 'tuong', 'san'] as const).map(k => html`<button class="o-vuong" onClick=${() => { setHtTab(k); setMenu('ht'); }}>${{ tran: '▭ Trần', tuong: '▥ Tường', san: '▦ Sàn' }[k]}</button>`)}</div>
        ${p.khep && p.tuong.length >= 4 && html`<button class="hang" onClick=${doCheo}>⤢ Đo chéo (phòng tự nắn)</button>`}
        ${p.khep && html`<button class="hang" onClick=${() => { setCgJ(0); setCgSo(cotGoc(p, 0) || [100, 100]); }}>▣ Cột góc đưa ra</button>`}
        <button class="hang" onClick=${() => doiCc('do')}>📏 Đo lần lượt <kbd>N</kbd></button>
        <button class="hang" onClick=${() => moDinhKem({ loai: 'phong', id: p.id })}>📎 Đính kèm phòng</button>
        <button class="hang" onClick=${() => doiCc('tong')}>✓ Tổng kết <kbd>G</kbd></button>
        <div class="luoi2 nho-tren"><div class="o-thong"><small>Trần</small><b>${p.caoTran}</b></div><div class="o-thong"><small>Dày tường</small><b>${p.day}</b></div></div>
      </div>
    </div>`;
  }
  if (chon?.kieu === 'phong' && !ban && !menu && cc !== 'tong') bang = html`<div class="the-gon chi-dt">
      <div class="tg-dau"><b>${p.ten}</b><span class="huy-hieu">${p.khep ? 'khép kín' : 'hở'}</span>
        <b class="tg-so">${m2(tk.dienTich)} m²</b>
        <button class="nut-x" title="Thêm thao tác" onClick=${() => setMoRong(true)}>⋯</button><button class="nut-x" onClick=${() => setChon(null)}>✕</button></div>
      ${p.khep && html`<button class="tg-phu rong" onClick=${() => { setChon(null); doiCc('cot'); }}>▣ Cột góc đưa ra</button>`}
      <div class="tg-hang sau">
        <button class="tg-chon" onClick=${() => setMenu('phong')}>${IC_KS.sua}<small>Sửa số</small></button>
        <button onClick=${() => xoayPhong(90)}>${IC_KS.xoay}<small>Xoay</small></button>
        <button onClick=${latPhong}>${IC_KS.lat}<small>Lật</small></button>
        <button onClick=${nhanBan}>${IC_KS.nhan}<small>Nhân bản</small></button>
        <button onClick=${() => moDinhKem({ loai: 'phong', id: p.id })}>${IC_KS.ghi}<small>Ghi chú/Ảnh</small></button>
        <button class="do-chu" onClick=${xoaPhong}>${IC_KS.xoa}<small>Xoá</small></button></div>
    </div><div class="bang-trong day-du bang-chon-phong">
    <div class="bcp-dau"><b>${p.ten}</b><span class=${'huy-hieu' + (p.tuong.length && p.tuong.every(t => t.daDo) ? ' xanh' : ' lam')}>${p.tuong.length && p.tuong.every(t => t.daDo) ? '✓ đã đo' : 'tự tính'}</span><button class="nut-x" onClick=${() => setChon(null)}>✕</button></div>
    <div class="bcp-so">${p.khep ? m2(tk.dienTich) + ' m²' : 'chưa khép'}</div>
    <div class="nhan">Thao tác</div>
    <button class="hang" onClick=${suaSoPhong}>${IC_KS.sua} Sửa số <kbd>Enter</kbd></button>
    <button class="hang" onClick=${() => xoayPhong(90)}>${IC_KS.xoay} Xoay <kbd>Q</kbd></button>
    <button class="hang" onClick=${latPhong}>${IC_KS.lat} Lật <kbd>⇧Q</kbd></button>
    <button class="hang" onClick=${nhanBan}>${IC_KS.nhan} Nhân bản <kbd>Ctrl+D</kbd></button>
    <button class="hang" onClick=${() => moDinhKem({ loai: 'phong', id: p.id })}>${IC_KS.ghi} Ghi chú/Ảnh</button>
    <button class="hang do-chu" onClick=${xoaPhong}>${IC_KS.xoa} Xoá <kbd>E</kbd></button>
    <div class="nhan">Thêm</div>
    ${p.khep && html`<button class="hang" onClick=${hoiCotGoc}>${IC_KS.cot} Cột góc đưa ra (hỏi lần lượt)</button>`}
    <button class="hang" onClick=${() => { setHtTab('san'); setMenu('ht'); }}>${IC_KS.son} Hoàn thiện (sàn · trần · ốp)</button>
    <button class="hang" onClick=${() => setTrang('duToan')}>${IC_KS.duToan} Dự toán</button>
    <button class="hang" onClick=${() => setMenu('phong')}>${IC_KS.thongTin} Thông tin phòng (tên, màu, trần…)</button>
    <button class="hang" onClick=${latDoc}>${IC_KS.latDoc} Lật trên ↔ dưới</button>
    <button class="hang" onClick=${xoaTrang}>${IC_KS.ghi} Xoá trắng — vẽ lại</button>
    ${p.khep && html`<button class="hang" onClick=${() => datMoiCot(true)}>${IC_KS.cot} Cột góc nhanh (mọi góc)</button>`}
  </div>`;

  const thanhDuoi = cc === 've' ? html`<div class="thanh-duoi">
      <button class=${'chip-nut' + (veKieu !== 'daGiac' ? ' chon' : '')} onClick=${() => { setVeKieu('net'); setNhac({ s: 'Vẽ tường: vẽ tay một nét quanh phòng, nhấc tay là tự nắn thành tường vuông góc.' }); }}>${IC.ve} Vẽ tường</button>
      <button class=${'chip-nut' + (veKieu === 'daGiac' ? ' chon' : '')} onClick=${() => { setVeKieu('daGiac'); setNhac({ s: 'Đa giác: chạm từng đỉnh, chạm lại đỉnh đầu để khép. Kéo nền để dời.' }); }}>⬠ Đa giác</button>
      <button class="chip-nut" onClick=${() => mau('cn')}>▭ Chữ nhật</button>
      <button class="chip-nut" onClick=${() => mau('l')}>⌐ Chữ L</button>
      ${!p.khep && p.tuong.length >= 2 && html`<button class="chip-nut" onClick=${khepVaBao}>◯ Khép phòng</button>`}
      ${!p.khep && p.tuong.length > 0 && html`<button class="chip-nut" onClick=${xoaTuongCuoi}>↶ Bỏ tường cuối</button>`}
      ${p.tuong.length > 0 && html`<button class="chip-nut" onClick=${xoaTrang}>🧹 Xoá trắng</button>`}
    </div>`
    : cc === 'cot' && p.khep && cgJ === null ? html`<div class="thanh-duoi">
      <button class="chip-nut" onClick=${() => datMoiCot(true)}>⇱ Đưa ra mọi góc</button>
      <button class="chip-nut" onClick=${() => datMoiCot(false)}>⇲ Thu mọi góc</button>
      <button class=${'chip-nut' + (cgJ !== null ? ' chon' : '')} onClick=${() => { const j0 = p.tuong.findIndex((_, j) => { const g = gocTrong(p, j); return g !== null && Math.abs(g - 180) >= 1; }); if (j0 < 0) return; setCgJ(j0); setCgSo(cotGoc(p, j0) || [ct.cotGocMacDinh || 100, ct.cotGocMacDinh || 100]); }}>${IC.cot} Hỏi từng góc</button>
      <button class="chip-nut" onClick=${() => { doiCc('dat'); setNhomDat('ketCau'); setTimDat(''); chonMon('cot'); }}>＋ Cột rời</button>
    </div>`
    : null;
  const dsMonHien = timDat.trim() ? timMon(timDat) : DS_MON.filter(x => x.nhom === nhomDat);
  const thanhDat = cc === 'dat' && html`<div class="thanh-dat">
    <div class="hang-chip">
      <input class="tim-mon" placeholder="🔍 Tìm món..." value=${timDat} onInput=${(e: any) => setTimDat(e.target.value)} />
      ${NHOM.map(n => html`<button class=${'chip-nut' + (!timDat.trim() && nhomDat === n ? ' chon-dac' : '')} onClick=${() => { setNhomDat(n); setTimDat(''); if (MON[datMon].nhom !== n) chonMon(DS_MON.find(x => x.nhom === n)!.k); }}>${BIEU_NHOM[n]} ${TEN_NHOM[n]}</button>`)}
    </div>
    <div class="hang-chip">
      ${dsMonHien.map(mo => html`<button class=${'chip-nut' + (datMon === mo.k ? ' chon' : '')} onClick=${() => chonMon(mo.k)}>${!timDat.trim() && dsMonHien.indexOf(mo) < 7 ? html`<kbd>${dsMonHien.indexOf(mo) + 1}</kbd>` : null}${mo.ten}</button>`)}
      ${!dsMonHien.length && html`<span class="mo nho">Không có món nào khớp.</span>`}
    </div>
  </div>`;

  const hopBong = bong && (() => {
    const i = p.tuong.findIndex(t => t.id === bong.tuong);
    return html`<div class="hop-bong">
      <div><b>${MAC_DINH_O[bong.loai].ten}</b> · tường ${tenTuong(p, i)} · cách ${tenGoc(i, p)} <b class="cam">${bong.cach}</b></div>
      <div class="hang-nut"><button onClick=${() => setBong(null)}>✕ Huỷ</button><button onClick=${goCach}>Gõ khoảng cách…</button><button class="chinh" onClick=${datBong}>✓ Đặt</button></div>
    </div>`;
  })();

  const bangRong = (thangBan === 'mc' && mcVe !== null) || (mdT !== null && !!p.tuong[mdT]);
  const hopBongVat = bongVat && (() => {
    const m = MON[bongVat.mon];
    if (bongVat.tuong) {
      const i = p.tuong.findIndex(t => t.id === bongVat.tuong);
      return html`<div class="hop-bong">
        <div><b>${m.ten}</b> · tường ${tenTuong(p, i)} · cách ${tenGoc(i, p)} <b class="cam">${bongVat.do ? '' : '≈'}${bongVat.cach}</b>${m.kieu === 'tuongDiem' ? ' (tới tâm)' : ''}</div>
        <div class="hang-nut"><button onClick=${() => setBongVat(null)}>✕ Huỷ</button>${!m.hetTuong && html`<button onClick=${goCachVat}>Gõ khoảng cách…</button>`}<button class="chinh" onClick=${datVat}>✓ Đặt</button></div>
      </div>`;
    }
    return html`<div class="hop-bong">
      <div><b>${m.ten}</b> · ${m.hinh === 'cauThang' ? 'kéo để dời (gần tường tự sát) · chi tiết sửa sau khi đặt' : `${bongVat.rong}×${bongVat.sau} · kéo để dời (gần tường tự áp sát) · ${bongVat.goc || 0}°`}</div>
      ${m.co && html`<div class="chip-nho trai nho-tren">${m.co.map(([nh, r, d]) => html`<button class=${bongVat.rong === r && bongVat.sau === d ? 'chon' : ''} onClick=${() => doiBong(b => ({ ...b, rong: r, sau: d }))}>${nh}</button>`)}</div>`}
      <div class="hang-nut"><button onClick=${() => setBongVat(null)}>✕ Huỷ</button><button onClick=${() => doiBong(b => ({ ...b, goc: ((b.goc || 0) + 90) % 360 }))}>⟳ 90°</button><button class="chinh" onClick=${datVat}>✓ Đặt</button></div>
    </div>`;
  })();

  return html`<div class="khung-app">
    <header class="thanh-tren">
      <button class="nut-ic" onClick=${() => setMenu(menu === 'ct' ? null : 'ct')}>${IC.menu}</button>
      <div class="tieu-de" onClick=${suaTenCT}><b>${ct.ten}</b><small>${ct.suaLuc} · trần ${p.caoTran} — chạm để sửa</small></div>
      <div class="nhom-tren">
        <div class="phan-doan"><button class=${sapXep ? '' : 'chon'} onClick=${() => setSapXep(false)}>2D</button><button onClick=${() => setXem3d(true)}>3D</button><button class=${sapXep ? 'chon' : ''} onClick=${() => { setSapXep(!sapXep); setTangXem(p.tang || 0); setChon(null); setBan(null); setMdT(null); }}>Sắp xếp</button><button onClick=${moMatCat}>Mặt cắt</button></div>
        <div class="phan-doan dim">${[0, 1, 2, 3].map(d => html`<button class=${dim === d ? 'chon' : ''} onClick=${() => { setDim(d as 0); setNhac({ s: TB_DIM[d] }); }}>${html`<span class="an-dt">DIM </span>`}${d}</button>`)}</div>
        <button class=${'nut-may ' + db.tt} title=${!nguoi ? 'Đăng nhập để lưu theo tài khoản' : db.tt === 'loi' ? 'Lỗi đồng bộ: ' + db.loi : db.tt === 'dang' ? 'Đang lưu lên tài khoản…' : 'Đã lưu vào tài khoản ' + nguoi.email} onClick=${() => nguoi ? (db.tt === 'loi' ? dongBoHet() : setMenu(menu === 'ct' ? null : 'ct')) : dangNhap()}>
          ${nguoi?.anh ? html`<img src=${nguoi.anh} referrerpolicy="no-referrer" />` : html`<svg viewBox="0 0 24 24" class="ic"><path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5 4.25 4.25 0 0 0 7 18z" /></svg>`}
          ${nguoi ? html`<i />` : html`<span>Đăng nhập</span>`}${hop?.length ? html`<b>${hop.length}</b>` : null}</button>
        <button class=${'nut-ic' + (laser ? ' bat' : '')} title=${laser ? 'Đang nối ' + laser.ten : 'Thước laser Bluetooth'} onClick=${bamLaser}><svg viewBox="0 0 24 24" class="ic"><path d="M7 7l10 10-5 5V2l5 5L7 17" /></svg></button>
        <button class="nut-ic" title="Hoàn tác (Ctrl+Z)" onClick=${() => hoanTac()} disabled=${!lich.current.lui.length}>${IC.hoan}</button>
        <button class="nut-ic" title="Cài đặt" onClick=${() => setTrang('caiDat')}><svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></svg></button>
        <button class="nut-ic an-dt" title="Làm lại (Ctrl+Shift+Z)" onClick=${() => hoanTac(true)} disabled=${!lich.current.toi.length}>${IC.lam}</button>
      </div>
      ${menu === 'ct' && html`<div class="man-che chi-dt" onClick=${() => setMenu(null)} />`}
      ${menu === 'ct' && html`<div class="menu-ct" onClick=${(e: Event) => e.stopPropagation()}>
        <div class="bp-dau chi-dt"><b>Công trình · menu</b><button class="nut-x" onClick=${() => setMenu(null)}>✕</button></div>
        <div class="tai-khoan">${nguoi ? html`
          <div class="tk-dau">${nguoi.anh ? html`<img src=${nguoi.anh} referrerpolicy="no-referrer" />` : null}<div><b>${nguoi.ten}</b><small>${nguoi.email}</small></div></div>
          <small class=${'tk-tt ' + db.tt}>${db.tt === 'dang' ? '⟳ Đang lưu lên tài khoản…' : db.tt === 'loi' ? '⚠ ' + db.loi : db.luc ? '☁ Đã đồng bộ lúc ' + new Date(db.luc).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '☁ Đã nối tài khoản'}</small>
          ${ct.nhanTu && html`<small class="tk-tt">📥 Công trình của ${ct.nhanTu} · ${ct.quyenNhan === 'xem' ? 'chỉ xem' : 'được sửa'}</small>`}
          <div class="luoi2"><button onClick=${() => { setMoHop(true); setMenu(null); hopNhan(nguoi.email).then(setHop).catch(() => {}); }}>📥 Hộp nhận${hop?.length ? ` (${hop.length})` : ''}</button><button onClick=${guiNguoi}>📤 Gửi người vẽ/đo</button></div>
          <div class="luoi2"><button onClick=${() => { dongBoHet(); }}>⟳ Đồng bộ ngay</button><button onClick=${xemChiaSe}>👥 Đã gửi cho ai</button></div>
          <button class="do-chu" onClick=${thoat}>Đăng xuất</button>` : html`
          <button class="nut-google" onClick=${dangNhap}><svg viewBox="0 0 48 48" width="18" height="18"><path fill="#4285F4" d="M45 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.7-2 5-4.4 6.6v5.5h7.1C42.7 36.8 45 31.2 45 24.5z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.4l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.5 46 24 46z"/><path fill="#FBBC05" d="M11.8 28.2c-.4-1.3-.7-2.7-.7-4.2s.3-2.9.7-4.2v-5.7H4.5A22 22 0 0 0 2 24c0 3.5.8 6.9 2.5 9.9l7.3-5.7z"/><path fill="#EA4335" d="M24 10.8c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.5 2 8.1 6.9 4.5 14.1l7.3 5.7c1.7-5.2 6.5-9 12.2-9z"/></svg>Đăng nhập Google</button>
          <small>Lưu công trình, ảnh, ghi âm theo tài khoản — mở máy nào cũng thấy, gửi được cho người vẽ. <a href="./bao-mat.html" target="_blank">Chính sách bảo mật</a> · <a href="./dieu-khoan.html" target="_blank">Điều khoản</a></small>`}</div>
        <div class="luoi-menu"><button class="moi" onClick=${() => doiCT(null)}>＋ Công trình mới</button>
        <button onClick=${() => { setTrang('caiDat'); setMenu(null); }}>⚙ Cài đặt công trình</button>
        <button onClick=${() => { setTrang('duToan'); setMenu(null); }}>₫ Dự toán</button>
        <button onClick=${() => { setTrang('bangGia'); setMenu(null); }}>☰ Bảng giá</button>
        <button onClick=${() => { setTrang('hoanThien'); setMenu(null); }}>▦ Hoàn thiện</button>
        <button onClick=${() => { setDichDK(null); setTrang('dinhKem'); setMenu(null); }}>📎 Đính kèm (${(ct.dinhKem || []).length})</button>
        <button onClick=${guiCho}>↗ Gửi cho…</button>
        <button onClick=${xuatAnh}>🖼 Lưu ảnh mặt bằng (PNG)</button>
        <button onClick=${xuatJson}>⤓ Xuất file công trình (.json)</button>
        <button onClick=${nhapJson}>⤒ Mở file công trình…</button>
        <button onClick=${() => { window.open('./huong-dan.html', '_blank'); setMenu(null); }}>📘 Hướng dẫn</button></div>
        ${(() => { const kho = Object.values(docKho()); return kho.length ? html`<div class="nhan">Công trình đã đo</div>${kho.sort((a, b) => b.suaLuc.localeCompare(a.suaLuc)).map(c => html`<div class="dong-ct"><button onClick=${() => doiCT(c.id)}><b>${c.ten}</b><small>${c.khach ? c.khach + ' · ' : ''}${c.phong.length} phòng · ${c.suaLuc}</small></button><button class="nut-x nho" onClick=${() => xoaCT(c.id)}>✕</button></div>`)}` : null; })()}
        <small>${nguoi ? 'Lưu trên máy này và trong tài khoản ' + nguoi.email + '.' : 'Dữ liệu chỉ lưu trên máy này — đăng nhập để lưu theo tài khoản.'}</small>
      </div>`}
    </header>
    <nav class="chip-phong">
      ${ct.phong.filter(ph => (ph.tang || 0) === tangXem).map(ph => html`<button class=${'chip' + (ph.id === p.id ? ' chon' : '')} onClick=${() => { if (ph.id === p.id) setMenu(menu === 'phong' ? null : 'phong'); else { setIdP(ph.id); setChon(null); setBan(null); setBong(null); setVua(v => v + 1); setCc(ph.tuong.length ? 'chon' : 've'); } }}>
        ${ph.ten}${ph.tuong.length && !ph.khep ? ' (hở)' : ''}${ph.id === p.id ? ' ⋯' : ''}</button>`)}
      <button class="chip vien" onClick=${themPhong}>+ Phòng</button>
      ${!sapXep && html`<button class="chip vien chi-dt" onClick=${() => { setSapXep(true); setTangXem(p.tang || 0); setChon(null); setBan(null); setMdT(null); }}>🧩 Sắp xếp</button><button class="chip vien chi-dt" onClick=${moMatCat}>✂ Mặt cắt</button>`}
      ${sapXep && html`<button class="chip chon" onClick=${() => setSapXep(false)}>🧩 Sắp xếp</button>`}
      ${soTang > 1 && !sapXep && html`<span class="mo nho">· Tầng ${tangXem + 1}</span>`}
    </nav>
    <div class=${"than" + (bangRong ? " rong" : "")}>
      <aside class="cot-cc">
        ${congCu.map(([k, ten, ic, phim]) => html`<button class=${'cc' + (cc === k ? ' chon' : '')} onClick=${() => doiCc(k)}>${ic}<span>${ten}</span><kbd>${phim}</kbd></button>`)}
      </aside>
      <main class=${'vung-ve' + (cc === 'dat' ? ' dang-dat' : '')}>
        ${!sapXep && thanhDat}
        <div class="goi-y">${sapXep ? `🧩 Sắp xếp phòng: kéo phòng vào chỗ (tự hít chung vách) · đang chọn: ${phongTang.some(x => x.id === p.id) ? p.ten : '—'}` : goiY}</div>
        ${sapXep ? html`<${SapXep} ds=${phongTang} idChon=${p.id} dim=${dim} onChon=${(id: string) => setIdP(id)} onMo=${(id: string) => { setIdP(id); setSapXep(false); setCc('chon'); setVua(v => v + 1); }}
          onDoi=${(id: string, g: [number, number]) => sua(c => { const r = c.phong.find(x => x.id === id); if (r) { const dx = g[0] - r.goc[0], dy = g[1] - r.goc[1]; r.goc = g; (r.vat || []).forEach(v => { if (v.x !== undefined) { v.x += dx; v.y! += dy; } }); } })} />
          <div class="thanh-sx">
            <div class="hang-nut-sx">${Array.from({ length: soTang }, (_, i) => html`<button class=${'chip-nut' + (tangXem === i ? ' chon-dac' : '')} onClick=${() => { setTangXem(i); const r = ct.phong.find(x => (x.tang || 0) === i); if (r) setIdP(r.id); }}>Tầng ${i + 1}</button>`)}
              <button class="chip-nut" onClick=${() => { sua(c => { c.soTang = soTang + 1; }); setTangXem(soTang); }}>＋ Tầng</button>
              ${phongTang.length ? html`<button class="chip-nut" onClick=${() => { const t2 = tangXem + 1; sua((c, ph) => { ph.tang = t2; c.soTang = Math.max(soTang, t2 + 1); }); setTangXem(t2); }}>⇧ Lên tầng</button>${tangXem > 0 && html`<button class="chip-nut" onClick=${() => { const t2 = tangXem - 1; sua((_, ph) => { ph.tang = t2; }); setTangXem(t2); }}>⇩ Xuống tầng</button>`}`
                : tangXem === soTang - 1 && soTang > 1 && html`<button class="chip-nut" onClick=${() => { sua(c => { c.soTang = soTang - 1; }); setTangXem(soTang - 2); }}>✕ Bỏ tầng trống</button>`}</div>
            ${phongTang.some(x => x.id === p.id) && html`<div class="hang-nut-sx"><button class="chip-nut" onClick=${() => xoayPhong(90)}>⟳ 90°</button><button class="chip-nut" onClick=${latPhong}>⇋ Lật</button><button class="chip-nut" onClick=${latDoc}>⇵ Lật</button><button class="chip-nut" onClick=${() => { setSapXep(false); setCc('chon'); setVua(v => v + 1); }}>✎ Mở phòng</button></div>`}
          </div>` : html`<${BanVe} p=${p} mcThang=${thangBan === 'mc' && vatChon ? { id: vatChon.id, i: mcVe } : null} oChung=${oChung(p, ct.phong)} congCu=${cc} veKieu=${veKieu} onNet=${onNet} onChamCot=${chamCot} hienGoc=${hienGoc} onChamGoc=${moGocBan} onChamSoO=${soO} dim=${dim} chon=${chon} sangSo=${sangSo} vienGiat=${ct.giatVien} chamNen=${khaoSat ? chamNen : null} doDiem=${doDiem} ghim=${(ct.ghim || []).filter(g => g.phong === p.id).map((g, i) => ({ ...g, so: i + 1 }))} onChamGhim=${(id: string) => { const so = (ct.ghim || []).filter(g => g.phong === p.id).findIndex(g => g.id === id) + 1; setDichDK({ loai: 'ghim', id, phong: p.id, ten: `Ghim ${so} · ${p.ten}` }); setTrang('dinhKem'); }} gocSang=${cgJ} datMon=${datMon} bongVat=${bongVat} onBongVat=${setBongVat} onDoiVat=${doiVat} onChamKc=${chamKc} onChamSoVat=${soVat} bong=${bong} vuaKhung=${vua}
          onBong=${setBong} onChon=${(c: Chon) => { if (!c && cc === 'tong') setCc('chon'); setChon(c); setMenu(null); if (ban && !sangSo) setBan(null); }} onChamSo=${(id: string) => moSo(id)} onChamSoNgoai=${moSoNgoai} onVe=${onVe}
          onDoiO=${keoO}
          onNhac=${(s: string) => setNhac({ s })} />`}
        ${hopBong}
        ${hopBongVat}
        ${nhac && html`<div class="nhac">${nhac.s}${nhac.nut && html`<button onClick=${() => { nhac.nut!.lam(); setNhac(null); }}>${nhac.nut.ten}</button>`}</div>`}
        <div class="nut-noi">
          ${!sapXep && p.khep && html`<div class="chi-dt hang-noi">${moHT && (['tran', 'tuong', 'san'] as const).map(k => html`<button class=${'nut-tron con' + (menu === 'ht' && htTab === k ? ' bat' : '')} onClick=${() => { setHtTab(k); setMenu('ht'); setMoHT(false); }}>${IC_KS[k]}<small>${{ tran: 'Trần', tuong: 'Tường', san: 'Sàn' }[k]}</small></button>`)}</div>`}
          ${!sapXep && p.khep && html`<button class=${'chi-dt nut-tron' + (moHT ? ' dac-xanh' : '')} onClick=${() => { setMoHT(!moHT); setMoKS(false); }}><svg viewBox="0 0 24 24" class="ic"><path d="M5 4h11v5H5zM16 6.5h3v5h-7v3M12 14.5v6" /></svg><small>H.thiện</small></button>`}
          <button class=${'chi-dt nut-tron chu' + (dim ? ' dac' : '')} onClick=${() => { const d = ((dim + 1) % 4) as 0; setDim(d); setNhac({ s: TB_DIM[d] }); }}>${dim ? 'DIM ' + dim : 'DIM'}</button>
          <button class="chi-dt nut-tron chu cam" onClick=${() => setXem3d(true)}>3D</button>
          <button title="Vừa khung" onClick=${() => setVua(v => v + 1)}>${IC.khung}</button></div>
        ${!sapXep && html`<div class="khao-sat">
          ${moKS && html`<button onClick=${() => { setMoKS(false); moDinhKem({ loai: 'phong', id: p.id }); }}>${IC_KS.chup}<span>Chụp</span></button>
            <button class=${khaoSat === 'ghim' ? 'bat' : ''} onClick=${() => { setMoKS(false); setKhaoSat('ghim'); setNhac({ s: 'Chạm vào chỗ cần ghim trên mặt bằng' }); }}>${IC_KS.ghim}<span>Ghim</span></button>
            <button class=${khaoSat === 'do2' ? 'bat' : ''} onClick=${() => { setMoKS(false); setKhaoSat('do2'); setDoDiem([]); setNhac({ s: 'Chạm 2 điểm để đo khoảng cách (bắt vào góc phòng)' }); }}>${IC_KS.do2}<span>Đo 2 điểm</span></button>`}
          <button class=${khaoSat ? 'bat' : 'chinh' + (moKS ? ' mo' : '')} onClick=${() => { if (khaoSat) { setKhaoSat(null); setDoDiem([]); } else { setMoKS(!moKS); setMoHT(false); } }}>${khaoSat ? '✕ Thoát ' + (khaoSat === 'ghim' ? 'ghim' : 'đo') : html`<svg viewBox="0 0 24 24" class="ic"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg><span>Khảo sát</span>`}</button></div>`}
        ${thanhDuoi}
      </main>
      <aside class=${'bang-phai' + (ban || (phanDo && cc === 'do') || chon || menu === 'phong' || menu === 'ht' || cc === 'tong' || cgJ !== null ? ' mo-dt' : '') + (((tuongChon && !oChon && !vatChon && mdT === null) || chon?.kieu === 'phong') && !ban && !menu && cc !== 'tong' && cgJ === null && !moRong ? ' gon' : '')}>${bang}</aside>
    </div>
    <footer class="chan">
      <span class="phim-tat">${cc === 'dat' ? html`<b>1–7</b> đặt · <b>Enter</b> ✓ đặt · <b>Esc</b> huỷ bóng · ` : ''}<b>Space</b> chọn · <b>W</b> vẽ · <b>1–7</b> đặt · <b>C</b> cột · <b>N</b> đo lần lượt · <b>D</b> DIM · <b>Q</b> xoay · <b>⇧Q</b> lật · <b>Ctrl+D</b> nhân bản · <b>E</b> xoá · <b>Enter</b> sửa số · <b>Tab</b> tường kế · <b>Ctrl+Z</b> hoàn tác</span>
      <span>${p.ten}${p.khep ? ` · ${m2(tk.dienTich)} m²` : ''}</span>
    </footer>
    ${trang === 'caiDat' && html`<${CaiDat} ct=${ct} sua=${sua} onDong=${() => setTrang(null)} />`}
    ${trang === 'duToan' && html`<${DuToan} ct=${ct} sua=${sua} onBangGia=${() => setTrang('bangGia')} onHoanThien=${() => setTrang('hoanThien')} onDong=${() => setTrang(null)} />`}
    ${trang === 'bangGia' && html`<${BangGia} ct=${ct} sua=${sua} onDong=${() => setTrang('duToan')} />`}
    ${trang === 'hoanThien' && html`<${HoanThienCT} ct=${ct} sua=${sua} onDuToan=${() => setTrang('duToan')} onDong=${() => setTrang(null)} />`}
    ${moHop && html`<div class="trang-phu" onClick=${() => setMoHop(false)}><div class="trang-khung" onClick=${(e: Event) => e.stopPropagation()}>
      <div class="trang-dau"><b>📥 Hộp nhận${hop ? ` (${hop.length})` : ''}</b><button class="nut-x" onClick=${() => setMoHop(false)}>✕</button></div>
      <p class="mo nho">Công trình người khác gửi cho ${nguoi?.email || 'mày'}. Người đo gửi bằng "📤 Gửi người vẽ/đo" trong menu.</p>
      <div class="cuon">${!hop ? html`<p class="mo">Đang tải…</p>` : hop.length ? hop.map(t => html`<div class="thu-nhan">
        <div><b>${t.cong_trinh?.ten || '(đã xoá)'}</b><small>từ ${t.gui_boi || '?'} · ${new Date(t.gui_luc).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })} · ${t.quyen === 'sua' ? 'được sửa' : 'chỉ xem'}${t.cong_trinh ? ' · ' + t.cong_trinh.du_lieu.phong.length + ' phòng' : ''}</small>${t.ghi_chu ? html`<p>“${t.ghi_chu}”</p>` : null}</div>
        <div class="hang-nut"><button class="hang-chinh" disabled=${!t.cong_trinh} onClick=${() => moThuNhan(t)}>Mở</button>
          <button class="chip-nut" onClick=${async () => { if (!confirm('Bỏ công trình này khỏi Hộp nhận?')) return; await boChiaSe(t.cong_trinh_id, t.email).catch(() => {}); setHop(h => (h || []).filter(x => x !== t)); }}>Bỏ</button></div>
      </div>`) : html`<p class="mo">Chưa có gì.</p>`}</div>
    </div></div>`}
    ${trang === 'dinhKem' && html`<${DinhKemBang} ct=${ct} sua=${sua} dich=${dichDK} onXoaDich=${dichDK?.loai === 'ghim' ? () => { if (!confirm('Xoá ghim này cùng ảnh/ghi chú của nó?')) return; sua(c => { c.ghim = (c.ghim || []).filter(g => g.id !== dichDK!.id); for (const d of (c.dinhKem || []).filter(x => x.dich === dichDK!.id)) if (d.noiDung.startsWith('ref:')) xoaMedia(d.noiDung.slice(4)); c.dinhKem = (c.dinhKem || []).filter(x => x.dich !== dichDK!.id); }); setTrang(null); } : undefined} onNhac=${(s: string) => setNhac({ s })} onDong=${() => setTrang(null)}
      onChonDich=${(d: any) => { const ph = ct.phong.find(x => x.id === (d.phong || d.dich)); if (ph) { setIdP(ph.id); setTrang(null); if (d.loai === 'tuong' || d.loai === 'o' || d.loai === 'vat') setChon({ kieu: d.loai, id: d.dich } as any); setVua(v => v + 1); } }} />`}
    ${xem3d && html`<${Xem3D} p=${p} ds=${ct.phong.filter(x => (x.tang || 0) === (p.tang || 0))} caTang=${sapXep} ten=${ct.ten} dong=${() => setXem3d(false)} />`}
  </div>`;
}

