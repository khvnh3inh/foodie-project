/*
  Foodie - restaurant backend schema expansion
  Idempotent migration for SQL Server. Run against FoodieDB.
  Existing restaurants default to approved and active to preserve current public content.
  If duplicate reviews exist, the newest row (CreatedAt, ReviewId) is retained for each user/restaurant pair.
*/
USE [FoodieDB];
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID(N'dbo.Restaurants', N'U') IS NULL
    THROW 51000, N'Không tìm thấy dbo.Restaurants. Hãy chọn đúng database FoodieDB.', 1;
IF OBJECT_ID(N'dbo.Reviews', N'U') IS NULL
    THROW 51001, N'Không tìm thấy dbo.Reviews. Hãy kiểm tra schema FoodieDB.', 1;
IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
    THROW 51002, N'Không tìm thấy dbo.Users. Hãy kiểm tra schema FoodieDB.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    IF COL_LENGTH(N'dbo.Restaurants', N'Cuisine') IS NULL
        ALTER TABLE dbo.Restaurants ADD Cuisine NVARCHAR(50) NULL;
    IF COL_LENGTH(N'dbo.Restaurants', N'CoverImageUrl') IS NULL
        ALTER TABLE dbo.Restaurants ADD CoverImageUrl NVARCHAR(300) NULL;
    IF COL_LENGTH(N'dbo.Restaurants', N'OpenTime') IS NULL
        ALTER TABLE dbo.Restaurants ADD OpenTime TIME NULL;
    IF COL_LENGTH(N'dbo.Restaurants', N'CloseTime') IS NULL
        ALTER TABLE dbo.Restaurants ADD CloseTime TIME NULL;
    IF COL_LENGTH(N'dbo.Restaurants', N'PriceMin') IS NULL
        ALTER TABLE dbo.Restaurants ADD PriceMin INT NULL;
    IF COL_LENGTH(N'dbo.Restaurants', N'PriceMax') IS NULL
        ALTER TABLE dbo.Restaurants ADD PriceMax INT NULL;
    IF COL_LENGTH(N'dbo.Restaurants', N'IsActive') IS NULL
    BEGIN
        ALTER TABLE dbo.Restaurants ADD IsActive BIT NOT NULL
            CONSTRAINT DF_Restaurants_IsActive DEFAULT (1) WITH VALUES;
    END;
    IF COL_LENGTH(N'dbo.Restaurants', N'ApprovalStatus') IS NULL
    BEGIN
        ALTER TABLE dbo.Restaurants ADD ApprovalStatus NVARCHAR(20) NOT NULL
            CONSTRAINT DF_Restaurants_ApprovalStatus DEFAULT (N'approved') WITH VALUES;
    END;
    IF COL_LENGTH(N'dbo.Restaurants', N'CreatedBy') IS NULL
        ALTER TABLE dbo.Restaurants ADD CreatedBy INT NULL;

    IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name=N'CK_Restaurants_ApprovalStatus' AND parent_object_id=OBJECT_ID(N'dbo.Restaurants'))
        ALTER TABLE dbo.Restaurants WITH CHECK ADD CONSTRAINT CK_Restaurants_ApprovalStatus
            CHECK (ApprovalStatus IN (N'approved', N'pending', N'rejected'));

    IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name=N'CK_Restaurants_PriceMinMax' AND parent_object_id=OBJECT_ID(N'dbo.Restaurants'))
        ALTER TABLE dbo.Restaurants WITH CHECK ADD CONSTRAINT CK_Restaurants_PriceMinMax
            CHECK ((PriceMin IS NULL OR PriceMin BETWEEN 0 AND 100000000)
               AND (PriceMax IS NULL OR PriceMax BETWEEN 0 AND 100000000)
               AND (PriceMin IS NULL OR PriceMax IS NULL OR PriceMin <= PriceMax));

    IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name=N'FK_Restaurants_CreatedBy_Users' AND parent_object_id=OBJECT_ID(N'dbo.Restaurants'))
        ALTER TABLE dbo.Restaurants WITH CHECK ADD CONSTRAINT FK_Restaurants_CreatedBy_Users
            FOREIGN KEY (CreatedBy) REFERENCES dbo.Users(UserId);

    IF OBJECT_ID(N'dbo.RestaurantTags', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.RestaurantTags
        (
            RestaurantId INT NOT NULL,
            Tag NVARCHAR(50) NOT NULL,
            CONSTRAINT PK_RestaurantTags PRIMARY KEY CLUSTERED (RestaurantId, Tag),
            CONSTRAINT FK_RestaurantTags_Restaurants FOREIGN KEY (RestaurantId)
                REFERENCES dbo.Restaurants(RestaurantId) ON DELETE CASCADE
        );
    END;

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.Restaurants') AND name=N'IX_Restaurants_Name')
        CREATE NONCLUSTERED INDEX IX_Restaurants_Name ON dbo.Restaurants(Name);
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.Restaurants') AND name=N'IX_Restaurants_Latitude_Longitude')
        CREATE NONCLUSTERED INDEX IX_Restaurants_Latitude_Longitude ON dbo.Restaurants(Latitude, Longitude);
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.Restaurants') AND name=N'IX_Restaurants_ApprovalStatus_IsActive')
        CREATE NONCLUSTERED INDEX IX_Restaurants_ApprovalStatus_IsActive ON dbo.Restaurants(ApprovalStatus, IsActive, CreatedAt DESC);
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.RestaurantTags') AND name=N'IX_RestaurantTags_Tag')
        CREATE NONCLUSTERED INDEX IX_RestaurantTags_Tag ON dbo.RestaurantTags(Tag, RestaurantId);
    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.Reviews') AND name=N'IX_Reviews_Restaurant_CreatedAt')
        CREATE NONCLUSTERED INDEX IX_Reviews_Restaurant_CreatedAt ON dbo.Reviews(RestaurantId, CreatedAt DESC, ReviewId DESC);

    /* Preserve legacy duplicate reviews in an archive before enforcing one active review per user/restaurant. */
    IF OBJECT_ID(N'dbo.Reviews_DuplicateArchive_002', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.Reviews_DuplicateArchive_002
        (
            ArchiveId BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Reviews_DuplicateArchive_002 PRIMARY KEY,
            SourceReviewId INT NOT NULL,
            UserId INT NOT NULL,
            RestaurantId INT NOT NULL,
            RatingTaste FLOAT NULL,
            RatingPrice FLOAT NULL,
            RatingSpace FLOAT NULL,
            RatingService FLOAT NULL,
            RatingOverall FLOAT NULL,
            Content NVARCHAR(MAX) NULL,
            VisitedAt DATE NULL,
            CreatedAt DATETIME2(7) NULL,
            ArchivedAt DATETIME2(7) NOT NULL CONSTRAINT DF_Reviews_DuplicateArchive_002_ArchivedAt DEFAULT (SYSUTCDATETIME())
        );
    END;

    ;WITH RankedReviews AS
    (
        SELECT ReviewId, UserId, RestaurantId, RatingTaste, RatingPrice, RatingSpace, RatingService,
               RatingOverall, Content, VisitedAt, CreatedAt,
               ROW_NUMBER() OVER (PARTITION BY UserId, RestaurantId ORDER BY CreatedAt DESC, ReviewId DESC) AS rn
        FROM dbo.Reviews
    )
    INSERT INTO dbo.Reviews_DuplicateArchive_002
        (SourceReviewId, UserId, RestaurantId, RatingTaste, RatingPrice, RatingSpace, RatingService, RatingOverall, Content, VisitedAt, CreatedAt)
    SELECT ranked.ReviewId, ranked.UserId, ranked.RestaurantId, ranked.RatingTaste, ranked.RatingPrice,
           ranked.RatingSpace, ranked.RatingService, ranked.RatingOverall, ranked.Content, ranked.VisitedAt, ranked.CreatedAt
    FROM RankedReviews ranked
    WHERE ranked.rn > 1
      AND NOT EXISTS (SELECT 1 FROM dbo.Reviews_DuplicateArchive_002 archived WHERE archived.SourceReviewId = ranked.ReviewId);

    ;WITH RankedReviews AS
    (
        SELECT ReviewId,
               ROW_NUMBER() OVER (PARTITION BY UserId, RestaurantId ORDER BY CreatedAt DESC, ReviewId DESC) AS rn
        FROM dbo.Reviews
    )
    DELETE FROM RankedReviews WHERE rn > 1;

    IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID(N'dbo.Reviews') AND name=N'UX_Reviews_UserId_RestaurantId' AND is_unique=1)
        CREATE UNIQUE NONCLUSTERED INDEX UX_Reviews_UserId_RestaurantId ON dbo.Reviews(UserId, RestaurantId);

    /* Normalize the denormalized restaurant aggregate to the actual Reviews table. */
    UPDATE r
       SET ReviewCount = agg.ReviewCount,
           AvgRating = agg.AvgRating
    FROM dbo.Restaurants r
    CROSS APPLY
    (
        SELECT COUNT(1) AS ReviewCount,
               ISNULL(AVG(CAST(rv.RatingOverall AS FLOAT)), 0) AS AvgRating
        FROM dbo.Reviews rv
        WHERE rv.RestaurantId = r.RestaurantId
    ) agg;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
