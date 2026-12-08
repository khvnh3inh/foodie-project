# Kế hoạch kiểm thử XSS (thủ công)

**Tiêu chí đạt:** mọi payload bên dưới hiển thị **nguyên văn như chữ**, không có `alert` nào bật lên, và
trong Console gõ `window.__xss` ra `undefined` (hoặc `0`). Chức năng (thích, lưu, theo dõi, sửa, xóa, bình luận) vẫn chạy.

## 1. Bộ payload

| ID | Payload (copy nguyên) | Nhắm vào |
|----|-----------------------|----------|
| P1 | `<img src=x onerror="window.__xss=1;alert(1)">` | nội dung HTML |
| P2 | `"'><svg onload="window.__xss=2;alert(2)">` | thoát khỏi thuộc tính |
| P3 | `</textarea><script>window.__xss=3;alert(3)</script>` | `<textarea>` ở modal sửa bài |
| P4 | `</title></p><script>window.__xss=4;alert(4)</script>` | đóng thẻ sớm |
| P5 | `');window.__xss=5;alert(5);//` | thoát khỏi `onclick="fn('...')"` |
| P6 | `<a href="javascript:window.__xss=6;alert(6)">bấm</a>` | link javascript: |
| P7 | `` `onmouseover=alert(7) x=` `` | dấu backtick |
| P8 | `${alert(8)}` và `{{7*7}}` | template injection (phải hiện nguyên `${alert(8)}`) |
| P9 | `&lt;b&gt;đậm&lt;/b&gt; & < >` | không được tự decode (phải hiện nguyên `&lt;b&gt;…`) |

## 2. Bước nhập

Đăng nhập một tài khoản thường rồi lần lượt làm. Sau mỗi bước, **F5** để dữ liệu đi qua DB → API → render lại.

1. **Họ tên**: Hồ sơ → Chỉnh sửa hồ sơ → *Họ và tên* = P1; *Giới thiệu* = P2. Lưu. Kiểm tra sidebar, trang hồ sơ, và tên tác giả trên bài.
   Đăng ký tài khoản mới với *Họ và tên* = P2 (username có thể bị server từ chối ký tự lạ, đó là bình thường; ghi lại kết quả).
2. **Bài viết**: Đăng bài mới → loại *Công thức*: Tiêu đề = P1, Nội dung = P3, Nguyên liệu (mỗi dòng 1 payload) = P2, P4; Các bước = P5, P6, P8. Đăng.
   Xem ở Trang chủ (card) và bấm vào bài (modal).
3. **Địa điểm**: loại *Địa điểm*: Tên địa điểm = P5, Địa chỉ = P7. Và loại *Review quán*: Tên quán = P1, Địa chỉ = P2.
   Xem pill địa điểm trên card, trong modal, và link "Chỉ đường" (URL phải là chuỗi đã mã hóa, không chạy script).
4. **Bình luận**: mở một bài → ô bình luận = P1, rồi P3, rồi P6, rồi P9. Gửi. Họ tên người bình luận cũng chính là tên đã đặt ở bước 1.
5. **Sửa bài**: bấm `⋯` trên bài của bạn → Chỉnh sửa. Ô *Tiêu đề* phải hiện nguyên P1 trong ô nhập; ô *Nội dung* phải hiện nguyên P3 (không có chữ nào lọt ra ngoài ô, không alert). Bấm Lưu rồi mở lại: nội dung không bị đổi.
6. **Tìm kiếm**: gõ P1 vào ô tìm kiếm. Dòng "N kết quả cho …" phải hiện nguyên chuỗi.
7. **Admin** (tài khoản admin): tab *Người dùng* và *Bài viết* hiển thị các bản ghi ở trên; payload là chữ. Nút 🗑 vẫn xóa được.
   Tab *Nhà hàng* hiện đang không được nối trong `adminSwitchTab` (lỗi có sẵn, xem báo cáo); để kiểm tra, gõ Console: `adminLoadRestaurants()`.
8. **URL ảnh** (không có giao diện nhập, phải gọi API; xem Cảnh báo ở mục 4). Mở Console trên trang đã đăng nhập, thay `ID` bằng id bài của bạn:
   ```js
   for (const u of ['x" onerror="window.__xss=9', 'javascript:window.__xss=10', '//evil.example/x.png',
                    'http://insecure.example/x.png', '/Uploads/../api/admin/users', "/Uploads/a'b.jpg"])
     await fetch(API_BASE + '/api/posts/ID/images', { method: 'POST', headers: Auth.authHeaders(),
                  body: JSON.stringify({ imageUrl: u, displayOrder: 0 }) });
   ```
   Tải lại: các ảnh xấu **không** được hiển thị (chỉ còn ô 🍽️), `window.__xss` vẫn `undefined`.
   Đối chứng: ảnh hợp lệ `/Uploads/Posts/…jpg` và `https://…` vẫn hiện bình thường.

## 3. Kiểm tra CSP

1. DevTools → Network → bấm `Default.aspx` → Response Headers phải có `Content-Security-Policy`.
2. Console **không** có dòng đỏ "Refused to …" khi dùng bình thường (đăng nhập, xem feed, mở modal, đăng bài, font chữ hiển thị).
3. Thử chặn: Console gõ `eval('1')` → phải báo *Refused to evaluate a string as JavaScript*.
   Gõ `document.body.append(Object.assign(document.createElement('script'),{textContent:'alert(1)'}))` → bị chặn.
4. Nếu trang trắng/menu không bấm được ở trình duyệt cũ (Firefox < 105): do thiếu `script-src-attr`; đổi tên header thành `Content-Security-Policy-Report-Only` rồi cập nhật trình duyệt.
5. Debug bằng Visual Studio: Browser Link bị CSP chặn và in lỗi ở Console. Tắt Browser Link hoặc bỏ qua.

## 4. Cảnh báo về phía server (ngoài phạm vi bản vá frontend)

`POST /api/posts/{id}/images` (`PostController.AddImage`) lưu `ImageUrl` do client gửi **không kiểm tra** và **không kiểm tra chủ bài**
(chỉ kiểm tra bài tồn tại), nên bất kỳ tài khoản đăng nhập nào cũng gắn được URL tùy ý vào bài của người khác.
Frontend nay đã chặn render URL xấu, nhưng nên sửa cả server (chỉ nhận `/Uploads/...`, kiểm tra chủ bài).
