/*
    Foodie migration 008: ảnh bìa (CoverUrl) cho hồ sơ người dùng.
    Cột AvatarUrl đã có sẵn trong dbo.Users; script này chỉ bổ sung CoverUrl
    (và tạo AvatarUrl nếu một bản DB cũ chưa có).
    Safe to execute more than once. Run against FoodieDB after backing up normally.
*/
USE [FoodieDB];
GO

IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
    THROW 51008, 'Migration 008 requires dbo.Users to exist.', 1;
GO

IF COL_LENGTH(N'dbo.Users', N'AvatarUrl') IS NULL
    ALTER TABLE dbo.Users ADD AvatarUrl NVARCHAR(500) NULL;
GO

IF COL_LENGTH(N'dbo.Users', N'CoverUrl') IS NULL
    ALTER TABLE dbo.Users ADD CoverUrl NVARCHAR(500) NULL;
GO
