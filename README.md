# Redis Visual Lab

Portal tiếng Việt học Redis theo 6 tuần / 24 chủ đề. Đọc cơ chế, tự trả lời câu hỏi, tìm kiếm và xem 24 mô phỏng, mỗi buổi một Playground. Bốn buổi hỗ trợ thêm chế độ tự thử lệnh.

**Trang học:** https://phuquockhanh.github.io/redis-visual-lab/

- Mở trang là vào Playground. Chọn buổi ở cột trái hoặc bộ chọn, điều khiển dưới sân khấu, và mở Giải thích hoặc Kiến thức cạnh mô phỏng.
- Mô phỏng chạy trong trình duyệt, không kết nối Redis. Tiến độ chỉ lưu trên trình duyệt.
- Tab **Thực hành** có bài khởi động bằng Docker và danh mục lab, không phải báo cáo chạy CI.
- Mã trang tĩnh nằm trong `docs/`; `docs/content.js` chứa nội dung bài học. GitHub Pages xuất bản `docs/` từ nhánh `main`.

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory docs
node test.cjs
```

Mở <http://127.0.0.1:8765>. Tham khảo bố cục học trực quan từ [OS Visualized](https://os-visualized.com/).
