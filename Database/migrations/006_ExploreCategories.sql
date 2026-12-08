/*
  Foodie - Danh mục công thức + nền tảng cho Khám phá / Công thức / Thịnh hành.
  Idempotent (chạy lại nhiều lần an toàn). Chạy trên FoodieDB.

  1) Bảng dbo.Categories(Slug, Name, Emoji, SortOrder) + 6 danh mục mặc định.
  2) Cột dbo.Posts.Category NVARCHAR(30) NULL (FK -> Categories.Slug). Chỉ bài PostType = 'recipe' được gán danh mục
     (ràng buộc CK_Posts_Category_RecipeOnly). Bài cũ giữ Category = NULL ("chưa phân loại"), vẫn hiện ở "Tất cả".
  3) Index phục vụ: đếm công thức theo danh mục, lọc/sắp xếp feed công thức, và chấm điểm thịnh hành theo khoảng thời gian.

  Chọn 1 cột thay vì bảng PostCategories: một công thức thuộc đúng một danh mục, nên số đếm theo danh mục cộng lại luôn
  khớp tổng số công thức. Cần nhiều nhãn về sau thì thêm PostCategories mà không phá cột này.
*/
USE [FoodieDB];
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID(N'dbo.Posts', N'U') IS NULL
    THROW 51020, N'Không tìm thấy dbo.Posts. Hãy chọn đúng database FoodieDB.', 1;
GO

BEGIN TRY
    BEGIN TRANSACTION;

    /* 1) Bảng danh mục */
    IF OBJECT_ID(N'dbo.Categories', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.Categories
        (
            Slug      NVARCHAR(30) NOT NULL,
            Name      NVARCHAR(60) NOT NULL,
            Emoji     NVARCHAR(16) NOT NULL,
            SortOrder INT          NOT NULL CONSTRAINT DF_Categories_SortOrder DEFAULT (0),
            CONSTRAINT PK_Categories PRIMARY KEY CLUSTERED (Slug),
            CONSTRAINT CK_Categories_Slug CHECK (LEN(Slug) > 0 AND Slug COLLATE Latin1_General_100_BIN2 NOT LIKE N'%[^a-z0-9-]%')
        );
    END;

    /* 2) Dữ liệu mặc định (chỉ thêm slug còn thiếu, KHÔNG ghi đè tên/emoji đã chỉnh tay) */
    INSERT INTO dbo.Categories (Slug, Name, Emoji, SortOrder)
    SELECT v.Slug, v.Name, v.Emoji, v.SortOrder
    FROM (VALUES
        (N'mon-nuoc',    N'Món nước',    N'🍜', 1),
        (N'mon-chay',    N'Món chay',    N'🥗', 2),
        (N'com-lua',     N'Cơm',   N'🍱', 3),
        (N'hai-san',     N'Hải sản',     N'🦐', 4),
        (N'trang-mieng', N'Tráng miệng', N'🍰', 5),
        (N'do-uong',     N'Đồ uống',     N'🥤', 6)
    ) AS v(Slug, Name, Emoji, SortOrder)
    WHERE NOT EXISTS (SELECT 1 FROM dbo.Categories c WHERE c.Slug = v.Slug);

    /* 3) Cột Posts.Category */
    IF COL_LENGTH(N'dbo.Posts', N'Category') IS NULL
        ALTER TABLE dbo.Posts ADD Category NVARCHAR(30) NULL;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO

/* Các câu lệnh dưới tham chiếu cột mới nên phải ở batch riêng (sau GO) để được biên dịch lại. */
BEGIN TRY
    BEGIN TRANSACTION;

    IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_Posts_Categories' AND parent_object_id = OBJECT_ID(N'dbo.Posts'))
        ALTER TABLE dbo.Posts WITH CHECK
            ADD CONSTRAINT FK_Posts_Categories FOREIGN KEY (Category) REFERENCES dbo.Categories(Slug);

    /* Chỉ công thức mới có danh mục. Nếu dữ liệu cũ vi phạm (không nên có vì cột mới toàn NULL) thì dọn trước khi ép ràng buộc. */
    UPDATE dbo.Posts SET Category = NULL WHERE Category IS NOT NULL AND PostType <> N'recipe';
    IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_Posts_Category_RecipeOnly' AND parent_object_id = OBJECT_ID(N'dbo.Posts'))
        ALTER TABLE dbo.Posts WITH CHECK
            ADD CONSTRAINT CK_Posts_Category_RecipeOnly CHECK (Category IS NULL OR PostType = N'recipe');

    /* Đếm / lọc / sắp xếp công thức theo danh mục (feed type=recipe&category=...) */
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.Posts') AND name = N'IX_Posts_Type_Category_CreatedAt')
        CREATE NONCLUSTERED INDEX IX_Posts_Type_Category_CreatedAt
            ON dbo.Posts(PostType, Category, CreatedAt DESC, PostId DESC);
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.Posts') AND name = N'IX_Posts_Type_Category_Likes')
        CREATE NONCLUSTERED INDEX IX_Posts_Type_Category_Likes
            ON dbo.Posts(PostType, Category, LikesCount DESC, CreatedAt DESC, PostId DESC);

    /* Chấm điểm thịnh hành: quét tương tác theo thời gian (Likes/Saves/Comments trong 24h / 7 ngày) */
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.Likes') AND name = N'IX_Likes_CreatedAt')
        CREATE NONCLUSTERED INDEX IX_Likes_CreatedAt ON dbo.Likes(CreatedAt) INCLUDE (PostId);
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.Saves') AND name = N'IX_Saves_CreatedAt')
        CREATE NONCLUSTERED INDEX IX_Saves_CreatedAt ON dbo.Saves(CreatedAt) INCLUDE (PostId);
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.Comments') AND name = N'IX_Comments_CreatedAt')
        CREATE NONCLUSTERED INDEX IX_Comments_CreatedAt ON dbo.Comments(CreatedAt) INCLUDE (PostId);

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO

/* Kiểm tra nhanh: số công thức theo danh mục (cột "Chưa phân loại" = bài recipe cũ chưa có danh mục) */
SELECT c.Slug, c.Name, COUNT(p.PostId) AS RecipeCount
FROM dbo.Categories c
LEFT JOIN dbo.Posts p ON p.Category = c.Slug AND p.PostType = N'recipe'
GROUP BY c.Slug, c.Name, c.SortOrder
ORDER BY c.SortOrder;

SELECT COUNT(1) AS RecipesWithoutCategory FROM dbo.Posts WHERE PostType = N'recipe' AND Category IS NULL;
GO
