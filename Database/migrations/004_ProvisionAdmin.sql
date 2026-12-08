/*
  FoodieProject - cấp quyền Admin cho MỘT tài khoản đã tồn tại.

  HƯỚNG DẪN:
  1. Chạy migration 003_AdminRoleHardening.sql trước.
  2. Thay giá trị bên dưới bằng đúng Username của tài khoản cần cấp quyền.
  3. Chạy script trong database FoodieDB bằng tài khoản SQL có quyền UPDATE.

  Script cố ý dừng nếu còn nguyên placeholder, username không tồn tại hoặc không duy nhất.
  Không tạo API công khai để tự cấp quyền Admin.
*/
SET XACT_ABORT ON;
GO

DECLARE @AdminUsername NVARCHAR(50) = N'REPLACE_WITH_EXISTING_USERNAME';

IF @AdminUsername = N'REPLACE_WITH_EXISTING_USERNAME'
    THROW 51002, N'Hãy sửa @AdminUsername thành username thật trước khi chạy script.', 1;

IF NOT EXISTS (SELECT 1 FROM dbo.Users WHERE Username = @AdminUsername)
    THROW 51003, N'Không tìm thấy username trong dbo.Users. Không có thay đổi nào được thực hiện.', 1;

IF (SELECT COUNT(1) FROM dbo.Users WHERE Username = @AdminUsername) <> 1
    THROW 51004, N'Username không duy nhất; dừng để tránh cấp quyền nhầm tài khoản.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    UPDATE dbo.Users
    SET Role = N'admin'
    WHERE Username = @AdminUsername;

    IF @@ROWCOUNT <> 1
        THROW 51005, N'Không cập nhật được đúng một tài khoản Admin.', 1;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;

SELECT UserId, Username, Role
FROM dbo.Users
WHERE Username = @AdminUsername;
GO
