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

test('cửa: đo cách góc đầu và rộng thì cách góc cuối tự tính, đổi tường vẫn giữ số đo', async () => {
  const { datSoO, giaTriO, trangThaiO } = await import('../src/ve/mohinh.ts');
  const p = phongChuNhat([0, 0], 4600, 3000, 'P');
  const o = { id: 'c', tuong: p.tuong[0].id, loai: 'cuaDi' as const, rong: 900, cao: 2100, cach: 1000, cachSan: 0 };
  p.o.push(o);
  datSoO(p, o, 'cachDau', 800);
  assert.equal(o.cach, 800); assert.equal(giaTriO(p, o, 'cachCuoi'), 2900);
  assert.equal(trangThaiO(o, 'cachCuoi'), 'uoc');
  datSoO(p, o, 'rong', 900);
  assert.equal(trangThaiO(o, 'cachCuoi'), 'tinh');
  // Đo cách góc cuối: bỏ số cũ nhất (cách đầu), giữ rộng
  datSoO(p, o, 'cachCuoi', 3000);
  assert.equal(trangThaiO(o, 'cachDau'), 'tinh');
  assert.equal(o.cach, 700); assert.equal(o.rong, 900);
  // Tường đo lại dài hơn: cách cuối và rộng đã đo giữ, cửa dời
  datDai(p, p.tuong[0].id, 5000);
  assert.equal(giaTriO(p, o, 'cachCuoi'), 3000); assert.equal(o.cach, 1100);
  // Chiều dọc: tới trần đo được, cao giữ
  datSoO(p, o, 'denTran', 500);
  assert.equal(o.cao, 2100); assert.equal(o.cachSan, 100);
});

test('đồ vật: giường gần tường tự áp sát, khoảng cách tới tường đúng', async () => {
  const { MON } = await import('../src/ve/danhmuc.ts');
  const { apSat, khoangCach, taoVat } = await import('../src/ve/vat.ts');
  const { hinhPhong } = await import('../src/ve/banve.ts');
  const p = phongChuNhat([0, 0], 4000, 3000, 'P');
  const H = hinhPhong(p);
  // Giường 1600×2000, lưng quay lên tường trên (y = 0), tâm cách tường 1080 → mép cách 80 → áp sát
  const v = apSat(H.tuong, taoVat(MON.giuong, p, { x: 1500, y: 1080, goc: 0 }));
  assert.equal(v.y, 1000);
  const kc = khoangCach(H.tuong, v).map(k => Math.round(k.kc)).sort((a, b) => a - b);
  assert.deepEqual(kc, [0, 700, 1000, 1700]);
});

test('đồ gắn tường: đo cách góc cuối thì giữ số đó khi tường đổi dài', async () => {
  const { datSoVat, giaTriVat, trangThaiVat } = await import('../src/ve/mohinh.ts');
  const p = phongChuNhat([0, 0], 4000, 3000, 'P');
  const v = { id: 'v', mon: 'oDien', tuong: p.tuong[0].id, cach: 1000, rong: 86, sau: 10, cao: 86, cachSan: 300 };
  p.vat = [v];
  datSoVat(p, v, 'cachCuoi', 500, true);
  assert.equal(v.cach, 3500);
  assert.equal(trangThaiVat(v, 'cachDau'), 'tinh');
  datDai(p, p.tuong[0].id, 4600);
  assert.equal(giaTriVat(p, v, 'cachCuoi', false), 500);
  assert.equal(v.cach, 4100);
});

