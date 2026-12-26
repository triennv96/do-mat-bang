// Màn vẽ chính: thanh trên, chip phòng, cột công cụ, vùng vẽ, bảng phải, thanh phím tắt.
import { html } from 'htm/preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { BanVe, type Bong, type Chon, type CongCu } from './banve.ts';
import { Xem3D } from './xem3d.ts';
import {
  datDai, datGoc, gocTrong, khepPhong, MAC_DINH_O, maMoi, moGoc, phongChuL, phongChuNhat, phongMau, tenGoc, tenTuong, TEN_MAU, tongKet,
  type MauHinh, type KhoaO, type KieuMo, CHU_O, kieuMoO, maTuDong, datSoO, giaTriO, trangThaiO, maO, soCanhO, boDoNgang, boSoO,
  type CongTrinh, type LoaiO, type O, type Phong,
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
const LOAI_DAT: LoaiO[] = ['cuaDi', 'cuaSo', 'oThoang', 'oTrong'];

interface BanPhim { tieuDe: string; phu: string; xong: (v: number) => void; ke?: () => void; boQua?: () => void; buoc?: string; donVi?: string; khac?: { ten: string; lam: () => void } }

// Biểu tượng nét tự vẽ
const I = (d: string) => html`<svg viewBox="0 0 24 24" class="ic"><path d=${d} /></svg>`;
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
  const xongSo = () => { const b = banR.current, v = +gtR.current; if (!b) return; if (v > 0) b.xong(v); else if (b.ke) b.ke(); };
  const [sangSo, setSangSo] = useState<string | null>(null);
  const [loaiDat, setLoaiDat] = useState<LoaiO>('cuaDi');
  const [bong, setBong] = useState<Bong | null>(null);
  const [nhac, setNhac] = useState<{ s: string; nut?: { ten: string; lam: () => void } } | null>(null);
  const [xem3d, setXem3d] = useState(false);
  const [menu, setMenu] = useState<'ct' | 'phong' | null>(null);
  const [vua, setVua] = useState(0);
  const [veKieu, setVeKieu] = useState<'tuong' | 'daGiac'>('tuong');
  const [hienGoc, setHienGoc] = useState(false);
  const [moMau, setMoMau] = useState(false);
  const lich = useRef<{ lui: string[]; toi: string[] }>({ lui: [], toi: [] });

  const p = ct.phong.find(x => x.id === idP) || ct.phong[0];
  useEffect(() => { localStorage.setItem(KHOA, JSON.stringify(ct)); }, [ct]);
  useEffect(() => { if (!nhac) return; const t = setTimeout(() => setNhac(null), nhac.nut ? 7000 : 3500); return () => clearTimeout(t); }, [nhac]);

  /** Sửa công trình qua bản sao, có ghi lịch sử để hoàn tác. */
  const sua = (f: (c: CongTrinh, ph: Phong) => void) => {
    const truoc = JSON.stringify(ctR.current);
    const c: CongTrinh = JSON.parse(truoc);
    const ph = c.phong.find(x => x.id === hien().id)!;
    f(c, ph);
    c.suaLuc = homNay();
    lich.current.lui.push(truoc); if (lich.current.lui.length > 200) lich.current.lui.shift();
    lich.current.toi = [];
    setCtRaw(c);
  };
  const hoanTac = (lai = false) => {
    const L = lich.current, tu = lai ? L.toi : L.lui, ve = lai ? L.lui : L.toi;
    const s = tu.pop(); if (!s) return;
    ve.push(JSON.stringify(ctR.current));
    const c = JSON.parse(s) as CongTrinh;
    setCtRaw(c);
    if (!c.phong.some(x => x.id === idR.current)) setIdP(c.phong[0].id);
    setChon(null); setBan(null); setSangSo(null); setBong(null);
  };

  const doiCc = (k: CongCu) => {
    setCc(k); setBong(null); setBan(null); setSangSo(null); setMenu(null);
    if (k === 've' || k === 'dat') setChon(null);
    if (k === 'do') batDauDo();
  };

  // ---------- Nhập số ----------
  const moSo = (idT: string, tuDo = false) => {
    const ph = hien();
    const i = ph.tuong.findIndex(t => t.id === idT);
    if (i < 0) return;
    setSangSo(idT); setChon({ kieu: 'tuong', id: idT });
    const chuaDo = ph.tuong.filter(t => !t.daDo).length;
    setBan({
      tieuDe: 'Tường ' + tenTuong(ph, i), phu: ph.ten + ' · đo mặt trong',
      buoc: tuDo ? `Còn ${chuaDo} tường chưa đo` : undefined,
      xong: v => {
        let lech = 0;
        sua((_, p2) => { lech = datDai(p2, idT, v); });
        if (lech > 5) setNhac({ s: `Các số đo chưa khép: lệch ${Math.round(lech)} mm. Kiểm lại một cạnh.` });
        if (tuDo) keTiep(idT, true); else { setBan(null); setSangSo(null); }
      },
      ke: () => keTiep(idT, tuDo),
      boQua: tuDo ? () => keTiep(idT, true, true) : undefined,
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
      if (tuDo) { setNhac({ s: '✓ Đã đo đủ các tường của ' + ph.ten }); setCc('chon'); }
    } else moSo(ph.tuong[j].id, tuDo);
  };
  const batDauDo = () => {
    const ph = hien();
    if (!ph.tuong.length) { setNhac({ s: 'Vẽ phòng trước rồi mới đo lần lượt.' }); setCc('ve'); return; }
    const t = ph.tuong.find(t => !t.daDo);
    if (!t) { setNhac({ s: 'Mọi tường đã có số đo. Chạm số để sửa.' }); setCc('chon'); return; }
    setCc('do');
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
  const khepVaBao = () => {
    if (hien().tuong.length < 2) { setNhac({ s: 'Cần ít nhất 2 tường để khép phòng.' }); return; }
    sua((_, ph) => khepPhong(ph, veKieu === 'tuong'));
    setCc('chon');
    setNhac({ s: `✓ Đã khép ${p.ten} — chạm số trên tường để nhập kích thước`, nut: { ten: 'Đo lần lượt', lam: batDauDo } });
  };
  const mau = (loai: 'cn' | 'l' | MauHinh) => {
    const ten = loai === 'cn' ? 'chữ nhật' : loai === 'l' ? 'chữ L' : TEN_MAU[loai].toLowerCase();
    setMoMau(false);
    if (p.tuong.length && !confirm(`Thay ${p.ten} bằng phòng ${ten} mới?`)) return;
    sua((_, ph) => {
      const m = loai === 'cn' ? phongChuNhat([0, 0], 4000, 3000, ph.ten) : loai === 'l' ? phongChuL([0, 0], 5000, 4000, 2000, 1500, ph.ten) : phongMau(loai, ph.ten);
      ph.goc = m.goc; ph.tuong = m.tuong; ph.khep = true; ph.o = [];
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
      tieuDe: 'Góc ' + tenGoc(j), donVi: '°',
      phu: `${ph.ten} · góc trong, hiện ${(Math.round(g * 10) / 10).toLocaleString('vi-VN')}°${ph.tuong[j].khoaGoc ? ' (đang giữ)' : ' (tự do)'}`,
      xong: v => {
        if (!(v > 0 && v < 360)) { setNhac({ s: 'Góc phải từ 1° đến 359°.' }); return; }
        let lech = 0;
        sua((_, p2) => { lech = datGoc(p2, j, v); });
        if (lech > 5) setNhac({ s: `Góc này làm phòng hở ${Math.round(lech)} mm. Bỏ số đo một cạnh để phòng tự khép.` });
        setBan(null);
      },
      ke: () => { const n = ph.tuong.length; moGocBan((j + 1) % n); },
      khac: ph.tuong[j].khoaGoc ? { ten: 'Thả tự do', lam: () => { sua((_, p2) => moGoc(p2, j)); setBan(null); } } : undefined,
    });
  };

  const xoaTrang = () => {
    if (p.tuong.length && !confirm(`Xoá trắng ${p.ten} để vẽ lại?`)) return;
    sua((_, ph) => { ph.tuong = []; ph.khep = false; ph.o = []; ph.goc = [0, 0]; });
    setChon(null); setCc('ve'); setVua(v => v + 1);
  };
  const xoaTuongCuoi = () => sua((_, ph) => { const t = ph.tuong.pop(); ph.o = ph.o.filter(o => o.tuong !== t?.id); ph.khep = false; });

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
    setBan({ tieuDe: 'Cách ' + tenGoc(i), phu: MAC_DINH_O[bong.loai].ten + ' · tường ' + tenTuong(p, i), xong: v => { setBong(b => b && { ...b, cach: v, daGo: true }); setBan(null); } });
  };
  const suaO = (o: O, f: (o: O) => void) => sua((_, ph) => { const x = ph.o.find(x => x.id === o.id); if (x) f(x); });
  const THU_TU: KhoaO[] = ['cachDau', 'rong', 'cachCuoi', 'cao', 'cachSan', 'denTran'];
  const chuO = (ph: Phong, o: O, k: KhoaO) => {
    const i = ph.tuong.findIndex(t => t.id === o.tuong);
    return k === 'cachDau' ? 'Cách góc ' + tenGoc(i) : k === 'cachCuoi' ? 'Cách góc ' + tenGoc((i + 1) % ph.tuong.length) : CHU_O[k];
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

  // ---------- Phòng ----------
  const themPhong = () => {
    const ph = phongTrong('Phòng ' + (ct.phong.length + 1));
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
    sua(c => c.phong.push(ph)); setIdP(ph.id); setMenu(null);
  };
  const xoayPhong = (deg: number) => sua((_, ph) => { ph.tuong.forEach(t => { t.huong = Math.atan2(Math.sin(t.huong + deg * Math.PI / 180), Math.cos(t.huong + deg * Math.PI / 180)); }); });
  const latPhong = () => sua((_, ph) => {
    // Lật trái ↔ phải: đảo hướng ngang, rồi đảo thứ tự để giữ chiều đi
    ph.tuong.forEach(t => { t.huong = Math.atan2(Math.sin(t.huong), -Math.cos(t.huong)); });
    ph.o.forEach(o => { const t = ph.tuong.find(t => t.id === o.tuong)!; o.cach = t.dai - o.cach - o.rong; if (o.loai === 'cuaDi') o.lat = !o.lat; });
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
  const xuatJson = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(ct, null, 1)], { type: 'application/json' }));
    a.download = ct.ten + '.json'; a.click(); setMenu(null);
  };
  const nhapJson = () => {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
    f.onchange = async () => {
      try { const c = JSON.parse(await f.files![0].text()); if (!c.phong?.length) throw 0; sua(x => Object.assign(x, c)); setIdP(c.phong[0].id); setVua(v => v + 1); }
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
  ref.current = { ban: banR.current, cc, chon, bong, p, dim, xem3d };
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
        if (s.chon?.kieu === 'o') { const o = s.p.o.find((x: O) => x.id === s.chon.id); const t = o && s.p.tuong.find((t: any) => t.id === o.tuong); if (o && t) { const id = maMoi(); sua((_, ph) => { ph.o.push({ ...JSON.parse(JSON.stringify(o)), id, ma: undefined, do: [], soDo: {}, cach: Math.max(0, Math.min(o.cach + o.rong + 300, t.dai - o.rong)) }); }); setChon({ kieu: 'o', id }); } }
        else nhanBan();
        return;
      }
      if (s.ban) {
        if (/^[0-9]$/.test(e.key)) { datGt(gtR.current + e.key); e.preventDefault(); return; }
        if ((e.key === '.' || e.key === ',') && banR.current?.donVi === '°') { datGt(gtR.current + '.'); e.preventDefault(); return; }
        if (e.key === 'Backspace') { datGt(gtR.current.slice(0, -1)); e.preventDefault(); return; }
        if (e.key === 'Enter') { e.preventDefault(); xongSo(); return; }
        if (e.key === 'Tab' && banR.current?.ke) { e.preventDefault(); banR.current.ke(); return; }
        if (e.key === 'Escape') { setBan(null); setSangSo(null); if (s.cc === 'do') setCc('chon'); return; }
        return;
      }
      if (e.key === 'Escape') { setBong(null); setChon(null); setMenu(null); return; }
      if (e.key === 'Enter') {
        if (s.cc === 'dat' && s.bong) { datBong(); return; }
        if (s.chon?.kieu === 'tuong') { moSo(s.chon.id); return; }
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
      else if (/^[1-4]$/.test(c)) { setLoaiDat(LOAI_DAT[+c - 1]); if (s.cc !== 'dat') doiCc('dat'); setBong((b: Bong | null) => b && { ...b, loai: LOAI_DAT[+c - 1] }); }
      else if ((c === 'e' || e.key === 'Delete' || e.key === 'Backspace') && s.chon?.kieu === 'o') { sua((_, ph) => { ph.o = ph.o.filter(o => o.id !== s.chon.id); }); setChon(null); }
      else if (c === 'q' && s.chon?.kieu === 'o') { const o = s.p.o.find((o: O) => o.id === s.chon.id); if (o) suaO(o, x => { if (e.shiftKey) x.lat = !x.lat; else x.vao = !x.vao; }); }
      else if (c === 'q' && s.chon?.kieu === 'phong') { if (e.shiftKey) latPhong(); else xoayPhong(90); }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });

  // ---------- Các phần giao diện ----------
  const tk = tongKet(p);
  const goiY = {
    chon: 'Chạm để CHỌN (tường, phòng, cửa) · chạm SỐ để sửa nhanh · kéo nền = dời · lăn = phóng',
    ve: veKieu === 'daGiac' ? (p.khep ? 'Phòng đã khép · + Phòng để vẽ phòng khác' : 'Đa giác: chạm từng đỉnh · chạm lại đỉnh đầu để khép · kéo nền = dời')
      : !p.tuong.length ? 'Kéo để vẽ tường (tự vuông góc) · kéo về vòng xanh để khép phòng · 2 ngón = kéo/thu phóng'
      : p.khep ? 'Phòng đã khép · + Phòng để vẽ phòng khác' : 'Vẽ tiếp từ chấm cam · kéo về vòng xanh để khép',
    dat: 'Chạm lên tường → kéo dọc tường hoặc gõ khoảng cách → ✓ Đặt',
    do: 'Đo lần lượt: gõ số đo từng tường, Enter để sang tường kế',
    tong: 'Tổng kết: diện tích, chu vi, số đo còn thiếu',
  }[cc];

  const congCu: [CongCu, string, any, string][] = [
    ['chon', 'Chọn', IC.chon, 'Space'], ['ve', 'Vẽ', IC.ve, 'W'], ['dat', 'Đặt', IC.dat, '1–4'],
    ['do', 'Đo lần lượt', IC.do, 'N'], ['tong', 'Tổng kết', IC.tong, 'G'],
  ];

  const banPhim = ban && html`<div class="ban-phim">
    <div class="bp-dau">
      <div><b class="cam">${ban.tieuDe}</b><small>${ban.phu}</small></div>
      <div class="bp-so"><span class=${gt ? '' : 'mo'}>${gt ? gt.replace('.', ',') : '0'}</span><small>${ban.donVi || 'mm'}</small></div>
      <button class="nut-x" onClick=${() => { setBan(null); setSangSo(null); if (cc === 'do') setCc('chon'); }}>✕</button>
    </div>
    <div class="bp-so-hang">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => html`<button onClick=${() => datGt(gtR.current + n)}>${n}</button>`)}</div>
    <div class="bp-hang">
      ${ban.donVi === '°' ? html`<button onClick=${() => datGt(gtR.current + '.')}>,</button>` : html`<button onClick=${() => datGt(gtR.current.slice(0, -1))}>⌫</button>`}
      ${ban.boQua ? html`<button onClick=${ban.boQua}>Bỏ qua ›</button>` : ban.ke ? html`<button class="nhat" onClick=${ban.ke}>› Kế</button>` : null}
      <button class="chinh" onClick=${xongSo}>✓ Xong</button>
    </div>
    ${ban.donVi === '°' && html`<div class="bp-hang"><button onClick=${() => datGt(gtR.current.slice(0, -1))}>⌫</button>${ban.khac ? html`<button onClick=${ban.khac.lam}>${ban.khac.ten}</button>` : html`<span />`}<span /></div>`}
    ${ban.buoc && html`<div class="bp-buoc">⚡ ${ban.buoc} · Enter = lưu và sang tường kế</div>`}
    ${ban.donVi === '°' && html`<div class="bp-buoc">Góc đang giữ thì không đổi khi sửa số đo. Góc tự do (≈) thì tự xoay để phòng khép.</div>`}
  </div>`;

  const tuongChon = chon?.kieu === 'tuong' ? p.tuong.find(t => t.id === chon.id) : null;
  const oChon = chon?.kieu === 'o' ? p.o.find(o => o.id === chon.id) : null;

  const dsTuong = html`<div class="nhom"><div class="nhan">Tường (chạm để chọn)</div>
    ${p.tuong.map((t, i) => html`<button class=${'dong-tuong' + (tuongChon?.id === t.id ? ' chon' : '')} onClick=${() => setChon({ kieu: 'tuong', id: t.id })} onDblClick=${() => moSo(t.id)}>
      <span>${tenTuong(p, i)}</span><b class=${t.daDo ? '' : 'uoc'}>${t.daDo ? '' : '≈'}${Math.round(t.dai)}</b></button>`)}
    ${!p.tuong.length && html`<p class="mo nho">Chưa có tường. Chọn Vẽ rồi kéo trên vùng vẽ.</p>`}
  </div>`;
  const coXien = p.tuong.some((_, j) => { const g = gocTrong(p, j); return g !== null && Math.abs(g - 90) > 0.05 && Math.abs(g - 270) > 0.05; });
  const dsGoc = p.tuong.length >= 3 && (coXien || hienGoc) ? html`<div class="nhom"><div class="nhan">Góc (chạm để sửa)</div>
    ${p.tuong.map((t, j) => { const g = gocTrong(p, j); return g === null ? null : html`<button class="dong-tuong" onClick=${() => moGocBan(j)}>
      <span>${tenGoc(j)} ${t.khoaGoc ? html`<small class="khoa-nho">${t.gocDo ? 'đã nhập' : 'giữ'}</small>` : null}</span><b class=${t.khoaGoc ? '' : 'uoc'}>${t.khoaGoc ? '' : '≈'}${(Math.round(g * 10) / 10).toLocaleString('vi-VN')}°</b></button>`; })}
  </div>` : null;

  let bang: any;
  if (ban) bang = banPhim;
  else if (menu === 'phong') bang = html`<div class="bang-trong">
    <div class="bp-dau"><b>${p.ten}</b><button class="nut-x" onClick=${() => setMenu(null)}>✕</button></div>
    <label class="o-nhap">Tên phòng<input value=${p.ten} onChange=${(e: any) => sua((_, ph) => { ph.ten = e.target.value.trim() || ph.ten; })} /></label>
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
    <div class="bp-dau"><b>Tổng kết · ${ct.ten}</b></div>
    ${ct.phong.map(ph => { const t = tongKet(ph); return html`<button class=${'the-tk' + (ph.id === p.id ? ' chon' : '')} onClick=${() => { setIdP(ph.id); setVua(v => v + 1); }}>
      <div class="tk-dau"><b>${ph.ten}</b><span class="so-lon">${m2(t.dienTich)} m²</span></div>
      <div class="tk-dong"><span>Chu vi</span><b>${m2(t.chuVi)} m</b></div>
      <div class="tk-dong"><span>Tường (trừ cửa chưa tính)</span><b>${m2(t.tuongM2)} m²</b></div>
      <div class="tk-dong"><span>Đã đo</span><b>${t.daDo}/${t.soTuong} tường</b></div>
      <div class="thanh"><i style=${{ width: t.phanTram + '%' }} /></div>
      ${!ph.khep && ph.tuong.length > 0 && html`<p class="canh-bao">Phòng chưa khép</p>`}
      ${t.lech > 5 && html`<p class="canh-bao">Số đo lệch ${Math.round(t.lech)} mm</p>`}
      ${t.loi.map(l => html`<p class="canh-bao">${l}</p>`)}
    </button>`; })}
    <div class="tk-dong tong"><span>Tổng diện tích</span><b>${m2(ct.phong.reduce((s, ph) => s + tongKet(ph).dienTich, 0))} m²</b></div>
  </div>`;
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
      <div class="chu-giai"><span class="st-do">■ số đo</span><span class="st-tinh">■ tự tính</span><span class="st-uoc">■ ≈ ước theo hình</span></div>
      ${THU_TU.map(k => { const st = trangThaiO(oChon, k); const v = Math.round(giaTriO(p, oChon, k)); return html`<button class="the-so" onClick=${() => soO(oChon.id, k)}>
        <span><span class="ten-so">${chuO(p, oChon, k)}</span><small>${st === 'do' ? 'đã đo' : st === 'tinh' ? 'tự tính' : 'chưa đo'}</small></span>
        <b class=${'st-' + st + (v < 0 ? ' am' : '')}>${st === 'uoc' ? '≈' : ''}${v}</b></button>`; })}
      ${coCanh && html`<div class=${'luoi-chon c' + (oChon.loai === 'cuaSo' ? 3 : 2)}>
        ${nut(kieu === 'quay', 'Mở quay', () => suaO(oChon, x => { x.kieuMo = 'quay'; }))}
        ${nut(kieu === 'truot', 'Trượt', () => suaO(oChon, x => { x.kieuMo = 'truot'; }))}
        ${oChon.loai === 'cuaSo' && nut(kieu === 'coDinh', 'Cố định', () => suaO(oChon, x => { x.kieuMo = 'coDinh'; }))}
      </div>`}
      ${coCanh && kieu === 'quay' && html`<div class="luoi-chon c2">
        ${nut(!oChon.lat, 'Bản lề góc đầu', () => suaO(oChon, x => { x.lat = false; }))}
        ${nut(!!oChon.lat, 'Bản lề góc cuối', () => suaO(oChon, x => { x.lat = true; }))}
      </div>
      <div class="luoi-chon c2">
        ${nut(!oChon.vao, '↥ Mở vào trong', () => suaO(oChon, x => { x.vao = false; }))}
        ${nut(!!oChon.vao, '↧ Mở ra ngoài', () => suaO(oChon, x => { x.vao = true; }))}
      </div>`}
      ${coCanh && kieu === 'truot' && html`<div class="luoi-chon c2">
        ${nut(!oChon.lat, 'Đẩy về góc đầu', () => suaO(oChon, x => { x.lat = false; }))}
        ${nut(!!oChon.lat, 'Đẩy về góc cuối', () => suaO(oChon, x => { x.lat = true; }))}
      </div>`}
      <div class="nhan">▤ Thông tin ${md.ten.toLowerCase()}</div>
      <label class="dong-nhap"><span>Mã</span><input value=${oChon.ma || ''} placeholder=${maTuDong(p, oChon) + ' (tự đánh)'} onChange=${(e: any) => suaO(oChon, x => { x.ma = e.target.value.trim() || undefined; })} /></label>
      ${coCanh && html`<div class="dong-nhap"><span>Số cánh</span><div class="phan-doan so-canh">
        <button class=${!oChon.soCanh ? 'chon' : ''} onClick=${() => suaO(oChon, x => { delete x.soCanh; })}>Tự (${soCanhO({ ...oChon, soCanh: 0 })})</button>
        ${[1, 2, 3, 4].map(n => html`<button class=${oChon.soCanh === n ? 'chon' : ''} onClick=${() => suaO(oChon, x => { x.soCanh = n; })}>${n}</button>`)}
      </div></div>`}
      ${coCanh && html`<label class="dong-nhap"><span>Chất liệu</span><input value=${oChon.chatLieu || ''} placeholder="chọn bên dưới hoặc gõ" onChange=${(e: any) => suaO(oChon, x => { x.chatLieu = e.target.value.trim() || undefined; })} /></label>
      <div class="chip-nho">${CHAT_LIEU.map(c => html`<button class=${oChon.chatLieu === c ? 'chon' : ''} onClick=${() => suaO(oChon, x => { x.chatLieu = x.chatLieu === c ? undefined : c; })}>${c}</button>`)}</div>`}
      <label class="dong-nhap doc"><span>Ghi chú</span><textarea rows="2" value=${oChon.ghiChu || ''} placeholder="Màu, phụ kiện, khoá…" onChange=${(e: any) => suaO(oChon, x => { x.ghiChu = e.target.value.trim() || undefined; })} /></label>
      <div class="luoi2 nho-tren">
        <button class="o-vuong" onClick=${() => { const id = maMoi(); sua((_, ph) => { ph.o.push({ ...JSON.parse(JSON.stringify(oChon)), id, ma: undefined, do: [], soDo: {}, cach: Math.max(0, Math.min(oChon.cach + oChon.rong + 300, t.dai - oChon.rong)) }); }); setChon({ kieu: 'o', id }); }}>⧉ Nhân bản <kbd>Ctrl+D</kbd></button>
        <button class="o-vuong do-chu" onClick=${() => { sua((_, ph) => { ph.o = ph.o.filter(o => o.id !== oChon.id); }); setChon(null); }}>${IC.xoa} Xoá <kbd>E</kbd></button>
      </div>
      <p class="mo nho">Kéo cửa trên bản vẽ để dời dọc tường · chạm số trên bản vẽ để sửa nhanh · <b>Q</b> đổi chiều mở · <b>⇧Q</b> lật bản lề</p>
    </div>`;
  } else if (tuongChon) {
    const i = p.tuong.indexOf(tuongChon);
    const soO2 = p.o.filter(o => o.tuong === tuongChon.id).length;
    bang = html`<div class="bang-trong">
      <div class="bp-dau"><div><b>Tường ${tenTuong(p, i)}</b> <span class=${'huy-hieu' + (tuongChon.daDo ? ' xanh' : '')}>${tuongChon.daDo ? '✓ đã đo' : '≈ ước'}</span></div><button class="nut-x" onClick=${() => setChon(null)}>✕</button></div>
      <div class="so-to">${Math.round(tuongChon.dai)}<small> mm</small></div>
      <div class="nhan">Thao tác</div>
      <button class="hang" onClick=${() => moSo(tuongChon.id)}>✎ Sửa số <kbd>Enter</kbd></button>
      <button class="hang" onClick=${() => { const n = p.tuong.length; setChon({ kieu: 'tuong', id: p.tuong[(i + 1) % n].id }); }}>→ Tường kế <kbd>Tab</kbd></button>
      ${[i, (i + 1) % p.tuong.length].map(j => { const g = gocTrong(p, j); return g === null ? null : html`<button class="hang" onClick=${() => moGocBan(j)}>∠ Góc ${tenGoc(j)}: <b>${p.tuong[j].khoaGoc ? '' : '≈'}${(Math.round(g * 10) / 10).toLocaleString('vi-VN')}°</b></button>`; })}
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
        <button class="hang" onClick=${() => doiCc('do')}>📏 Đo lần lượt <kbd>N</kbd></button>
        <button class="hang" onClick=${() => doiCc('tong')}>✓ Tổng kết <kbd>G</kbd></button>
        <div class="luoi2 nho-tren"><div class="o-thong"><small>Trần</small><b>${p.caoTran}</b></div><div class="o-thong"><small>Dày tường</small><b>${p.day}</b></div></div>
      </div>
    </div>`;
  }
  if (chon?.kieu === 'phong' && !ban && !menu && cc !== 'tong') bang = html`<div class="bang-trong">
    <div class="bp-dau"><div><b>${p.ten}</b><small>đang chọn cả phòng</small></div><button class="nut-x" onClick=${() => setChon(null)}>✕</button></div>
    <div class="so-to">${m2(tk.dienTich)}<small> m²</small></div>
    <div class="luoi3"><button class="o-vuong chinh" onClick=${nhanBan}>Nhân bản</button><button class="o-vuong" onClick=${() => xoayPhong(90)}>↻ Xoay <kbd>Q</kbd></button><button class="o-vuong" onClick=${latPhong}>⇋ Lật <kbd>⇧Q</kbd></button></div>
    <button class="hang" onClick=${() => setMenu('phong')}>⋯ Bảng phòng (tên, trần, dày tường)</button>
    <button class="hang do-chu" onClick=${xoaPhong}>${IC.xoa} Xoá phòng</button>
  </div>`;

  const thanhDuoi = cc === 've' ? html`<div class="thanh-duoi">
      <button class=${'chip-nut' + (veKieu === 'tuong' ? ' chon' : '')} onClick=${() => setVeKieu('tuong')}>${IC.ve} Tường</button>
      <button class=${'chip-nut' + (veKieu === 'daGiac' ? ' chon' : '')} onClick=${() => { setVeKieu('daGiac'); setNhac({ s: 'Đa giác: chạm từng đỉnh, chạm lại đỉnh đầu để khép. Kéo nền để dời.' }); }}>⬠ Đa giác</button>
      <button class="chip-nut" onClick=${() => mau('cn')}>▭ Chữ nhật</button>
      <button class="chip-nut" onClick=${() => mau('l')}>⌐ Chữ L</button>
      <span class="boc-mau"><button class=${'chip-nut' + (moMau ? ' mo-mau' : '')} onClick=${() => setMoMau(!moMau)}>△ Mẫu ▾</button>
        ${moMau && html`<div class="menu-mau">${(Object.keys(TEN_MAU) as MauHinh[]).map(m => html`<button onClick=${() => mau(m)}>${TEN_MAU[m]}</button>`)}</div>`}</span>
      ${!p.khep && p.tuong.length >= 2 && html`<button class="chip-nut" onClick=${khepVaBao}>◯ Khép phòng</button>`}
      ${!p.khep && p.tuong.length > 0 && html`<button class="chip-nut" onClick=${xoaTuongCuoi}>↶ Bỏ tường cuối</button>`}
      ${p.tuong.length > 0 && html`<button class="chip-nut" onClick=${xoaTrang}>🧹 Xoá trắng</button>`}
    </div>`
    : cc === 'dat' ? html`<div class="thanh-duoi">
      ${LOAI_DAT.map((l, k) => html`<button class=${'chip-nut' + (loaiDat === l ? ' chon' : '')} onClick=${() => { setLoaiDat(l); setBong(b => b && { ...b, loai: l }); }}><kbd>${k + 1}</kbd> ${MAC_DINH_O[l].ten}</button>`)}
    </div>` : null;

  const hopBong = bong && (() => {
    const i = p.tuong.findIndex(t => t.id === bong.tuong);
    return html`<div class="hop-bong">
      <div><b>${MAC_DINH_O[bong.loai].ten}</b> · tường ${tenTuong(p, i)} · cách ${tenGoc(i)} <b class="cam">${bong.cach}</b></div>
      <div class="hang-nut"><button onClick=${() => setBong(null)}>✕ Huỷ</button><button onClick=${goCach}>Gõ khoảng cách…</button><button class="chinh" onClick=${datBong}>✓ Đặt</button></div>
    </div>`;
  })();

  return html`<div class="khung-app">
    <header class="thanh-tren">
      <button class="nut-ic" onClick=${() => setMenu(menu === 'ct' ? null : 'ct')}>${IC.menu}</button>
      <div class="tieu-de" onClick=${suaTenCT}><b>${ct.ten}</b><small>${ct.suaLuc} · trần ${p.caoTran} — chạm để sửa</small></div>
      <div class="nhom-tren">
        <div class="phan-doan"><button class="chon">2D</button><button onClick=${() => setXem3d(true)}>3D</button></div>
        <div class="phan-doan dim">${[0, 1, 2, 3].map(d => html`<button class=${dim === d ? 'chon' : ''} onClick=${() => { setDim(d as 0); setNhac({ s: ['DIM 0 · ẩn kích thước', 'DIM 1 · kích thước lòng trong từng cạnh', 'DIM 2 · thêm chuỗi số quanh cửa', 'DIM 3 · thêm kích thước bên ngoài (phủ bì)'][d] }); }}>${html`<span class="an-dt">DIM </span>`}${d}</button>`)}</div>
        <button class="nut-ic" title="Hoàn tác (Ctrl+Z)" onClick=${() => hoanTac()} disabled=${!lich.current.lui.length}>${IC.hoan}</button>
        <button class="nut-ic an-dt" title="Làm lại (Ctrl+Shift+Z)" onClick=${() => hoanTac(true)} disabled=${!lich.current.toi.length}>${IC.lam}</button>
      </div>
      ${menu === 'ct' && html`<div class="menu-ct" onClick=${(e: Event) => e.stopPropagation()}>
        <button onClick=${ctMoiBam}>＋ Công trình mới</button>
        <button onClick=${xuatAnh}>🖼 Lưu ảnh mặt bằng (PNG)</button>
        <button onClick=${xuatJson}>⤓ Xuất file công trình (.json)</button>
        <button onClick=${nhapJson}>⤒ Mở file công trình…</button>
        <small>Dữ liệu chỉ lưu trên máy này.</small>
      </div>`}
    </header>
    <nav class="chip-phong">
      ${ct.phong.map(ph => html`<button class=${'chip' + (ph.id === p.id ? ' chon' : '')} onClick=${() => { if (ph.id === p.id) setMenu(menu === 'phong' ? null : 'phong'); else { setIdP(ph.id); setChon(null); setBan(null); setBong(null); setVua(v => v + 1); setCc(ph.tuong.length ? 'chon' : 've'); } }}>
        ${ph.ten}${ph.tuong.length && !ph.khep ? ' (hở)' : ''}${ph.id === p.id ? ' ⋯' : ''}</button>`)}
      <button class="chip vien" onClick=${themPhong}>+ Phòng</button>
    </nav>
    <div class="than">
      <aside class="cot-cc">
        ${congCu.map(([k, ten, ic, phim]) => html`<button class=${'cc' + (cc === k ? ' chon' : '')} onClick=${() => doiCc(k)}>${ic}<span>${ten}</span><kbd>${phim}</kbd></button>`)}
      </aside>
      <main class="vung-ve">
        <div class="goi-y">${goiY}</div>
        <${BanVe} p=${p} congCu=${cc} veKieu=${veKieu} hienGoc=${hienGoc} onChamGoc=${moGocBan} onChamSoO=${soO} dim=${dim} chon=${chon} sangSo=${sangSo} datLoai=${loaiDat} bong=${bong} vuaKhung=${vua}
          onBong=${setBong} onChon=${(c: Chon) => { setChon(c); setMenu(null); if (ban && !sangSo) setBan(null); }} onChamSo=${(id: string) => moSo(id)} onVe=${onVe}
          onDoiO=${keoO}
          onNhac=${(s: string) => setNhac({ s })} />
        ${hopBong}
        ${nhac && html`<div class="nhac">${nhac.s}${nhac.nut && html`<button onClick=${() => { nhac.nut!.lam(); setNhac(null); }}>${nhac.nut.ten}</button>`}</div>`}
        <div class="nut-noi"><button title="Vừa khung" onClick=${() => setVua(v => v + 1)}>${IC.khung}</button></div>
        ${thanhDuoi}
      </main>
      <aside class=${'bang-phai' + (ban || chon || menu === 'phong' || cc === 'tong' ? ' mo-dt' : '')}>${bang}</aside>
    </div>
    <footer class="chan">
      <span class="phim-tat"><b>Space</b> chọn · <b>W</b> vẽ · <b>1–4</b> đặt · <b>N</b> đo lần lượt · <b>D</b> DIM · <b>Q</b> xoay · <b>⇧Q</b> lật · <b>Ctrl+D</b> nhân bản · <b>E</b> xoá · <b>Enter</b> sửa số · <b>Tab</b> tường kế · <b>Ctrl+Z</b> hoàn tác</span>
      <span>${p.ten}${p.khep ? ` · ${m2(tk.dienTich)} m²` : ''}</span>
    </footer>
    ${xem3d && html`<${Xem3D} p=${p} ten=${ct.ten} dong=${() => setXem3d(false)} />`}
  </div>`;
}

