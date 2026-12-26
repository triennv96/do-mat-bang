import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datDai, datGoc, gocTrong, phongMau, dienTich, dinh, khepPhong, maMoi, phongChuL, phongChuNhat, saiKhep, tenGoc, tenTuong, type Phong } from '../src/ve/mohinh.ts';

const gan = (a: number, b: number, e = 0.5) => assert.ok(Math.abs(a - b) <= e, `${a} ≉ ${b}`);

test('tên góc A…Z rồi AA', () => {
  assert.equal(tenGoc(0), 'A'); assert.equal(tenGoc(25), 'Z'); assert.equal(tenGoc(26), 'AA');
});

test('chữ nhật 4000×3000: diện tích 12 m², tên tường khép về A', () => {
  const p = phongChuNhat([0, 0], 4000, 3000, 'P');
  gan(Math.abs(dienTich(dinh(p))) / 1e6, 12, 1e-6);
  assert.equal(tenTuong(p, 3), 'D–A');
});

test('nhập 2 cạnh chữ nhật thì 2 cạnh đối tự theo, vẫn khép', () => {
  const p = phongChuNhat([0, 0], 2094, 1337, 'P');
  datDai(p, p.tuong[0].id, 4000);
  datDai(p, p.tuong[1].id, 3000);
  assert.deepEqual(p.tuong.map(t => Math.round(t.dai)), [4000, 3000, 4000, 3000]);
  assert.deepEqual(p.tuong.map(t => t.daDo), [true, true, false, false]);
  gan(Math.hypot(...saiKhep(p)), 0);
});

test('chữ L: đo một cạnh ngắn thì chỉ cạnh song song chưa đo đổi theo', () => {
  const p = phongChuL([0, 0], 5000, 4000, 2000, 1500, 'L');
  gan(Math.abs(dienTich(dinh(p))), 5000 * 4000 - 2000 * 1500);
  datDai(p, p.tuong[1].id, 1800);           // B–C (dọc) 1500 → 1800
  gan(Math.hypot(...saiKhep(p)), 0);
  const doc = p.tuong.filter(t => Math.abs(Math.cos(t.huong)) < 0.5).map(t => Math.round(t.dai));
  assert.equal(doc[0], 1800);
  gan(doc[1] - doc[2], -1800, 1);           // C–D xuống + D–E xuống = F–A lên
});

test('đo hết mà số không khép thì báo lệch, không sửa số đã đo', () => {
  const p = phongChuNhat([0, 0], 4000, 3000, 'P');
  for (const [i, v] of [4000, 3000, 4010, 3000].entries()) datDai(p, p.tuong[i].id, v);
  assert.deepEqual(p.tuong.map(t => t.dai), [4000, 3000, 4010, 3000]);
  gan(Math.hypot(...saiKhep(p)), 10);
});

test('vẽ tay lệch góc vài độ, khép xong thành chữ nhật vuông', () => {
  const r = (deg: number) => deg * Math.PI / 180;
  const p: Phong = { id: 'x', ten: 'v', goc: [0, 0], khep: false, caoTran: 2700, day: 100, o: [],
    tuong: [{ id: maMoi(), huong: r(1.4), dai: 2083, daDo: false }, { id: maMoi(), huong: r(88), dai: 1343, daDo: false }, { id: maMoi(), huong: r(181), dai: 2106, daDo: false }] };
  khepPhong(p);
  assert.equal(p.khep, true);
  assert.equal(p.tuong.length, 4);
  for (const t of p.tuong) { const q = t.huong / (Math.PI / 2); gan(Math.abs(q - Math.round(q)), 0, 1e-9); }
  gan(Math.hypot(...saiKhep(p)), 0, 1);
  gan(p.tuong[0].dai, p.tuong[2].dai, 1);
  gan(p.tuong[1].dai, p.tuong[3].dai, 1);
});

test('tam giác vuông: đo 2 cạnh góc vuông thì cạnh huyền tự ra', () => {
  const p = phongMau('tamGiacVuong', 'T');
  datDai(p, p.tuong[0].id, 3000);
  datDai(p, p.tuong[1].id, 4000);
  gan(p.tuong[2].dai, 5000, 1);
  gan(gocTrong(p, 1)!, 90, 1e-6);
  gan(Math.hypot(...saiKhep(p)), 0, 0.5);
});

test('tường xiên: nhập góc 120° ở đỉnh B của hình bình hành, các cạnh đo vẫn giữ', () => {
  const p = phongMau('binhHanh', 'B');
  datDai(p, p.tuong[0].id, 4000);
  datDai(p, p.tuong[1].id, 3000);
  datGoc(p, 1, 120);
  gan(gocTrong(p, 1)!, 120, 0.01);
  assert.equal(p.tuong[0].dai, 4000); assert.equal(p.tuong[1].dai, 3000);
  gan(Math.hypot(...saiKhep(p)), 0, 0.5);
  const tong = p.tuong.reduce((s, _, i) => s + gocTrong(p, i)!, 0);
  gan(tong, 360, 0.01);
});

test('chữ nhật: đổi một góc thành 100° thì phòng thành tứ giác xiên mà vẫn khép', () => {
  const p = phongChuNhat([0, 0], 4000, 3000, 'P');
  datDai(p, p.tuong[0].id, 4000);
  datDai(p, p.tuong[1].id, 3000);
  datGoc(p, 1, 100);
  gan(gocTrong(p, 1)!, 100, 0.01);
  gan(Math.hypot(...saiKhep(p)), 0, 0.5);
  assert.equal(p.tuong[0].dai, 4000); assert.equal(p.tuong[1].dai, 3000);
});