test('rải đèn: 6 đèn trong phòng 4000×3000, hoàn thiện tính ốp trừ cửa', async () => {
  const { diemRai } = await import('../src/ve/vat.ts');
  const { tinhHoanThien } = await import('../src/ve/mohinh.ts');
  const p = phongChuNhat([0, 0], 4000, 3000, 'P');
  const ds = diemRai(p, 'soLuong', 6);
  assert.ok(ds.length >= 6 && ds.length <= 9, String(ds.length));
  p.tuong[0].opTrong = { cao: 2700, vl: 'Nano' };
  p.o.push({ id: 'c', tuong: p.tuong[0].id, loai: 'cuaDi', rong: 900, cao: 2100, cach: 500, cachSan: 0 });
  p.len = true;
  const h = tinhHoanThien(p);
  assert.equal(Math.round(h.op * 100) / 100, 4 * 2.7 - 0.9 * 2.1);
  assert.equal(h.len, 14 - 0.9);
});

test('còn thiếu: tường chưa đo và cửa chưa có số được liệt kê, đo xong thì hết', async () => {
  const { conThieu, datSoO } = await import('../src/ve/mohinh.ts');
  const p = phongChuNhat([0, 0], 4000, 3000, 'P');
  p.tuong.forEach(t => { t.daDo = true; });
  p.o.push({ id: 'c1', tuong: p.tuong[0].id, loai: 'cuaDi', rong: 900, cao: 2100, cachSan: 0, cach: 500 } as any);
  let ds = conThieu(p);
  assert.equal(ds.length, 1);
  assert.deepEqual(ds[0].khoa, ['cachDau', 'rong', 'cachCuoi', 'cao']);
  datSoO(p, p.o[0], 'cachDau', 600); datSoO(p, p.o[0], 'rong', 800); datSoO(p, p.o[0], 'cao', 2200);
  ds = conThieu(p);
  assert.equal(ds.length, 0);
});

test('đo chéo: chữ nhật 4000×3000, đường chéo 5000 thì góc B vuông', () => {
  const p = phongChuNhat([0, 0], 4000, 3000, 'P');
  p.tuong.forEach(t => { t.daDo = true; });
  const a = 4000, b = 3000, d = 4800;
  const g = Math.acos((a * a + b * b - d * d) / (2 * a * b)) * 180 / Math.PI;
  datGoc(p, 1, g);
  const q = dinh(p);
  gan(Math.hypot(q[2][0] - q[0][0], q[2][1] - q[0][1]), 4800, 1);
});

test('điểm đo trên tường: tách A–B thành A–A1–B, gãy góc ở A1 rồi bỏ điểm thì liền lại', async () => {
  const { themDiem, xoaDiem } = await import('../src/ve/mohinh.ts');
  const p = phongChuNhat([0, 0], 4000, 3000, 'P');
  p.o.push({ id: 'c', tuong: p.tuong[0].id, loai: 'cuaSo', rong: 800, cao: 1200, cachSan: 900, cach: 2500 } as any);
  const id = themDiem(p, p.tuong[0].id, 1500)!;
  assert.equal(p.tuong.length, 5);
  assert.equal(tenGoc(1, p), 'A1'); assert.equal(tenGoc(2, p), 'B'); assert.equal(tenTuong(p, 0), 'A–A1');
  assert.equal(p.o[0].tuong, id); assert.equal(p.o[0].cach, 1000);
  gan(gocTrong(p, 1)!, 180);
  xoaDiem(p, 1);
  assert.equal(p.tuong.length, 4); gan(p.tuong[0].dai, 4000); assert.equal(p.o[0].cach, 2500);
});

test('cửa tự chia cánh theo bề rộng: 1 → mẹ con → đôi → thêm cánh nhỏ', async () => {
  const { rongCanhO } = await import('../src/ve/mohinh.ts');
  const c = (rong: number) => rongCanhO({ id: 'x', loai: 'cuaDi', tuong: 't', cach: 0, rong, cao: 2100, cachSan: 0 } as any).map(Math.round);
  assert.deepEqual(c(800), [800]);
  assert.deepEqual(c(900), [900]);
  assert.deepEqual(c(1000), [600, 400]);
  assert.deepEqual(c(1600), [800, 800]);
  assert.deepEqual(c(2000), [750, 750, 500]);
  assert.deepEqual(c(2400), [800, 800, 800]);
  for (const w of [950, 1300, 1900, 2800, 3500]) { const ds = c(w); assert.ok(Math.max(...ds) <= 900); assert.ok(Math.abs(ds.reduce((a, b) => a + b) - w) <= ds.length); }
});

