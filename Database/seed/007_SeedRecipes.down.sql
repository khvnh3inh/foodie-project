/* Gỡ dữ liệu mẫu do 007_SeedRecipes.sql tạo (tài khoản username "seed_%" và mọi thứ liên quan). */
USE [FoodieDB];
SET NOCOUNT ON; SET XACT_ABORT ON;
BEGIN TRY
BEGIN TRANSACTION;
DECLARE @U TABLE (UserId INT PRIMARY KEY);
INSERT INTO @U SELECT UserId FROM dbo.Users WHERE Username LIKE N'seed[_]%';
DECLARE @P TABLE (PostId INT PRIMARY KEY);
INSERT INTO @P SELECT PostId FROM dbo.Posts WHERE UserId IN (SELECT UserId FROM @U);

DELETE FROM dbo.Likes    WHERE PostId IN (SELECT PostId FROM @P) OR UserId IN (SELECT UserId FROM @U);
DELETE FROM dbo.Saves    WHERE PostId IN (SELECT PostId FROM @P) OR UserId IN (SELECT UserId FROM @U);
DELETE FROM dbo.Comments WHERE ParentId IS NOT NULL AND (PostId IN (SELECT PostId FROM @P) OR UserId IN (SELECT UserId FROM @U));
DELETE FROM dbo.Comments WHERE PostId IN (SELECT PostId FROM @P) OR UserId IN (SELECT UserId FROM @U);
DELETE FROM dbo.PostImages WHERE PostId IN (SELECT PostId FROM @P);
DELETE FROM dbo.Posts WHERE PostId IN (SELECT PostId FROM @P);
DELETE FROM dbo.Users WHERE UserId IN (SELECT UserId FROM @U);

/* Bình luận/like của seed trên bài người khác đã xóa ở trên; đồng bộ lại bộ đếm */
UPDATE p SET LikesCount = (SELECT COUNT(1) FROM dbo.Likes l WHERE l.PostId = p.PostId),
             SavesCount = (SELECT COUNT(1) FROM dbo.Saves s WHERE s.PostId = p.PostId),
             CommentsCount = (SELECT COUNT(1) FROM dbo.Comments c WHERE c.PostId = p.PostId)
FROM dbo.Posts p;
COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
