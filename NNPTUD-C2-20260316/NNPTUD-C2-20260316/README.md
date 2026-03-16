# NNPTUD-C2 - Reservation System

## Yêu cầu đề bài đã hoàn thành:

✅ **GET /api/v1/reservations/** - Lấy tất cả reservations của user  
✅ **GET /api/v1/reservations/:id** - Lấy 1 reservation cụ thể của user  
✅ **POST /api/v1/reservations/reserveACart/** - Reserve toàn bộ cart  
✅ **POST /api/v1/reservations/reserveItems/** - Reserve danh sách sản phẩm (body gồm list product và quantity)  
✅ **POST /api/v1/reservations/cancelReserve/:id** - Hủy reservation  

## Cách chạy:

1. **Khởi động MongoDB:**
   ```bash
   docker run -d --name mongodb -p 27017:27017 mongo:latest
   ```

2. **Khởi động ứng dụng:**
   ```bash
   npm start
   ```

3. **Ứng dụng chạy tại:** http://localhost:3000

## Tính năng:
- Authentication với JWT token
- Transaction support cho data consistency  
- Inventory management (trừ khi reserve, hoàn trả khi cancel)
- Error handling và validation đầy đủ
- Reservation có thời hạn 15 phút