test('thước laser: đọc số dạng chữ và tự dò cách mã hoá số nhị phân', async () => {
  const { docChu, doCachDoc, docTheo } = await import('../src/ve/laser.ts');
  assert.equal(docChu('1.234m\r\n'), 1234);
  assert.equal(docChu('D=2345 mm'), 2345);
  assert.equal(docChu('3,5'), 3500);
  // gói giả: AA 01 | float32 LE mét ở byte 2
  const b = new Uint8Array(8); b[0] = 0xaa; b[1] = 0x01; new DataView(b.buffer).setFloat32(2, 2.345, true);
  const cach = doCachDoc(b, 2345);
  assert.ok(cach.some(c => c.kieu === 'f32' && c.vi === 2 && !c.be && c.heSo === 1000));
  const b2 = new Uint8Array(8); b2[0] = 0xaa; b2[1] = 0x01; new DataView(b2.buffer).setFloat32(2, 4.1, true);
  assert.equal(docTheo(b2, cach.find(c => c.kieu === 'f32')!), 4100);
  // uint16 BE đơn vị 0.1 mm
  const b3 = new Uint8Array([0x55, 0x00, 0x30, 0x39]); // 12345 → 1234.5 mm
  assert.ok(doCachDoc(b3, 1235).some(c => c.kieu === 'u16' && c.be && c.heSo === 0.1));
});

test('phòng đã lật gương (góc giữ còn ngược dấu) sửa số tường không bị lật lại', async () => {
  const { datDai, khoaGocChan, dinh: dd } = await import('../src/ve/mohinh.ts');
  const P = Math.PI;
  const ds: [number, number][] = [[0, 3000], [P / 2, 1500], [0, 2000], [P / 2, 2500], [P, 5000], [-P / 2, 4000]];
  const p: any = { id: 'p', ten: 'P', goc: [0, 0], khep: true, caoTran: 2700, day: 100, o: [], tuong: ds.map(([h, d], i) => ({ id: 't' + i, huong: h, dai: d, daDo: false })) };
  khoaGocChan(p);
  // Lật trái ↔ phải kiểu bản cũ: đổi hướng nhưng KHÔNG đổi góc giữ
  p.tuong.forEach((t: any) => { t.huong = Math.atan2(Math.sin(t.huong), -Math.cos(t.huong)); });
  datDai(p, 't2', 1880);
  gan(p.tuong[1].dai, 1500, 1); gan(p.tuong[3].dai, 2500, 1); gan(p.tuong[5].dai, 4000, 1);
  gan(p.tuong[0].dai + 1880, p.tuong[4].dai, 1);
  const y = dd(p).map((d: number[]) => d[1]);
  assert.ok(Math.min(...y) > -1, 'phòng vẫn nằm dưới đỉnh A như trước');
});

test('xoá một tường của phòng khép: mở ra đúng chỗ đó, vẽ tiếp được từ đầu hở', async () => {
  const { xoaTuong, dinh: dd } = await import('../src/ve/mohinh.ts');
  const p = phongChuNhat([0, 0], 4000, 3000, 'P');
  const truoc = dd(p);
  const id = p.tuong[2].id;   // tường C–D
  p.o.push({ id: 'c', tuong: id, loai: 'cuaDi', cach: 500, rong: 900, cao: 2100, cachSan: 0 } as any);
  assert.ok(xoaTuong(p, id));
  assert.equal(p.khep, false);
  assert.equal(p.tuong.length, 3);
  assert.equal(p.o.length, 0);
  const sau = dd(p);
  // chuỗi mới: D → A → B → C (đỉnh không đổi chỗ, chỉ đổi điểm bắt đầu)
  assert.deepEqual(sau.map(x => x.map(v => Math.round(v) + 0)), [truoc[3], truoc[0], truoc[1], truoc[2]].map(x => x.map(v => Math.round(v) + 0)));
  assert.equal(p.tuong[0].khoaGoc, undefined);
  // chuỗi hở: không xoá tường giữa, xoá được tường cuối
  assert.equal(xoaTuong(p, p.tuong[1].id), false);
  assert.ok(xoaTuong(p, p.tuong[2].id));
  assert.equal(p.tuong.length, 2);
});

