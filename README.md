# FoxLabs Student Space

Ứng dụng quản lý lớp học tiếng Việt. `backend` chạy Express, TypeScript và Mongoose. `frontend` chạy Vite và React.

## Chạy trên máy

Cần Node.js 22.12 trở lên và MongoDB. Tại thư mục FoxWeb, chạy:

```powershell
npm ci
Copy-Item .env.example .env
```

Điền `MONGODB_URI`, `MONGODB_DATABASE` và `JWT_SECRET` trong `.env`. Dùng cùng database, thông tin xác thực MongoDB và khóa JWT của Website nếu cần tiếp tục sử dụng bản ghi và phiên cũ. Với môi trường mới, tạo khóa ngẫu nhiên dài tối thiểu 32 ký tự. Chỉ đặt biến công khai cho trình duyệt dưới tiền tố `VITE_`.

```powershell
npm run create-admin
npm run dev
```

Lệnh tạo admin dành cho lần khởi tạo. BCS có thể đăng ký trên giao diện. Mở http://localhost:5173. API mặc định chạy ở http://localhost:3000/api.

## Bản build

`npm run build` biên dịch cả hai workspace. Chạy API đã build bằng `npm start --workspace backend`. Phục vụ thư mục `frontend/dist` với fallback về `index.html` cho đường dẫn React. Cấu hình `VITE_API_URL` trước khi build và `WEB_ORIGIN` theo địa chỉ frontend. API sử dụng các collection hiện tại của FoxLabs, bao gồm quỹ và lịch sử giao dịch của FoxAI.

## Kiểm thử API

Chạy `npm test --workspace backend` với MongoDB thử nghiệm đang hoạt động. Có thể đặt `TEST_MONGODB_URI` (mặc định `mongodb://127.0.0.1:27017`). Bài kiểm thử tạo database tên ngẫu nhiên rồi dọn database đó khi kết thúc.

### Xác minh email và khôi phục mật khẩu

Cấu hình `SMTP_URL`, `MAIL_FROM` và `MAIL_WEB_ORIGIN` theo `.env.example`.
Chạy dev đọc `.env.dev`, còn production đọc `.env`. `MAIL_WEB_ORIGIN` là địa chỉ frontend FoxClass dùng trong liên kết gửi qua mail. Với OxMail, dùng URL SMTP cùng tài khoản gửi thư đã cấu hình.

FoxClass gửi mã 6 chữ số và liên kết khi đăng ký, đổi email hoặc chọn **Quên mật khẩu?**. Mã và liên kết có hiệu lực 30 phút. Gửi lại sau ít nhất 60 giây. Tài khoản cũ và mới chưa xác minh vẫn có thể đăng nhập và quản lý lớp. Vào **Tài khoản** để xác minh trước khi sửa thông tin hoặc đổi mật khẩu. Email đăng nhập chỉ đổi sau khi xác minh email mới. Đổi email hay đổi hoặc đặt lại mật khẩu sẽ kết thúc các phiên đăng nhập trước đó.
