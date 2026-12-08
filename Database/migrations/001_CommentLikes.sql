/*
    Foodie migration 001: real likes for comments.
    Safe to execute more than once. Run against FoodieDB after backing up normally.

    SQL Server cascade-path note:
    Users -> Posts -> Comments already cascades on delete. Therefore UserId on
    CommentLikes intentionally uses NO ACTION (the default) to avoid multiple
    cascade paths. AdminDeleteUser explicitly deletes the user's CommentLikes.
*/
USE [FoodieDB];
GO

IF OBJECT_ID(N'dbo.Comments', N'U') IS NULL
    THROW 51001, 'Migration 001 requires dbo.Comments to exist.', 1;
IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
    THROW 51002, 'Migration 001 requires dbo.Users to exist.', 1;
GO

IF OBJECT_ID(N'dbo.CommentLikes', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CommentLikes
    (
        CommentId INT NOT NULL,
        UserId INT NOT NULL,
        CreatedAt DATETIME2(7) NOT NULL
            CONSTRAINT DF_CommentLikes_CreatedAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_CommentLikes PRIMARY KEY CLUSTERED (CommentId, UserId),
        CONSTRAINT FK_CommentLikes_Comments FOREIGN KEY (CommentId)
            REFERENCES dbo.Comments (CommentId) ON DELETE CASCADE,
        CONSTRAINT FK_CommentLikes_Users FOREIGN KEY (UserId)
            REFERENCES dbo.Users (UserId)
    );
END;
GO

IF OBJECT_ID(N'dbo.CommentLikes', N'U') IS NOT NULL
   AND NOT EXISTS
       (SELECT 1 FROM sys.indexes
        WHERE object_id = OBJECT_ID(N'dbo.CommentLikes')
          AND name = N'IX_CommentLikes_UserId_CommentId')
BEGIN
    CREATE NONCLUSTERED INDEX IX_CommentLikes_UserId_CommentId
        ON dbo.CommentLikes (UserId, CommentId);
END;
GO
