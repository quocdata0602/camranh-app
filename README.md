# Ứng dụng giải mật thư Cam Ranh

Ứng dụng web tĩnh, không cần backend và không gửi dữ liệu ra Internet.

## Chạy nhanh

Mở trực tiếp file `index.html` bằng Chrome/Edge/Firefox.

## Chạy bằng Docker

```bash
docker compose up -d --build
```

Sau đó mở: `http://localhost:8080`

Dừng ứng dụng:

```bash
docker compose down
```

## Quy tắc giải

1. Chuẩn hóa khóa, bỏ khoảng trắng và dấu tiếng Việt.
2. Đánh số các chữ trong khóa theo thứ tự alphabet; chữ trùng đánh từ trái sang phải.
3. Cụm bản mã thứ 1 được đặt vào cột số 1, cụm thứ 2 vào cột số 2...
4. Đọc bảng theo hàng từ trái sang phải.

Ví dụ:

- Khóa: `CAM RANH`
- Bản mã: `KI - LH - DX - BO - SN - UA - CC`
- Kết quả: `DKSCLUBXINCHAO`
