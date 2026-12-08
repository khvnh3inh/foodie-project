using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data;
using System.Data.SqlClient;
using System.Linq;
using FoodieProject.Models;

namespace FoodieProject.Helpers
{
    /// <summary>Truy vấn nhà hàng bằng ADO.NET thuần, luôn chọn cột tường minh và trả DTO.</summary>
    public static class RestaurantRepository
    {
        private static readonly string ConnectionString =
            ConfigurationManager.ConnectionStrings["FoodieDB"].ConnectionString;

        private static SqlConnection OpenConnection()
        {
            var connection = new SqlConnection(ConnectionString);
            connection.Open();
            return connection;
        }

        private static DateTime VietnamNow()
        {
            try { return TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, TimeZoneInfo.FindSystemTimeZoneById("SE Asia Standard Time")); }
            catch (TimeZoneNotFoundException) { return DateTime.UtcNow.AddHours(7); }
            catch (InvalidTimeZoneException) { return DateTime.UtcNow.AddHours(7); }
        }

        public static PagedResponseDto<RestaurantListItemDto> Search(RestaurantSearchQuery query, int? currentUserId, bool isAdmin)
        {
            const string sortDefault = "rating";
            if (query == null) query = new RestaurantSearchQuery();
            string sort = string.IsNullOrWhiteSpace(query.Sort) ? sortDefault : query.Sort.Trim().ToLowerInvariant();
            string where = BuildSearchWhere();
            string distance = DistanceExpression();
            string openExpression = OpenNowExpression();
            int total;
            var items = new List<RestaurantListItemDto>();
            DateTime now = VietnamNow();

            using (var connection = OpenConnection())
            {
                using (var count = new SqlCommand("SELECT COUNT(1) FROM dbo.Restaurants r WHERE " + where, connection))
                {
                    AddSearchParameters(count, query, currentUserId, isAdmin, now);
                    total = Convert.ToInt32(count.ExecuteScalar());
                }

                string orderBy;
                switch (sort)
                {
                    case "reviews": orderBy = "ISNULL(r.ReviewCount, 0) DESC, ISNULL(r.AvgRating, 0) DESC, r.RestaurantId DESC"; break;
                    case "distance": orderBy = "CASE WHEN r.Latitude IS NULL OR r.Longitude IS NULL OR r.Latitude < -90 OR r.Latitude > 90 OR r.Longitude < -180 OR r.Longitude > 180 THEN 1 ELSE 0 END ASC, " + distance + " ASC, r.RestaurantId DESC"; break;
                    case "newest": orderBy = "r.CreatedAt DESC, r.RestaurantId DESC"; break;
                    default: orderBy = "ISNULL(r.AvgRating, 0) DESC, ISNULL(r.ReviewCount, 0) DESC, r.RestaurantId DESC"; break;
                }

                string sql = BuildRestaurantSelect(distance, openExpression) + " WHERE " + where +
                    " ORDER BY " + orderBy + " OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY";
                using (var command = new SqlCommand(sql, connection))
                {
                    AddSearchParameters(command, query, currentUserId, isAdmin, now);
                    command.Parameters.Add("@Offset", SqlDbType.Int).Value = (query.Page - 1) * query.Limit;
                    command.Parameters.Add("@Limit", SqlDbType.Int).Value = query.Limit;
                    using (var reader = command.ExecuteReader())
                        while (reader.Read()) items.Add(MapListItem(reader));
                }
                AttachTags(connection, items);
            }

            return new PagedResponseDto<RestaurantListItemDto>
            {
                Data = items, Total = total, Page = query.Page, Limit = query.Limit
            };
        }

        public static RestaurantDetailDto GetById(int id, int? currentUserId, bool isAdmin)
        {
            string visibility = VisibilityWhere();
            DateTime now = VietnamNow();
            using (var connection = OpenConnection())
            {
                string sql = BuildRestaurantSelect("CAST(NULL AS float)", OpenNowExpression()) +
                    " WHERE r.RestaurantId=@Id AND " + visibility;
                RestaurantDetailDto result = null;
                using (var command = new SqlCommand(sql, connection))
                {
                    command.Parameters.Add("@Id", SqlDbType.Int).Value = id;
                    AddVisibilityParameters(command, currentUserId, isAdmin);
                    command.Parameters.Add("@NowTime", SqlDbType.Time).Value = now.TimeOfDay;
                    using (var reader = command.ExecuteReader())
                        if (reader.Read()) result = MapDetail(reader);
                }
                if (result != null)
                {
                    AttachTags(connection, new List<RestaurantBaseDto> { result });
                    result.RatingBreakdown = ReadRatingBreakdown(connection, id);
                }
                return result;
            }
        }