test('hai phòng sát vách: cửa phòng này đục lỗ sang tường phòng kia, chân tường + tường trừ cả hai bên', async () => {
  const { oChung, tongKet, phongChuNhat: pcn } = await import('../src/ve/mohinh.ts');
  const A = pcn([0, 0], 4000, 3000, 'A');
  // B nằm bên phải A, mặt trong B cách mặt trong A đúng 1 bề dày tường (vách chung thuộc A)
  const B = pcn([4000 + A.day, 0], 3000, 3000, 'B');
  const iPhai = A.tuong.findIndex((t: any) => Math.abs(Math.cos(t.huong)) < 0.1 && Math.sin(t.huong) > 0);   // tường dọc bên phải của A (đi xuống)
  A.o.push({ id: 'd', tuong: A.tuong[iPhai].id, loai: 'cuaDi', rong: 900, cao: 2100, cach: 1000, cachSan: 0 } as any);
  const ao = oChung(B, [A, B]);
  assert.equal(ao.length, 1);
  assert.equal(ao[0].rong, 900);
  assert.equal(ao[0].chung, 'A');
  const tB = tongKet(B, [A, B]);
  gan(tB.chanTuong, (2 * 3000 + 2 * 3000 - 900) / 1000, 0.001);
  // Dời B ra xa thì không còn chung
  B.goc = [4000 + A.day + 500, 0];
  assert.equal(oChung(B, [A, B]).length, 0);
  assert.equal(oChung(A, [A, B]).length, 0);   // cửa của chính A không nhân đôi
});

test('vẽ phác: nét tay run run hình chữ L khép lại thành 6 tường vuông góc', async () => {
  const { nanNet, khepPhong, dinh: dd, maMoi } = await import('../src/ve/mohinh.ts');
  // chữ L: (0,0)→(5000,0)→(5000,2000)→(2000,2000)→(2000,4000)→(0,4000)→về gần (0,0); thêm rung ±60 mm
  const goc = [[0, 0], [5000, 0], [5000, 2000], [2000, 2000], [2000, 4000], [0, 4000], [80, 150]];
  const net: [number, number][] = [];
  let s = 1;
  const rung = () => { s = (s * 9301 + 49297) % 233280; return (s / 233280 - 0.5) * 120; };
  for (let i = 0; i < goc.length - 1; i++) for (let k = 0; k < 30; k++) {
    const t = k / 30;
    net.push([goc[i][0] + (goc[i + 1][0] - goc[i][0]) * t + rung(), goc[i][1] + (goc[i + 1][1] - goc[i][1]) * t + rung()]);
  }
  const r = nanNet(net, 400)!;
  assert.ok(r && r.khep);
  const p: any = { id: 'p', ten: 'P', goc: r.goc, khep: false, caoTran: 2700, day: 100, o: [], tuong: r.tuong.map(t => ({ id: maMoi(), ...t, daDo: false })) };
  khepPhong(p, true);
  assert.equal(p.tuong.length, 6);
  for (const t of p.tuong) assert.ok(Math.abs(Math.sin(2 * t.huong)) < 1e-6, 'mọi tường ngang/dọc');
  const xs = dd(p).map((q: number[]) => q[0]);
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 5000) < 250);
});
