# Vẽ mặt bằng

Vẽ mặt bằng phòng ngay trên trình duyệt, cách dùng học theo màn "Đo" của isHUM (chỉ học cách dùng, mã tự viết):

- **Vẽ (W):** kéo một nét là một bức tường, tự nắn vuông góc, hiện số ước "≈". Vẽ tiếp từ chấm cam, kéo về vòng xanh để khép phòng. Có mẫu Chữ nhật, Chữ L.
- **Đa giác, tường xiên:** công cụ Đa giác chạm từng đỉnh, chạm lại đỉnh đầu để khép; mẫu tam giác vuông, tam giác, bình hành, hình thang vuông, ngũ giác, lục giác. Chạm nhãn góc ở mỗi đỉnh để nhập góc. Góc vuông lúc vẽ được giữ, góc xiên để tự do (≈) cho tới khi nhập; nhập góc mâu thuẫn thì app tự thả bớt góc giữ tự động.
- **Nhập số đo:** chạm số trên tường → bàn phím số, "› Kế" sang tường sau. Số đã đo in đậm, cạnh chưa đo tự tính để phòng luôn khép.
- **Đo lần lượt (N):** hỏi lần lượt từng tường chưa đo, gõ số rồi Enter.
- **Đặt (1–4):** cửa đi, cửa sổ, ô thoáng, ô trống. Chạm tường ra bóng mờ, kéo dọc tường hoặc gõ khoảng cách, rồi ✓ Đặt.
- **Sửa cửa:** chọn cửa ra bảng như isHUM: cách góc đầu, rộng, cách góc cuối, cao, cao bậu, tới trần. Màu đỏ = số đo, xanh = tự tính (đo 2 trong 3 số thì số còn lại tự ra), xám ≈ = ước theo hình; số đo được giữ khi tường đổi dài. Mở quay/trượt (cửa sổ thêm cố định), bản lề góc đầu/cuối, mở vào/ra, số cánh, mã cửa (D1, S1… tự đánh), chất liệu, ghi chú, nhân bản. Chạm số trên bản vẽ để sửa nhanh.
- **DIM 0–3:** ẩn số / lòng trong / thêm chuỗi số quanh cửa / thêm kích thước phủ bì.
- **Chọn (Space):** tường, cửa, cả phòng; xoay, lật, nhân bản, xoá. Hoàn tác Ctrl+Z.
- **3D**, **Tổng kết (G)**, lưu ảnh PNG, xuất/mở file công trình .json.

Dữ liệu chỉ lưu trên máy (localStorage).

**Dùng ngay:** https://triennv96.github.io/do-mat-bang/ — mỗi lần đẩy lên `main`, GitHub Actions tự kiểm thử, đóng gói và cập nhật trang.

```bash
npm install
```

```bash
npm run dev
```

Mở http://localhost:5190. Kiểm thử lõi hình học:

```bash
npm test
```

Mã chính: `src/ve/mohinh.ts` (hình học, giải khép phòng), `src/ve/banve.ts` (vùng vẽ SVG), `src/ve/app.ts` (giao diện), `src/ve/ba-chieu.ts` (3D).