        public static PagedResponseDto<RestaurantReviewDto> GetReviews(int restaurantId, int page, int limit)
        {
            var rows = new List<RestaurantReviewDto>();
            int total;
            using (var connection = OpenConnection())
            {
                using (var count = new SqlCommand("SELECT COUNT(1) FROM dbo.Reviews WHERE RestaurantId=@Id", connection))
                {
                    count.Parameters.Add("@Id", SqlDbType.Int).Value = restaurantId;
                    total = Convert.ToInt32(count.ExecuteScalar());
                }
                const string sql = @"
SELECT rv.ReviewId, rv.UserId, rv.RestaurantId, rv.RatingTaste, rv.RatingPrice,
       rv.RatingSpace, rv.RatingService, rv.RatingOverall, rv.Content, rv.VisitedAt, rv.CreatedAt,
       u.FullName AS AuthorName, u.Username AS AuthorUsername, u.AvatarUrl AS AuthorAvatarUrl
FROM dbo.Reviews rv
INNER JOIN dbo.Users u ON u.UserId = rv.UserId
WHERE rv.RestaurantId = @Id
ORDER BY rv.CreatedAt DESC, rv.ReviewId DESC
OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY;";
                using (var command = new SqlCommand(sql, connection))
                {
                    command.Parameters.Add("@Id", SqlDbType.Int).Value = restaurantId;
                    command.Parameters.Add("@Offset", SqlDbType.Int).Value = (page - 1) * limit;
                    command.Parameters.Add("@Limit", SqlDbType.Int).Value = limit;
                    using (var reader = command.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            rows.Add(new RestaurantReviewDto
                            {
                                ReviewId = reader.GetInt32(reader.GetOrdinal("ReviewId")),
                                UserId = reader.GetInt32(reader.GetOrdinal("UserId")),
                                RestaurantId = reader.GetInt32(reader.GetOrdinal("RestaurantId")),
                                RatingTaste = ReadDouble(reader, "RatingTaste"),
                                RatingPrice = ReadDouble(reader, "RatingPrice"),
                                RatingSpace = ReadDouble(reader, "RatingSpace"),
                                RatingService = ReadDouble(reader, "RatingService"),
                                RatingOverall = ReadDouble(reader, "RatingOverall"),
                                Content = ReadString(reader, "Content"),
                                VisitedAt = ReadDate(reader, "VisitedAt"),
                                CreatedAt = ReadDate(reader, "CreatedAt"),
                                Author = new ReviewAuthorDto
                                {
                                    UserId = reader.GetInt32(reader.GetOrdinal("UserId")),
                                    Name = ReadString(reader, "AuthorName"),
                                    Username = ReadString(reader, "AuthorUsername"),
                                    AvatarUrl = ReadString(reader, "AuthorAvatarUrl")
                                }
                            });
                        }
                    }
                }
            }
            return new PagedResponseDto<RestaurantReviewDto> { Data = rows, Total = total, Page = page, Limit = limit };
        }

        /// <summary>Trung bình 4 tiêu chí từ Reviews. Trả null khi quán chưa có đánh giá (không bịa số 0).</summary>
        private static RatingBreakdownDto ReadRatingBreakdown(SqlConnection connection, int restaurantId)
        {
            const string sql = @"
SELECT COUNT(1) AS Cnt,
       AVG(CAST(RatingTaste AS float)) AS Taste, AVG(CAST(RatingPrice AS float)) AS Price,
       AVG(CAST(RatingSpace AS float)) AS Space, AVG(CAST(RatingService AS float)) AS Service,
       AVG(CAST(RatingOverall AS float)) AS Overall
FROM dbo.Reviews WHERE RestaurantId=@Id;";
            using (var command = new SqlCommand(sql, connection))
            {
                command.Parameters.Add("@Id", SqlDbType.Int).Value = restaurantId;
                using (var reader = command.ExecuteReader())
                {
                    if (!reader.Read() || Convert.ToInt32(reader["Cnt"]) == 0) return null;
                    return new RatingBreakdownDto
                    {
                        Taste = ReadNullableDouble(reader, "Taste"), Price = ReadNullableDouble(reader, "Price"),
                        Space = ReadNullableDouble(reader, "Space"), Service = ReadNullableDouble(reader, "Service"),
                        Overall = ReadNullableDouble(reader, "Overall")
                    };
                }
            }
        }

        /// <summary>Nhiều bài Posts type=review của một nhà hàng, kèm ảnh (PostImages theo DisplayOrder) và tác giả.</summary>
        public static PagedResponseDto<RestaurantReviewPostDto> GetReviewPosts(int restaurantId, int page, int limit)
        {
            var rows = new List<RestaurantReviewPostDto>();
            int total;
            using (var connection = OpenConnection())
            {
                using (var count = new SqlCommand("SELECT COUNT(1) FROM dbo.Posts WHERE PostType=N'review' AND RestaurantId=@Id", connection))
                {
                    count.Parameters.Add("@Id", SqlDbType.Int).Value = restaurantId;
                    total = Convert.ToInt32(count.ExecuteScalar());
                }
                const string sql = @"
SELECT p.PostId, p.Title, p.Content, p.CreatedAt, ISNULL(p.LikesCount,0) AS LikesCount, ISNULL(p.CommentsCount,0) AS CommentsCount,
       u.UserId AS AuthorId, u.FullName AS AuthorName, u.Username AS AuthorUsername, u.AvatarUrl AS AuthorAvatarUrl,
       rv.RatingTaste, rv.RatingPrice, rv.RatingSpace, rv.RatingService, rv.RatingOverall
FROM dbo.Posts p
INNER JOIN dbo.Users u ON u.UserId = p.UserId
LEFT JOIN dbo.Reviews rv ON rv.UserId = p.UserId AND rv.RestaurantId = p.RestaurantId
WHERE p.PostType = N'review' AND p.RestaurantId = @Id
ORDER BY p.CreatedAt DESC, p.PostId DESC
OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY;";
                using (var command = new SqlCommand(sql, connection))
                {
                    command.Parameters.Add("@Id", SqlDbType.Int).Value = restaurantId;
                    command.Parameters.Add("@Offset", SqlDbType.Int).Value = (page - 1) * limit;
                    command.Parameters.Add("@Limit", SqlDbType.Int).Value = limit;
                    using (var reader = command.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            bool hasScores = !reader.IsDBNull(reader.GetOrdinal("RatingOverall"));
                            rows.Add(new RestaurantReviewPostDto
                            {
                                PostId = reader.GetInt32(reader.GetOrdinal("PostId")),
                                Title = ReadString(reader, "Title"),
                                Content = ReadString(reader, "Content"),
                                CreatedAt = ReadDate(reader, "CreatedAt"),
                                LikesCount = Convert.ToInt32(reader["LikesCount"]),
                                CommentsCount = Convert.ToInt32(reader["CommentsCount"]),
                                Author = new ReviewAuthorDto
                                {
                                    UserId = reader.GetInt32(reader.GetOrdinal("AuthorId")),
                                    Name = ReadString(reader, "AuthorName"),
                                    Username = ReadString(reader, "AuthorUsername"),
                                    AvatarUrl = ReadString(reader, "AuthorAvatarUrl")
                                },
                                Ratings = hasScores ? new RatingBreakdownDto
                                {
                                    Taste = ReadNullableDouble(reader, "RatingTaste"), Price = ReadNullableDouble(reader, "RatingPrice"),
                                    Space = ReadNullableDouble(reader, "RatingSpace"), Service = ReadNullableDouble(reader, "RatingService"),
                                    Overall = ReadNullableDouble(reader, "RatingOverall")
                                } : null
                            });
                        }
                    }
                }
                AttachPostImages(connection, rows);
            }
            return new PagedResponseDto<RestaurantReviewPostDto> { Data = rows, Total = total, Page = page, Limit = limit };
        }

        private static void AttachPostImages(SqlConnection connection, IList<RestaurantReviewPostDto> posts)
        {
            if (posts == null || posts.Count == 0) return;
            var ids = posts.Select(x => x.PostId).Distinct().ToList();
            var names = new List<string>();
            for (int i = 0; i < ids.Count; i++) names.Add("@P" + i);
            string sql = "SELECT PostId, ImageUrl FROM dbo.PostImages WHERE PostId IN (" + string.Join(",", names) +
                         ") ORDER BY PostId, ISNULL(DisplayOrder,0), ImageId";
            var map = new Dictionary<int, List<ReviewPostImageDto>>();
            using (var command = new SqlCommand(sql, connection))
            {
                for (int i = 0; i < ids.Count; i++) command.Parameters.Add(names[i], SqlDbType.Int).Value = ids[i];
                using (var reader = command.ExecuteReader())
                {
                    while (reader.Read())
                    {
                        if (reader.IsDBNull(1)) continue;
                        int postId = reader.GetInt32(0);
                        if (!map.ContainsKey(postId)) map[postId] = new List<ReviewPostImageDto>();
                        map[postId].Add(new ReviewPostImageDto { Url = reader.GetString(1) });
                    }
                }
            }
            foreach (var post in posts)
                post.Images = map.ContainsKey(post.PostId) ? map[post.PostId] : new List<ReviewPostImageDto>();
        }

        /// <summary>Danh sách loại ẩm thực của các quán công khai (active + approved), kèm số quán thật.</summary>
        public static List<CuisineCountDto> GetCuisines(int limit)
        {
            const string sql = @"
SELECT TOP (@Limit) LTRIM(RTRIM(r.Cuisine)) AS Cuisine, COUNT(1) AS RestaurantCount
FROM dbo.Restaurants r
WHERE r.ApprovalStatus = N'approved' AND r.IsActive = 1 AND r.Cuisine IS NOT NULL AND LTRIM(RTRIM(r.Cuisine)) <> N''
GROUP BY LTRIM(RTRIM(r.Cuisine))
ORDER BY COUNT(1) DESC, LTRIM(RTRIM(r.Cuisine)) ASC;";
            var list = new List<CuisineCountDto>();
            using (var connection = OpenConnection())
            using (var command = new SqlCommand(sql, connection))
            {
                command.Parameters.Add("@Limit", SqlDbType.Int).Value = limit;
                using (var reader = command.ExecuteReader())
                    while (reader.Read())
                        list.Add(new CuisineCountDto { Cuisine = reader.GetString(0), RestaurantCount = Convert.ToInt32(reader[1]) });
            }
            return list;
        }

        public static List<RestaurantListItemDto> GetNearby(double lat, double lng, double radiusKm, int limit, int? currentUserId, bool isAdmin)
        {
            DateTime now = VietnamNow();
            string distance = DistanceExpression();
            using (var connection = OpenConnection())
            {
                string sql = BuildRestaurantSelect(distance, OpenNowExpression()) +
                    " WHERE " + VisibilityWhere() + " AND " + distance + " <= @Radius " +
                    " ORDER BY " + distance + " ASC, r.RestaurantId DESC OFFSET 0 ROWS FETCH NEXT @Limit ROWS ONLY";
                var items = new List<RestaurantListItemDto>();
                using (var command = new SqlCommand(sql, connection))
                {
                    AddVisibilityParameters(command, currentUserId, isAdmin);
                    command.Parameters.Add("@Lat", SqlDbType.Float).Value = lat;
                    command.Parameters.Add("@Lng", SqlDbType.Float).Value = lng;
                    command.Parameters.Add("@HasOrigin", SqlDbType.Bit).Value = true;
                    command.Parameters.Add("@Radius", SqlDbType.Float).Value = radiusKm;
                    command.Parameters.Add("@Limit", SqlDbType.Int).Value = limit;
                    command.Parameters.Add("@NowTime", SqlDbType.Time).Value = now.TimeOfDay;
                    using (var reader = command.ExecuteReader())
                        while (reader.Read()) items.Add(MapListItem(reader));
                }
                AttachTags(connection, items);
                return items;
            }
        }

        public static List<RestaurantListItemDto> GetFeatured(double? lat, double? lng, int limit, int? currentUserId, bool isAdmin)
        {
            DateTime now = VietnamNow();
            bool hasOrigin = lat.HasValue && lng.HasValue;
            string distance = DistanceExpression();
            string order = hasOrigin
                ? "CASE WHEN r.Latitude IS NULL OR r.Longitude IS NULL OR r.Latitude < -90 OR r.Latitude > 90 OR r.Longitude < -180 OR r.Longitude > 180 THEN 1 ELSE 0 END ASC, " + distance + " ASC, ISNULL(r.AvgRating,0) DESC, r.RestaurantId DESC"
                : "ISNULL(r.AvgRating,0) DESC, ISNULL(r.ReviewCount,0) DESC, r.RestaurantId DESC";
            using (var connection = OpenConnection())
            {
                string sql = BuildRestaurantSelect(distance, OpenNowExpression()) +
                    " WHERE " + VisibilityWhere() + " ORDER BY " + order + " OFFSET 0 ROWS FETCH NEXT @Limit ROWS ONLY";
                var items = new List<RestaurantListItemDto>();
                using (var command = new SqlCommand(sql, connection))
                {
                    AddVisibilityParameters(command, currentUserId, isAdmin);
                    command.Parameters.Add("@Lat", SqlDbType.Float).Value = (object)lat ?? DBNull.Value;
                    command.Parameters.Add("@Lng", SqlDbType.Float).Value = (object)lng ?? DBNull.Value;
                    command.Parameters.Add("@HasOrigin", SqlDbType.Bit).Value = hasOrigin;
                    command.Parameters.Add("@Limit", SqlDbType.Int).Value = limit;
                    command.Parameters.Add("@NowTime", SqlDbType.Time).Value = now.TimeOfDay;
                    using (var reader = command.ExecuteReader())
                        while (reader.Read()) items.Add(MapListItem(reader));
                }
                AttachTags(connection, items);
                return items;
            }
        }

        public static List<RestaurantListItemDto> GetAdminRestaurants()
        {
            var list = new List<RestaurantListItemDto>();
            DateTime now = VietnamNow();
            using (var connection = OpenConnection())
            {
                string sql = BuildRestaurantSelect("CAST(NULL AS float)", OpenNowExpression()) +
                    " ORDER BY r.CreatedAt DESC, r.RestaurantId DESC OFFSET 0 ROWS FETCH NEXT 500 ROWS ONLY";
                using (var command = new SqlCommand(sql, connection))
                {
                    command.Parameters.Add("@NowTime", SqlDbType.Time).Value = now.TimeOfDay;
                    using (var reader = command.ExecuteReader())
                        while (reader.Read()) list.Add(MapListItem(reader));
                }
                AttachTags(connection, list);
            }
            return list;
        }

        public static bool CanView(int restaurantId, int? currentUserId, bool isAdmin)
        {
            const string sql = @"SELECT COUNT(1) FROM dbo.Restaurants r
WHERE r.RestaurantId=@Id AND ((r.ApprovalStatus=N'approved' AND r.IsActive=1)
 OR (@UserId IS NOT NULL AND r.CreatedBy=@UserId) OR @IsAdmin=1);";
            using (var connection = OpenConnection())
            using (var command = new SqlCommand(sql, connection))
            {
                command.Parameters.Add("@Id", SqlDbType.Int).Value = restaurantId;
                AddVisibilityParameters(command, currentUserId, isAdmin);
                return Convert.ToInt32(command.ExecuteScalar()) > 0;
            }
        }

        public static int UpsertReview(int userId, ReviewRequest request)
        {
            using (var connection = OpenConnection())
            using (var transaction = connection.BeginTransaction(IsolationLevel.Serializable))
            {
                try
                {
                    int reviewId = UpsertReviewWithinTransaction(connection, transaction, userId, request.RestaurantId,
                        request.RatingTaste, request.RatingPrice, request.RatingSpace, request.RatingService,
                        request.Content, request.VisitedAt, out bool updated);
                    RecalculateAggregate(connection, transaction, request.RestaurantId);
                    transaction.Commit();
                    return reviewId;
                }
                catch { transaction.Rollback(); throw; }
            }
        }

        public static RestaurantSubmitResultDto SubmitReview(int userId, ReviewSubmitRequest request)
        {
            using (var connection = OpenConnection())
            using (var transaction = connection.BeginTransaction(IsolationLevel.Serializable))
            {
                try
                {
                    int restaurantId;
                    bool created = false;
                    const string findSql = @"
SELECT TOP (1) RestaurantId, CreatedBy, ApprovalStatus, IsActive
FROM dbo.Restaurants WITH (UPDLOCK, HOLDLOCK)
WHERE UPPER(LTRIM(RTRIM(Name)))=UPPER(@Name)
  AND UPPER(LTRIM(RTRIM(ISNULL(Address,N''))))=UPPER(@Address)
ORDER BY CASE WHEN ApprovalStatus=N'approved' AND IsActive=1 THEN 0 ELSE 1 END, RestaurantId;";
                    int? existingCreatedBy = null;
                    string existingStatus = null;
                    bool existingActive = false;
                    using (var command = new SqlCommand(findSql, connection, transaction))
                    {
                        command.Parameters.Add("@Name", SqlDbType.NVarChar, 200).Value = request.Name.Trim();
                        command.Parameters.Add("@Address", SqlDbType.NVarChar, 500).Value = (object)(request.Address ?? string.Empty).Trim();
                        using (var reader = command.ExecuteReader())
                        {
                            if (reader.Read())
                            {
                                restaurantId = reader.GetInt32(reader.GetOrdinal("RestaurantId"));
                                existingCreatedBy = reader.IsDBNull(reader.GetOrdinal("CreatedBy")) ? (int?)null : reader.GetInt32(reader.GetOrdinal("CreatedBy"));
                                existingStatus = reader.GetString(reader.GetOrdinal("ApprovalStatus"));
                                existingActive = reader.GetBoolean(reader.GetOrdinal("IsActive"));
                            }
                            else restaurantId = 0;
                        }
                    }

                    if (restaurantId == 0)
                    {
                        const string insertRestaurant = @"
INSERT INTO dbo.Restaurants
(Name, Address, City, District, Latitude, Longitude, Phone, OpeningHours, PriceRange, AvgRating, ReviewCount,
 Cuisine, CoverImageUrl, OpenTime, CloseTime, PriceMin, PriceMax, IsActive, ApprovalStatus, CreatedBy, CreatedAt)
VALUES (@Name,@Address,@City,@District,@Latitude,@Longitude,@Phone,@OpeningHours,@PriceRange,0,0,
 @Cuisine,@CoverImageUrl,@OpenTime,@CloseTime,@PriceMin,@PriceMax,1,N'approved',@CreatedBy,GETUTCDATE());
SELECT CAST(SCOPE_IDENTITY() AS INT);";
                        using (var command = new SqlCommand(insertRestaurant, connection, transaction))
                        {
                            AddRestaurantSubmitParameters(command, request, userId);
                            restaurantId = Convert.ToInt32(command.ExecuteScalar());
                        }
                        created = true;
                    }
                    else
                    {
                        bool isOwner = existingCreatedBy.HasValue && existingCreatedBy.Value == userId;
                        if (existingStatus != "approved" || !existingActive)
                        {
                            if (!isOwner)
                                throw new RestaurantVisibilityException("Nhà hàng này hiện không công khai nên bạn chưa thể đánh giá.");
                        }
                    }

                    bool reviewUpdated;
                    int reviewId = UpsertReviewWithinTransaction(connection, transaction, userId, restaurantId,
                        request.RatingTaste, request.RatingPrice, request.RatingSpace, request.RatingService,
                        request.Content, request.VisitedAt, out reviewUpdated);
                    RecalculateAggregate(connection, transaction, restaurantId);

                    double avgRating;
                    int reviewCount;
                    string approvalStatus;
                    using (var command = new SqlCommand("SELECT AvgRating, ReviewCount, ApprovalStatus FROM dbo.Restaurants WHERE RestaurantId=@Id", connection, transaction))
                    {
                        command.Parameters.Add("@Id", SqlDbType.Int).Value = restaurantId;
                        using (var reader = command.ExecuteReader())
                        {
                            reader.Read();
                            avgRating = ReadDouble(reader, "AvgRating");
                            reviewCount = reader.GetInt32(reader.GetOrdinal("ReviewCount"));
                            approvalStatus = reader.GetString(reader.GetOrdinal("ApprovalStatus"));
                        }
                    }
                    transaction.Commit();
                    return new RestaurantSubmitResultDto
                    {
                        RestaurantId = restaurantId, ReviewId = reviewId, RestaurantCreated = created,
                        ReviewUpdated = reviewUpdated, AvgRating = avgRating, ReviewCount = reviewCount,
                        ApprovalStatus = approvalStatus
                    };
                }
                catch
                {
                    transaction.Rollback();
                    throw;
                }
            }
        }

        public static RestaurantDetailDto AdminAdd(RestaurantAdminRequest request, int? createdBy)
        {
            int id;
            using (var connection = OpenConnection())
            using (var transaction = connection.BeginTransaction())
            {
                try
                {
                    const string sql = @"
INSERT INTO dbo.Restaurants
(Name,Address,City,District,Latitude,Longitude,Phone,OpeningHours,PriceRange,AvgRating,ReviewCount,
 Cuisine,CoverImageUrl,OpenTime,CloseTime,PriceMin,PriceMax,IsActive,ApprovalStatus,CreatedBy,CreatedAt)
VALUES (@Name,@Address,@City,@District,@Latitude,@Longitude,@Phone,@OpeningHours,@PriceRange,0,0,
 @Cuisine,@CoverImageUrl,@OpenTime,@CloseTime,@PriceMin,@PriceMax,@IsActive,N'approved',@CreatedBy,GETUTCDATE());
SELECT CAST(SCOPE_IDENTITY() AS INT);";
                    using (var command = new SqlCommand(sql, connection, transaction))
                    {
                        AddAdminParameters(command, request, createdBy);
                        id = Convert.ToInt32(command.ExecuteScalar());
                    }
                    SaveTags(connection, transaction, id, request.Tags);
                    transaction.Commit();
                }
                catch { if (transaction.Connection != null) transaction.Rollback(); throw; }
            }
            return GetById(id, createdBy, true);
        }

        public static bool AdminUpdate(int id, RestaurantAdminRequest request)
        {
            using (var connection = OpenConnection())
            using (var transaction = connection.BeginTransaction())
            {
                try
                {
                    const string sql = @"
UPDATE dbo.Restaurants SET Name=@Name, Address=@Address, City=@City, District=@District,
 Latitude=@Latitude, Longitude=@Longitude, Phone=@Phone, OpeningHours=@OpeningHours,
 PriceRange=@PriceRange, Cuisine=@Cuisine, CoverImageUrl=@CoverImageUrl, OpenTime=@OpenTime,
 CloseTime=@CloseTime, PriceMin=@PriceMin, PriceMax=@PriceMax, IsActive=@IsActive
WHERE RestaurantId=@Id;";
                    int changed;
                    using (var command = new SqlCommand(sql, connection, transaction))
                    {
                        AddAdminParameters(command, request, null);
                        command.Parameters.Add("@Id", SqlDbType.Int).Value = id;
                        changed = command.ExecuteNonQuery();
                    }
                    if (changed == 0) { transaction.Rollback(); return false; }
                    SaveTags(connection, transaction, id, request.Tags);
                    transaction.Commit();
                    return true;
                }
                catch { transaction.Rollback(); throw; }
            }
        }

        public static bool SetApproval(int id, string status)
        {
            const string sql = @"UPDATE dbo.Restaurants SET ApprovalStatus=@Status, IsActive=CASE WHEN @Status=N'approved' THEN 1 ELSE 0 END WHERE RestaurantId=@Id;";
            using (var connection = OpenConnection())
            using (var command = new SqlCommand(sql, connection))
            {
                command.Parameters.Add("@Status", SqlDbType.NVarChar, 20).Value = status;
                command.Parameters.Add("@Id", SqlDbType.Int).Value = id;
                return command.ExecuteNonQuery() > 0;
            }
        }

        public static bool AdminDelete(int id)
        {
            using (var connection = OpenConnection())
            using (var transaction = connection.BeginTransaction())
            {
                try
                {
                    using (var cmd = new SqlCommand("DELETE FROM dbo.Reviews WHERE RestaurantId=@Id; DELETE FROM dbo.RestaurantTags WHERE RestaurantId=@Id; DELETE FROM dbo.Restaurants WHERE RestaurantId=@Id;", connection, transaction))
                    {
                        cmd.Parameters.Add("@Id", SqlDbType.Int).Value = id;
                        int affected = cmd.ExecuteNonQuery();
                        transaction.Commit();
                        return affected > 0;
                    }
                }
                catch { transaction.Rollback(); throw; }
            }
        }

        private static int UpsertReviewWithinTransaction(SqlConnection connection, SqlTransaction transaction, int userId,
            int restaurantId, double taste, double price, double space, double service, string content,
            DateTime? visitedAt, out bool updated)
        {
            int reviewId = 0;
            const string find = "SELECT ReviewId FROM dbo.Reviews WITH (UPDLOCK, HOLDLOCK) WHERE UserId=@UserId AND RestaurantId=@RestaurantId;";
            using (var command = new SqlCommand(find, connection, transaction))
            {
                command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
                command.Parameters.Add("@RestaurantId", SqlDbType.Int).Value = restaurantId;
                var value = command.ExecuteScalar();
                if (value != null && value != DBNull.Value) reviewId = Convert.ToInt32(value);
            }
            double overall = (taste + price + space + service) / 4.0;
            if (reviewId > 0)
            {
                const string update = @"UPDATE dbo.Reviews SET RatingTaste=@Taste, RatingPrice=@Price, RatingSpace=@Space,
RatingService=@Service, RatingOverall=@Overall, Content=@Content, VisitedAt=@VisitedAt, CreatedAt=GETUTCDATE()
WHERE ReviewId=@ReviewId;";
                using (var command = new SqlCommand(update, connection, transaction))
                {
                    AddReviewParameters(command, userId, restaurantId, taste, price, space, service, overall, content, visitedAt);
                    command.Parameters.Add("@ReviewId", SqlDbType.Int).Value = reviewId;
                    command.ExecuteNonQuery();
                }
                updated = true;
            }
            else
            {
                const string insert = @"INSERT INTO dbo.Reviews (UserId,RestaurantId,RatingTaste,RatingPrice,RatingSpace,RatingService,RatingOverall,Content,VisitedAt,CreatedAt)
VALUES (@UserId,@RestaurantId,@Taste,@Price,@Space,@Service,@Overall,@Content,@VisitedAt,GETUTCDATE()); SELECT CAST(SCOPE_IDENTITY() AS INT);";
                using (var command = new SqlCommand(insert, connection, transaction))
                {
                    AddReviewParameters(command, userId, restaurantId, taste, price, space, service, overall, content, visitedAt);
                    reviewId = Convert.ToInt32(command.ExecuteScalar());
                }
                updated = false;
            }
            return reviewId;
        }

        private static void RecalculateAggregate(SqlConnection connection, SqlTransaction transaction, int restaurantId)
        {
            const string sql = @"UPDATE dbo.Restaurants SET
ReviewCount=(SELECT COUNT(1) FROM dbo.Reviews WHERE RestaurantId=@Id),
AvgRating=ISNULL((SELECT AVG(CAST(RatingOverall AS float)) FROM dbo.Reviews WHERE RestaurantId=@Id),0)
WHERE RestaurantId=@Id;";
            using (var command = new SqlCommand(sql, connection, transaction))
            {
                command.Parameters.Add("@Id", SqlDbType.Int).Value = restaurantId;
                if (command.ExecuteNonQuery() == 0) throw new InvalidOperationException("Không tìm thấy nhà hàng để cập nhật thống kê đánh giá.");
            }
        }

        private static void AddReviewParameters(SqlCommand command, int userId, int restaurantId, double taste, double price, double space, double service, double overall, string content, DateTime? visitedAt)
        {
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
            command.Parameters.Add("@RestaurantId", SqlDbType.Int).Value = restaurantId;
            command.Parameters.Add("@Taste", SqlDbType.Float).Value = taste;
            command.Parameters.Add("@Price", SqlDbType.Float).Value = price;
            command.Parameters.Add("@Space", SqlDbType.Float).Value = space;
            command.Parameters.Add("@Service", SqlDbType.Float).Value = service;
            command.Parameters.Add("@Overall", SqlDbType.Float).Value = overall;
            command.Parameters.Add("@Content", SqlDbType.NVarChar, -1).Value = (object)content ?? DBNull.Value;
            command.Parameters.Add("@VisitedAt", SqlDbType.Date).Value = (object)visitedAt ?? DBNull.Value;
        }

        private static void AddRestaurantSubmitParameters(SqlCommand command, ReviewSubmitRequest r, int userId)
        {
            command.Parameters.Add("@Name", SqlDbType.NVarChar, 200).Value = r.Name.Trim();
            command.Parameters.Add("@Address", SqlDbType.NVarChar, 500).Value = (object)(r.Address ?? string.Empty).Trim();
            command.Parameters.Add("@City", SqlDbType.NVarChar, 100).Value = DbValue(r.City);
            command.Parameters.Add("@District", SqlDbType.NVarChar, 100).Value = DbValue(r.District);
            command.Parameters.Add("@Latitude", SqlDbType.Float).Value = (object)r.Latitude ?? DBNull.Value;
            command.Parameters.Add("@Longitude", SqlDbType.Float).Value = (object)r.Longitude ?? DBNull.Value;
            command.Parameters.Add("@Phone", SqlDbType.NVarChar, 20).Value = DbValue(r.Phone);
            command.Parameters.Add("@OpeningHours", SqlDbType.NVarChar, 200).Value = DbValue(r.OpeningHours);
            command.Parameters.Add("@PriceRange", SqlDbType.NVarChar, 50).Value = DbValue(r.PriceRange);
            command.Parameters.Add("@Cuisine", SqlDbType.NVarChar, 50).Value = DbValue(r.Cuisine);
            command.Parameters.Add("@CoverImageUrl", SqlDbType.NVarChar, 300).Value = DbValue(r.CoverImageUrl);
            command.Parameters.Add("@OpenTime", SqlDbType.Time).Value = (object)r.OpenTime ?? DBNull.Value;
            command.Parameters.Add("@CloseTime", SqlDbType.Time).Value = (object)r.CloseTime ?? DBNull.Value;
            command.Parameters.Add("@PriceMin", SqlDbType.Int).Value = (object)r.PriceMin ?? DBNull.Value;
            command.Parameters.Add("@PriceMax", SqlDbType.Int).Value = (object)r.PriceMax ?? DBNull.Value;
            command.Parameters.Add("@CreatedBy", SqlDbType.Int).Value = userId;
        }

        private static void AddAdminParameters(SqlCommand command, RestaurantAdminRequest r, int? createdBy)
        {
            command.Parameters.Add("@Name", SqlDbType.NVarChar, 200).Value = r.Name.Trim();
            command.Parameters.Add("@Address", SqlDbType.NVarChar, 500).Value = DbValue(r.Address);
            command.Parameters.Add("@City", SqlDbType.NVarChar, 100).Value = DbValue(r.City);
            command.Parameters.Add("@District", SqlDbType.NVarChar, 100).Value = DbValue(r.District);
            command.Parameters.Add("@Latitude", SqlDbType.Float).Value = r.Latitude.Value;
            command.Parameters.Add("@Longitude", SqlDbType.Float).Value = r.Longitude.Value;
            command.Parameters.Add("@Phone", SqlDbType.NVarChar, 20).Value = DbValue(r.Phone);
            command.Parameters.Add("@OpeningHours", SqlDbType.NVarChar, 200).Value = DbValue(r.OpeningHours);
            command.Parameters.Add("@PriceRange", SqlDbType.NVarChar, 50).Value = DbValue(r.PriceRange);
            command.Parameters.Add("@Cuisine", SqlDbType.NVarChar, 50).Value = DbValue(r.Cuisine);
            command.Parameters.Add("@CoverImageUrl", SqlDbType.NVarChar, 300).Value = DbValue(r.CoverImageUrl);
            command.Parameters.Add("@OpenTime", SqlDbType.Time).Value = (object)r.OpenTime ?? DBNull.Value;
            command.Parameters.Add("@CloseTime", SqlDbType.Time).Value = (object)r.CloseTime ?? DBNull.Value;
            command.Parameters.Add("@PriceMin", SqlDbType.Int).Value = (object)r.PriceMin ?? DBNull.Value;
            command.Parameters.Add("@PriceMax", SqlDbType.Int).Value = (object)r.PriceMax ?? DBNull.Value;
            command.Parameters.Add("@IsActive", SqlDbType.Bit).Value = r.IsActive;
            if (command.CommandText.IndexOf("@CreatedBy", StringComparison.Ordinal) >= 0)
                command.Parameters.Add("@CreatedBy", SqlDbType.Int).Value = (object)createdBy ?? DBNull.Value;
        }

        private static void SaveTags(SqlConnection connection, SqlTransaction transaction, int restaurantId, IEnumerable<string> tags)
        {
            using (var command = new SqlCommand("DELETE FROM dbo.RestaurantTags WHERE RestaurantId=@Id", connection, transaction))
            {
                command.Parameters.Add("@Id", SqlDbType.Int).Value = restaurantId;
                command.ExecuteNonQuery();
            }
            if (tags == null) return;
            var distinct = tags.Select(t => (t ?? string.Empty).Trim()).Where(t => t.Length > 0).Distinct(StringComparer.OrdinalIgnoreCase).Take(20);
            foreach (string tag in distinct)
            {
                if (tag.Length > 50) throw new ArgumentException("Mỗi tag tối đa 50 ký tự.");
                using (var command = new SqlCommand("INSERT INTO dbo.RestaurantTags (RestaurantId, Tag) VALUES (@Id,@Tag)", connection, transaction))
                {
                    command.Parameters.Add("@Id", SqlDbType.Int).Value = restaurantId;
                    command.Parameters.Add("@Tag", SqlDbType.NVarChar, 50).Value = tag;
                    command.ExecuteNonQuery();
                }
            }
        }

        private static void AttachTags<T>(SqlConnection connection, IList<T> items) where T : RestaurantBaseDto
        {
            if (items == null || items.Count == 0) return;
            var ids = items.Select(x => x.RestaurantId).Distinct().ToList();
            var names = new List<string>();
            for (int i = 0; i < ids.Count; i++) names.Add("@Id" + i);
            string sql = "SELECT RestaurantId, Tag FROM dbo.RestaurantTags WHERE RestaurantId IN (" + string.Join(",", names) + ") ORDER BY Tag";
            using (var command = new SqlCommand(sql, connection))
            {
                for (int i = 0; i < ids.Count; i++) command.Parameters.Add(names[i], SqlDbType.Int).Value = ids[i];
                var map = new Dictionary<int, List<string>>();
                using (var reader = command.ExecuteReader())
                {
                    while (reader.Read())
                    {
                        int id = reader.GetInt32(0);
                        if (!map.ContainsKey(id)) map[id] = new List<string>();
                        map[id].Add(reader.GetString(1));
                    }
                }
                foreach (var item in items) item.Tags = map.ContainsKey(item.RestaurantId) ? map[item.RestaurantId] : new List<string>();
            }
        }

        private static string BuildSearchWhere()
        {
            return VisibilityWhere() + @"
 AND (@Q IS NULL OR r.Name LIKE @Q OR ISNULL(r.Address,N'') LIKE @Q OR ISNULL(r.City,N'') LIKE @Q OR ISNULL(r.District,N'') LIKE @Q)
 AND (@Cuisine IS NULL OR r.Cuisine = @Cuisine)
 AND (@Tag IS NULL OR EXISTS (SELECT 1 FROM dbo.RestaurantTags rt WHERE rt.RestaurantId=r.RestaurantId AND rt.Tag=@Tag))
 AND (@MinRating IS NULL OR ISNULL(r.AvgRating,0) >= @MinRating)
 AND (@MaxPrice IS NULL OR COALESCE(r.PriceMax,
      CASE WHEN r.PriceRange LIKE N'%1000k%' THEN 1000000
           WHEN r.PriceRange LIKE N'%500k%' THEN 500000
           WHEN r.PriceRange LIKE N'%400k%' THEN 400000
           WHEN r.PriceRange LIKE N'%300k%' THEN 300000
           WHEN r.PriceRange LIKE N'%250k%' THEN 250000
           WHEN r.PriceRange LIKE N'%200k%' THEN 200000
           WHEN r.PriceRange LIKE N'%150k%' THEN 150000
           WHEN r.PriceRange LIKE N'%100k%' THEN 100000
           WHEN r.PriceRange LIKE N'%80k%' THEN 80000
           WHEN r.PriceRange LIKE N'%70k%' THEN 70000
           WHEN r.PriceRange LIKE N'%60k%' THEN 60000
           WHEN r.PriceRange LIKE N'%50k%' THEN 50000
           WHEN r.PriceRange LIKE N'%40k%' THEN 40000
           WHEN r.PriceRange LIKE N'%30k%' THEN 30000
           WHEN r.PriceRange LIKE N'%20k%' THEN 20000
           WHEN r.PriceRange LIKE N'%10k%' THEN 10000 ELSE NULL END) <= @MaxPrice)
 AND (@OpenNow IS NULL OR (CASE WHEN r.OpenTime IS NULL OR r.CloseTime IS NULL THEN 0
      WHEN r.OpenTime=r.CloseTime THEN 1
      WHEN r.OpenTime<r.CloseTime AND @NowTime>=r.OpenTime AND @NowTime<r.CloseTime THEN 1
      WHEN r.OpenTime>r.CloseTime AND (@NowTime>=r.OpenTime OR @NowTime<r.CloseTime) THEN 1 ELSE 0 END) = CASE WHEN @OpenNow=1 THEN 1 ELSE 0 END)";
        }

        private static string VisibilityWhere()
        {
            return "((r.ApprovalStatus=N'approved' AND r.IsActive=1) OR (@UserId IS NOT NULL AND r.CreatedBy=@UserId) OR @IsAdmin=1)";
        }

        private static string BuildRestaurantSelect(string distanceExpression, string openExpression)
        {
            return @"SELECT r.RestaurantId, r.Name, r.Address, r.City, r.District, r.Latitude, r.Longitude,
 r.Phone, r.OpeningHours, r.OpenTime, r.CloseTime, r.Cuisine, r.CoverImageUrl, r.PriceRange,
 r.PriceMin, r.PriceMax, ISNULL(r.AvgRating,0) AS AvgRating, ISNULL(r.ReviewCount,0) AS ReviewCount,
 r.IsActive, r.ApprovalStatus, r.CreatedAt, " + distanceExpression + " AS DistanceKm, " + openExpression + " AS IsOpenNow FROM dbo.Restaurants r";
        }

        private static string DistanceExpression()
        {
            const string angle = "(COS(RADIANS(@Lat)) * COS(RADIANS(r.Latitude)) * COS(RADIANS(r.Longitude) - RADIANS(@Lng)) + SIN(RADIANS(@Lat)) * SIN(RADIANS(r.Latitude)))";
            return "CASE WHEN @HasOrigin=1 AND r.Latitude BETWEEN -90 AND 90 AND r.Longitude BETWEEN -180 AND 180 THEN 6371.0 * ACOS(CASE WHEN " + angle + " > 1 THEN 1 WHEN " + angle + " < -1 THEN -1 ELSE " + angle + " END) ELSE CAST(NULL AS float) END";
        }

        private static string OpenNowExpression()
        {
            return @"CAST(CASE WHEN r.OpenTime IS NULL OR r.CloseTime IS NULL THEN 0
 WHEN r.OpenTime=r.CloseTime THEN 1
 WHEN r.OpenTime<r.CloseTime AND @NowTime>=r.OpenTime AND @NowTime<r.CloseTime THEN 1
 WHEN r.OpenTime>r.CloseTime AND (@NowTime>=r.OpenTime OR @NowTime<r.CloseTime) THEN 1 ELSE 0 END AS bit)";
        }

        private static void AddSearchParameters(SqlCommand command, RestaurantSearchQuery query, int? currentUserId, bool isAdmin, DateTime now)
        {
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = (object)currentUserId ?? DBNull.Value;
            command.Parameters.Add("@IsAdmin", SqlDbType.Bit).Value = isAdmin;
            command.Parameters.Add("@Q", SqlDbType.NVarChar, 500).Value = string.IsNullOrWhiteSpace(query.Q) ? (object)DBNull.Value : "%" + query.Q.Trim() + "%";
            command.Parameters.Add("@Cuisine", SqlDbType.NVarChar, 50).Value = string.IsNullOrWhiteSpace(query.Cuisine) ? (object)DBNull.Value : query.Cuisine.Trim();
            command.Parameters.Add("@Tag", SqlDbType.NVarChar, 50).Value = string.IsNullOrWhiteSpace(query.Tag) ? (object)DBNull.Value : query.Tag.Trim();
            command.Parameters.Add("@MinRating", SqlDbType.Float).Value = (object)query.MinRating ?? DBNull.Value;
            command.Parameters.Add("@MaxPrice", SqlDbType.Int).Value = (object)query.MaxPrice ?? DBNull.Value;
            command.Parameters.Add("@OpenNow", SqlDbType.Bit).Value = (object)query.OpenNow ?? DBNull.Value;
            command.Parameters.Add("@Lat", SqlDbType.Float).Value = (object)query.Latitude ?? DBNull.Value;
            command.Parameters.Add("@Lng", SqlDbType.Float).Value = (object)query.Longitude ?? DBNull.Value;
            command.Parameters.Add("@HasOrigin", SqlDbType.Bit).Value = query.Latitude.HasValue && query.Longitude.HasValue;
            command.Parameters.Add("@NowTime", SqlDbType.Time).Value = now.TimeOfDay;
        }

        private static void AddVisibilityParameters(SqlCommand command, int? currentUserId, bool isAdmin)
        {
            command.Parameters.Add("@UserId", SqlDbType.Int).Value = (object)currentUserId ?? DBNull.Value;
            command.Parameters.Add("@IsAdmin", SqlDbType.Bit).Value = isAdmin;
        }

        private static RestaurantListItemDto MapListItem(SqlDataReader reader)
        {
            var dto = new RestaurantListItemDto();
            MapBase(reader, dto);
            return dto;
        }

        private static RestaurantDetailDto MapDetail(SqlDataReader reader)
        {
            var dto = new RestaurantDetailDto();
            MapBase(reader, dto);
            return dto;
        }

        private static void MapBase(SqlDataReader r, RestaurantBaseDto dto)
        {
            dto.RestaurantId = r.GetInt32(r.GetOrdinal("RestaurantId"));
            dto.Name = ReadString(r, "Name");
            dto.Address = ReadString(r, "Address");
            dto.City = ReadString(r, "City");
            dto.District = ReadString(r, "District");
            dto.Latitude = ReadNullableDouble(r, "Latitude");
            dto.Longitude = ReadNullableDouble(r, "Longitude");
            dto.Phone = ReadString(r, "Phone");
            dto.OpeningHours = ReadString(r, "OpeningHours");
            dto.OpenTime = ReadTime(r, "OpenTime");
            dto.CloseTime = ReadTime(r, "CloseTime");
            dto.Cuisine = ReadString(r, "Cuisine");
            dto.CoverImageUrl = ReadString(r, "CoverImageUrl");
            dto.PriceRange = ReadString(r, "PriceRange");
            dto.PriceMin = ReadNullableInt(r, "PriceMin");
            dto.PriceMax = ReadNullableInt(r, "PriceMax");
            dto.AvgRating = ReadDouble(r, "AvgRating");
            dto.ReviewCount = Convert.ToInt32(r["ReviewCount"]);
            dto.IsActive = Convert.ToBoolean(r["IsActive"]);
            dto.ApprovalStatus = ReadString(r, "ApprovalStatus");
            dto.CreatedAt = ReadDate(r, "CreatedAt");
            dto.DistanceKm = ReadNullableDouble(r, "DistanceKm");
            dto.IsOpenNow = !r.IsDBNull(r.GetOrdinal("IsOpenNow")) && r.GetBoolean(r.GetOrdinal("IsOpenNow"));
            dto.Tags = new List<string>();
        }

        private static object DbValue(string value) { return string.IsNullOrWhiteSpace(value) ? (object)DBNull.Value : value.Trim(); }
        private static string ReadString(SqlDataReader r, string column) { int i = r.GetOrdinal(column); return r.IsDBNull(i) ? null : Convert.ToString(r.GetValue(i)); }
        private static double ReadDouble(SqlDataReader r, string column) { int i = r.GetOrdinal(column); return r.IsDBNull(i) ? 0d : Convert.ToDouble(r.GetValue(i)); }
        private static double? ReadNullableDouble(SqlDataReader r, string column) { int i = r.GetOrdinal(column); return r.IsDBNull(i) ? (double?)null : Convert.ToDouble(r.GetValue(i)); }
        private static int? ReadNullableInt(SqlDataReader r, string column) { int i = r.GetOrdinal(column); return r.IsDBNull(i) ? (int?)null : Convert.ToInt32(r.GetValue(i)); }
        private static DateTime? ReadDate(SqlDataReader r, string column) { int i = r.GetOrdinal(column); return r.IsDBNull(i) ? (DateTime?)null : Convert.ToDateTime(r.GetValue(i)); }
        private static TimeSpan? ReadTime(SqlDataReader r, string column) { int i = r.GetOrdinal(column); return r.IsDBNull(i) ? (TimeSpan?)null : (TimeSpan)r.GetValue(i); }
    }

    public class RestaurantVisibilityException : Exception
    {
        public RestaurantVisibilityException(string message) : base(message) { }
    }
}
