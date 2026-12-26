import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { MatHang, Phong, O } from '../src/core/kieu.ts';
import { chuVi, dienTich, dinh, dsTuong, loiO } from '../src/core/hinh.ts';
import { docSo, docSoTien, haversineKm } from '../src/core/so.ts';
import { dongThem, gopVatTu, khoiLuong, quyCach, suaSoLuong } from '../src/core/vattu.ts';
import { khoiLuongThiCong, kmTuNhaMay, tinhBaoGia, xacDinhVung } from '../src/core/thicong.ts';

const G = JSON.parse(readFileSync(new URL('../src/core/gia-thi-cong.json', import.meta.url), 'utf8'));
const FT = JSON.parse(readFileSync(new URL('./mau/findtiles.json', import.meta.url), 'utf8'));
const hang: MatHang[] = FT.sections.flatMap((s: any) => s.items.map((i: any) => ({ ...i, muc: s.id })));
const tim = (ma: string) => hang.find(h => h.code === ma);

const SPC = '31.AM.40.0007.32';         // 182x1220, 11 tấm, 2,44244 m²/hộp
const OP = '32F.AD.080.0003.R.02';      // 1220x2800, 3 viên/hộp
const PHAO = '32P.BN.06.0004.01';       // phào 2400, 10 thanh/hộp

const phong = (o: O[] = []): Phong => ({ id: 'p', ten: 'Phòng 1', hinh: { kieu: 'chuNhat', dai: 4000, rong: 3000 }, caoTran: 2700, o });
const cua = (tuong: number, rong = 900, cao = 2100, cachGoc = 500): O => ({ id: 'o' + tuong, tuong, loai: 'cuaDi', rong, cao, cachGoc, cachSan: 0 });

test('phòng 4000×3000 trần 2700 ra đúng các số isHUM hiện', () => {
  const p = phong();
  assert.equal(dienTich(dinh(p.hinh)) / 1e6, 12);
  assert.equal(chuVi(p.hinh), 14000);
  const kl = khoiLuong({ ...p, opTuong: { ma: OP, cao: 2700, tuong: [1] } });
  assert.equal(kl.tuongM2, 37.8);
  assert.equal(kl.opTuongM2, 8.1);       // một tường 3 m hết trần
});

test('chữ L: diện tích = ngoài trừ góc cắt, chu vi giữ nguyên như chữ nhật bao', () => {
  const h = { kieu: 'chuL' as const, dai: 5000, rong: 4000, catDai: 2000, catRong: 1500 };
  assert.equal(dienTich(dinh(h)), 5000 * 4000 - 2000 * 1500);
  assert.equal(chuVi(h), 18000);
  assert.deepEqual(dsTuong(h).map(t => t.dai), [3000, 1500, 2000, 2500, 5000, 4000]);
});

test('đọc số kiểu Việt và kiểu Anh', () => {
  assert.equal(docSo('10,25 m2'), 10.25);
  assert.equal(docSo('2.44244'), 2.44244);
  assert.equal(docSo('1,094.5'), 1094.5);
  assert.equal(docSo('3 viên/hộp'), 3);
});

test('sàn: hao hụt 5% rồi làm tròn lên theo hộp, giống Find Tiles', () => {
  const vt = gopVatTu([{ ...phong(), san: { ma: SPC, haoHut: 5 } }], tim);
  const d = vt[0];
  assert.equal(d.soLuong, Math.ceil(12 * 1.05 / 2.44244));   // 12,6 m² → 6 hộp
  assert.equal(d.soLuong, 6);
  assert.equal(d.soTam, 66);
});

test('phào: trừ cửa đi, không trừ cửa sổ', () => {
  const so: O = { id: 's', tuong: 0, loai: 'cuaSo', rong: 1200, cao: 1200, cachGoc: 1000, cachSan: 900 };
  const p = { ...phong([cua(2), so]), phao: { ma: PHAO, haoHut: 5 } };
  assert.equal(khoiLuong(p).phaoM, 13.1);
  const d = gopVatTu([p], tim)[0];
  assert.equal(d.soLuong, Math.ceil(13.1 * 1.05 / 2.4));     // 13,755 m → 6 thanh
});

test('ốp tường: xếp tấm 1220 theo từng tường, trừ phần cửa khỏi m²', () => {
  const p = { ...phong([cua(0)]), opTuong: { ma: OP, cao: 2700, tuong: [0, 1, 2, 3] } };
  const kl = khoiLuong(p, quyCach(tim(OP)!));
  assert.deepEqual(kl.opTuong.map(t => t.tam), [4, 3, 4, 3]);  // 4000/1220 → 4, 3000/1220 → 3
  assert.equal(Math.round(kl.opTuongM2 * 100) / 100, 37.8 - 0.9 * 2.1);
  const d = gopVatTu([p], tim)[0];
  assert.equal(d.soTam, 14);
  assert.equal(d.soLuong, 5);                                   // 14 tấm / 3 tấm mỗi hộp
  assert.equal(Math.round(d.m2Cap! * 1000) / 1000, Math.round(14 * 1.22 * 2.8 * 1000) / 1000);
});

