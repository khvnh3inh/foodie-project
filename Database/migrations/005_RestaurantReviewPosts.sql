/*
  Foodie - gắn các bài Posts type='review' với nhà hàng.
  Idempotent. Chạy sau 002. Chạy trên FoodieDB.

  Vấn đề: trước đây form "Review quán" tạo nhà hàng + Reviews nhưng bài Posts lại KHÔNG có RestaurantId,
  nên trang chi tiết nhà hàng không có bài review nào để hiển thị.

  Backfill (an toàn, chỉ gắn khi khớp DUY NHẤT một nhà hàng):
    1) Khớp theo LocationName = Name VÀ LocationAddress = Address (không phân biệt hoa/thường, bỏ khoảng trắng thừa).
    2) Với bài còn lại, khớp theo LocationName = Name nếu tên đó chỉ thuộc đúng một nhà hàng.
  Bài mơ hồ (nhiều nhà hàng trùng tên) được giữ nguyên RestaurantId = NULL, không đoán.
*/
USE [FoodieDB];
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID(N'dbo.Posts', N'U') IS NULL
    THROW 51010, N'Không tìm thấy dbo.Posts. Hãy chọn đúng database FoodieDB.', 1;
IF OBJECT_ID(N'dbo.Restaurants', N'U') IS NULL
    THROW 51011, N'Không tìm thấy dbo.Restaurants. Hãy chạy 002_RestaurantBackend.sql trước.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    /* 1) Khớp tên + địa chỉ, duy nhất */
    ;WITH Candidates AS
    (
        SELECT p.PostId, r.RestaurantId,
               COUNT(1) OVER (PARTITION BY p.PostId) AS MatchCount
        FROM dbo.Posts p
        INNER JOIN dbo.Restaurants r
            ON UPPER(LTRIM(RTRIM(r.Name))) = UPPER(LTRIM(RTRIM(p.LocationName)))
           AND UPPER(LTRIM(RTRIM(ISNULL(r.Address, N'')))) = UPPER(LTRIM(RTRIM(ISNULL(p.LocationAddress, N''))))
        WHERE p.PostType = N'review' AND p.RestaurantId IS NULL
          AND p.LocationName IS NOT NULL AND LTRIM(RTRIM(p.LocationName)) <> N''
    )
    UPDATE p SET RestaurantId = c.RestaurantId
    FROM dbo.Posts p
    INNER JOIN Candidates c ON c.PostId = p.PostId
    WHERE c.MatchCount = 1;

    /* 2) Khớp theo tên, chỉ khi tên đó là duy nhất trong bảng Restaurants */
    ;WITH UniqueNames AS
    (
        SELECT UPPER(LTRIM(RTRIM(Name))) AS NameKey, MIN(RestaurantId) AS RestaurantId
        FROM dbo.Restaurants
        GROUP BY UPPER(LTRIM(RTRIM(Name)))
        HAVING COUNT(1) = 1
    )
    UPDATE p SET RestaurantId = un.RestaurantId
    FROM dbo.Posts p
    INNER JOIN UniqueNames un ON un.NameKey = UPPER(LTRIM(RTRIM(p.LocationName)))
    WHERE p.PostType = N'review' AND p.RestaurantId IS NULL
      AND p.LocationName IS NOT NULL AND LTRIM(RTRIM(p.LocationName)) <> N'';

    /* Index phục vụ GET /api/restaurants/{id}/review-posts */
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.Posts') AND name = N'IX_Posts_Restaurant_Type_CreatedAt')
        CREATE NONCLUSTERED INDEX IX_Posts_Restaurant_Type_CreatedAt
            ON dbo.Posts(RestaurantId, PostType, CreatedAt DESC, PostId DESC);
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.PostImages') AND name = N'IX_PostImages_PostId_DisplayOrder')
        CREATE NONCLUSTERED INDEX IX_PostImages_PostId_DisplayOrder
            ON dbo.PostImages(PostId, DisplayOrder, ImageId);

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO

/* Kiểm tra: bài review còn chưa gắn nhà hàng (cần xem tay nếu > 0) */
SELECT COUNT(1) AS ReviewPostsWithoutRestaurant FROM dbo.Posts WHERE PostType = N'review' AND RestaurantId IS NULL;
GO
