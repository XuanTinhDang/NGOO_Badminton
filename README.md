# NGOO Badminton

[Website của nhóm](https://ngoo-badminton-tdm.web.app/) sử dụng Firebase Hosting, Authentication và Firestore. Mã trang hiện tại nằm trong `google-site/web/`. Thư mục `web/` ở gốc và các tệp Worker thuộc phiên bản trước.

## Triển khai từ bản sao Git

1. Mở `google-site/` và kiểm tra dự án đích trong `.firebaserc`.
2. Nếu chưa có `firestore.rules`, sao chép `firestore.rules.example` thành `firestore.rules` rồi thay `owner@example.invalid` bằng email Google của chủ nhóm. Giữ tệp thật ở máy cục bộ.
3. Đăng nhập Firebase CLI bằng `firebase login`. Dùng `firebase deploy --only hosting,firestore:rules` khi muốn cập nhật cả website và quy tắc truy cập.

Website lấy cấu hình Firebase qua `/__/firebase/init.json` trên Firebase Hosting. Dữ liệu tài khoản, hồ sơ và phản hồi biểu mẫu được lưu riêng trên Firebase.
