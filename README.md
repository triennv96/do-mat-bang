# Đo & Báo giá

Đo phòng → tính vật tư (sàn, phào, tấm ốp) → cộng giá thi công theo vùng → in báo giá.
Bản đầu, chạy trên trình duyệt, lưu công trình ngay trên máy.

**Dùng ngay:** https://triennv96.github.io/do-bao-gia/ (trên điện thoại: Chia sẻ → Thêm vào màn hình chính). Mỗi lần đẩy lên nhánh `main`, GitHub Actions tự chạy kiểm thử, đóng gói và cập nhật trang.

```bash
npm install
```

```bash
npm run dev
```

Mở http://localhost:5190. Kiểm thử lõi tính:

```bash
npm test
```

## Lấy dữ liệu từ đâu

| Dữ liệu | Nguồn | Cập nhật |
|---|---|---|
| Mã hàng, ảnh, quy cách, tồn kho | API Find Tiles (Apps Script), tải mỗi lần mở app, mất mạng dùng bản lưu | Tự động |
| Bảng giá thi công, ngưỡng vùng, tọa độ nhà máy | `src/core/gia-thi-cong.json`, chép từ Sheet Báo giá thi công ngày 26/12/2026 | **Bằng tay**: sửa Sheet xong phải chép lại file này |
| Tỉnh/xã và tọa độ | `public/xa.json`, từ sheet DonViHanhChinh (1.806/3.321 xã có tọa độ) | Bằng tay |
| Đơn giá bán vật tư | Nhập ở tab Vật tư, nhớ theo mã trên từng máy | Người dùng |

## Cách tính (đã có kiểm thử trong `test/`)

- Sàn: m² phòng × (1 + hao hụt) → làm tròn lên theo hộp. Hao hụt mặc định 5%, xương cá 10% (như Find Tiles). Cùng mã ở nhiều phòng thì cộng trước rồi mới làm tròn.
- Phào: chu vi trừ cửa đi và ô trống sát sàn (không trừ cửa sổ), cộng hao hụt, chia chiều dài thanh.
- Ốp tường: xếp tấm dựng đứng theo **từng tường** (dài tường / khổ tấm, làm tròn lên), chưa tính tận dụng đầu thừa; m² ốp hiển thị đã trừ cửa.
- Ốp trần: m² sàn + hao hụt 10%, chưa xếp tấm.
- Vùng: km chim bay từ nhà máy, < 50 vùng 1, 50–200 vùng 2, > 200 vùng 3 (giống Báo giá thi công).
- Mức 1/2: xét riêng từng hạng mục theo tổng khối lượng cả công trình.
- Thi công tấm tường tính trên **m² vật tư cấp** (số tấm × m²/tấm) theo ghi chú bảng giá; sàn theo m² hoàn thiện; phào theo m dài không hao hụt.
- Tiền vật tư: sàn theo m² của số hộp xuất, tấm theo m² của số tấm, phào theo thanh. Thiếu đơn giá thì không cộng và chặn in.

## Tính năng thêm

- **Xem 3D** (tab Phòng, nút Xem 3D): dựng phòng từ mặt bằng với sàn, tường, lỗ cửa, kính cửa sổ, tấm ốp và phào; vân lấy từ ảnh mẫu Find Tiles (tấm ốp cắt bỏ góc nhãn hãng). Tường phía trước tự mờ theo hướng nhìn. Lưu được ảnh PNG. Thư viện three.js chỉ tải khi mở 3D.
- **Sửa số lượng xuất** ở tab Vật tư: ghi đè theo mã (`vtSua`), tấm, m² cấp, tiền và công ốp tấm tính lại; có nút về số tính.
- **Thêm vật tư**: từ danh mục Find Tiles (sàn, tấm ốp, phụ kiện) hoặc dòng tự nhập có đơn giá riêng (`vtThem`).

## Chưa làm

Đồng bộ giữa các máy, phòng đa giác tự do, xếp tấm trần, cầu thang, giá vật tư lấy từ Sheet, km đường bộ.