test('gộp cùng mã qua nhiều phòng trước khi làm tròn hộp', () => {
  const a = { ...phong(), id: 'a', ten: 'A', san: { ma: SPC, haoHut: 5 } };
  const b = { ...phong(), id: 'b', ten: 'B', hinh: { kieu: 'chuNhat' as const, dai: 2000, rong: 1500 }, san: { ma: SPC, haoHut: 5 } };
  const vt = gopVatTu([a, b], tim);
  assert.equal(vt.length, 1);
  assert.equal(vt[0].soLuong, Math.ceil(15 * 1.05 / 2.44244));
  assert.deepEqual(vt[0].phong, ['A', 'B']);
});

test('ô vượt tường bị báo lỗi', () => {
  assert.match(loiO(cua(1, 900, 2100, 2500), phong())!, /vượt quá tường/);
  assert.equal(loiO(cua(0), phong()), null);
});

test('vùng và mức giá khớp bảng giá thi công', () => {
  const cfg = G.cauHinh;
  assert.equal(xacDinhVung(49.9, cfg), 1);
  assert.equal(xacDinhVung(50, cfg), 2);
  assert.equal(xacDinhVung(200, cfg), 2);
  assert.equal(xacDinhVung(200.1, cfg), 3);
  // Phường Ba Đình: sheet ghi 55,2 km chim bay
  assert.equal(kmTuNhaMay(21.034736, 105.8378366, cfg), 55.2);
  const d = tinhBaoGia(G.bangGia, 'NEW', 'Sàn SPC, Hybrid', 1, { 'Lát sàn thông thường': 150, 'Lát sàn xương cá': 151 });
  assert.deepEqual(d.map(x => [x.hm, x.muc, x.dg]), [['Lát sàn thông thường', 1, 40000], ['Lát sàn xương cá', 2, 60000]]);
});

test('thi công tấm tường tính theo m² vật tư cấp, sàn theo m² hoàn thiện', () => {
  const p = { ...phong([cua(2)]), san: { ma: SPC, haoHut: 5 }, phao: { ma: PHAO, haoHut: 5 }, opTuong: { ma: OP, cao: 2700, tuong: [1] } };
  const vt = gopVatTu([p], tim);
  const { kq, canhBao } = khoiLuongThiCong([p], vt, tim, x => khoiLuong(x));
  assert.deepEqual(canhBao, []);
  assert.deepEqual(kq['Sàn SPC, Hybrid'], { 'Lát sàn thông thường': 12, 'Phào, nẹp — thi công': 13.1, 'Phào, nẹp — vật tư phụ (silicon, đinh)': 13.1 });
  assert.equal(kq['Tấm tường']['Ốp tường'], Math.round(3 * 1.22 * 2.8 * 100) / 100);   // 3 tấm
});

test('đọc số tiền thành chữ', () => {
  assert.equal(docSoTien(5565000), 'Năm triệu năm trăm sáu mươi lăm nghìn đồng');
  assert.equal(docSoTien(1005000), 'Một triệu không trăm lẻ năm nghìn đồng');
  assert.ok(Math.abs(haversineKm(21, 105, 21, 105)) < 1e-9);
});

test('sửa số hộp xuất tay: tính lại tấm, m² cấp và phần thiếu', () => {
  const [san] = gopVatTu([{ ...phong(), san: { ma: SPC, haoHut: 5 } }], tim);
  const s = suaSoLuong(san, 8);
  assert.equal(s.soLuongTinh, 6);
  assert.equal(s.soLuong, 8);
  assert.equal(s.soTam, 88);
  assert.ok(Math.abs(s.m2Cap! - 8 * 2.44244) < 1e-9);
  const [op] = gopVatTu([{ ...phong(), opTuong: { ma: OP, cao: 2700, tuong: [0, 1, 2, 3] } }], tim);
  const o = suaSoLuong(op, 6);
  assert.equal(o.soTam, 18);
  assert.ok(Math.abs(o.m2Cap! - 18 * 1.22 * 2.8) < 1e-9);
  assert.equal(suaSoLuong(san, 6), san);      // trùng số tính ra thì giữ nguyên
});

test('vật tư thêm: sàn từ danh mục tính theo m², phụ kiện và dòng tự nhập theo đơn vị', () => {
  const s = dongThem({ id: 'a', ma: SPC, ten: SPC, dvt: 'hộp', soLuong: 2 }, tim(SPC));
  assert.ok(Math.abs(s.m2Cap! - 2 * 2.44244) < 1e-9);
  const p = dongThem({ id: 'b', ma: PHAO, ten: PHAO, dvt: 'thanh', soLuong: 3 }, tim(PHAO));
  assert.equal(p.m2Cap, undefined);
  const t = dongThem({ id: 'c', ten: 'Keo dán', dvt: 'tuýp', soLuong: 4 });
  assert.equal(t.ma, 'Keo dán');
  assert.equal(t.loi, undefined);
  assert.ok(dongThem({ id: 'd', ma: 'KHONG-CO', ten: 'x', dvt: 'hộp', soLuong: 1 }).loi);
});
