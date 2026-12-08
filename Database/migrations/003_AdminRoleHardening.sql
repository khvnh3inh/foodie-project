/*
  FoodieProject - migration 003: chuẩn hóa cột Role.
  An toàn: script này KHÔNG tự cấp quyền admin cho bất kỳ tài khoản nào.
  Chạy trong database FoodieDB bằng tài khoản có quyền thay đổi schema.
*/
SET XACT_ABORT ON;
GO

IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
    THROW 51001, N'Không tìm thấy bảng dbo.Users. Hãy chọn đúng database FoodieDB.', 1;
GO

IF COL_LENGTH(N'dbo.Users', N'Role') IS NULL
BEGIN
    ALTER TABLE dbo.Users
        ADD Role NVARCHAR(20) NOT NULL
            CONSTRAINT DF_Users_Role DEFAULT (N'user') WITH VALUES;
END;
GO

-- Null / rỗng không bao giờ được xem là admin.
UPDATE dbo.Users
SET Role = N'user'
WHERE Role IS NULL OR LEN(LTRIM(RTRIM(Role))) = 0;
GO

-- Chuẩn hóa các vai trò đã biết; giữ nguyên vai trò khác để tránh sửa dữ liệu ngoài ý muốn.
UPDATE dbo.Users
SET Role = LOWER(LTRIM(RTRIM(Role)))
WHERE LOWER(LTRIM(RTRIM(Role))) IN (N'admin', N'user');
GO

SELECT UserId, Username, Role
FROM dbo.Users
ORDER BY UserId;
GO
