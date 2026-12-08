/* Đổi tên danh mục "Cơm & lúa" thành "Cơm" (slug com-lua giữ nguyên nên bài viết và liên kết không bị ảnh hưởng). */
USE [FoodieDB];
UPDATE dbo.Categories SET Name = N'Cơm' WHERE Slug = N'com-lua';
SELECT Slug, Name, Emoji FROM dbo.Categories WHERE Slug = N'com-lua';
GO
