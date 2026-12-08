using System;
using System.Collections.Generic;
using System.Configuration;
using System.Data;
using System.Data.SqlClient;
using FoodieProject.Models;
using Newtonsoft.Json;

namespace FoodieProject.Helpers
{
    public static class DatabaseHelper
    {
        private static readonly string ConnectionString =
            ConfigurationManager.ConnectionStrings["FoodieDB"].ConnectionString;

        private static SqlConnection GetConnection()
        {
            var conn = new SqlConnection(ConnectionString);
            conn.Open();
            return conn;
        }

        // =============================================
        //  USER
        // =============================================

        public static User GetUserByUsername(string username)
        {
            const string sql = @"
                SELECT UserId, Username, PasswordHash, Email, FullName, AvatarUrl, Bio, Location,
                       CreatedAt, ISNULL(Role,'user') AS Role
                FROM Users WHERE Username = @Username";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@Username", username);
                using (var r = cmd.ExecuteReader())
                    if (r.Read()) return MapUser(r);
            }
            return null;
        }

        public static User GetUserById(int userId)
        {
            const string sql = @"
                SELECT UserId, Username, PasswordHash, Email, FullName, AvatarUrl, Bio, Location,
                       CreatedAt, ISNULL(Role,'user') AS Role
                FROM Users WHERE UserId = @UserId";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@UserId", userId);
                using (var r = cmd.ExecuteReader())
                    if (r.Read()) return MapUser(r);
            }
            return null;
        }

        public static User GetUserByEmail(string email)
        {
            const string sql = @"
                SELECT UserId, Username, PasswordHash, Email, FullName, AvatarUrl, Bio, Location,
                       CreatedAt, ISNULL(Role,'user') AS Role
                FROM Users WHERE Email = @Email";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@Email", email);
                using (var r = cmd.ExecuteReader())
                    if (r.Read()) return MapUser(r);
            }
            return null;
        }

        public static int CreateUser(string username, string passwordHash, string email, string fullName)
        {
            const string sql = @"
                INSERT INTO Users (Username, PasswordHash, Email, FullName, CreatedAt, UpdatedAt)
                VALUES (@Username, @PasswordHash, @Email, @FullName, GETUTCDATE(), GETUTCDATE());
                SELECT CAST(SCOPE_IDENTITY() AS INT);";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@Username", username);
                cmd.Parameters.AddWithValue("@PasswordHash", passwordHash);
                cmd.Parameters.AddWithValue("@Email", email);
                cmd.Parameters.AddWithValue("@FullName", fullName);
                return (int)cmd.ExecuteScalar();
            }
        }

        public static UserProfileDto GetUserProfile(int userId)
        {
            const string sql = @"
                SELECT u.UserId, u.Username, u.Email, u.FullName, u.AvatarUrl, u.CoverUrl, u.Bio, u.Location, u.CreatedAt,
                    (SELECT COUNT(*) FROM Follows WHERE FollowingId = u.UserId) AS FollowersCount,
                    (SELECT COUNT(*) FROM Follows WHERE FollowerId  = u.UserId) AS FollowingCount,
                    (SELECT COUNT(*) FROM Posts   WHERE UserId      = u.UserId) AS PostsCount
                FROM Users u WHERE u.UserId = @UserId";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@UserId", userId);
                using (var r = cmd.ExecuteReader())
                {
                    if (r.Read())
                        return new UserProfileDto
                        {
                            UserId = r.GetInt32(r.GetOrdinal("UserId")),
                            Username = r.GetString(r.GetOrdinal("Username")),
                            Email = r.GetString(r.GetOrdinal("Email")),
                            FullName = r.GetString(r.GetOrdinal("FullName")),
                            AvatarUrl = r.IsDBNull(r.GetOrdinal("AvatarUrl")) ? null : r.GetString(r.GetOrdinal("AvatarUrl")),
                            CoverUrl = r.IsDBNull(r.GetOrdinal("CoverUrl")) ? null : r.GetString(r.GetOrdinal("CoverUrl")),
                            Bio = r.IsDBNull(r.GetOrdinal("Bio")) ? null : r.GetString(r.GetOrdinal("Bio")),
                            CreatedAt = r.GetDateTime(r.GetOrdinal("CreatedAt")),
                            FollowersCount = r.GetInt32(r.GetOrdinal("FollowersCount")),
                            FollowingCount = r.GetInt32(r.GetOrdinal("FollowingCount")),
                            PostsCount = r.GetInt32(r.GetOrdinal("PostsCount"))
                        };
                }
            }
            return null;
        }

        // =============================================
        //  FOLLOW
        // =============================================

        // Danh sách người theo dõi (followers) hoặc đang theo dõi (following) của userId.
        // viewerId = 0 nếu chưa đăng nhập.
        public static System.Collections.Generic.List<FollowUserDto> GetFollowList(int userId, int viewerId, bool followers)
        {
            string sql = @"
                SELECT TOP 200 u.UserId, u.Username, u.FullName, u.AvatarUrl, u.Bio,
                       CASE WHEN EXISTS (SELECT 1 FROM Follows v WHERE v.FollowerId = @Viewer AND v.FollowingId = u.UserId)
                            THEN 1 ELSE 0 END AS IsFollowing
                FROM Follows f
                INNER JOIN Users u ON u.UserId = " + (followers ? "f.FollowerId" : "f.FollowingId") + @"
                WHERE " + (followers ? "f.FollowingId" : "f.FollowerId") + @" = @UserId
                ORDER BY f.CreatedAt DESC, u.UserId DESC";
            var list = new System.Collections.Generic.List<FollowUserDto>();
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@UserId", userId);
                cmd.Parameters.AddWithValue("@Viewer", viewerId);
                using (var r = cmd.ExecuteReader())
                {
                    while (r.Read())
                    {
                        int id = r.GetInt32(r.GetOrdinal("UserId"));
                        list.Add(new FollowUserDto
                        {
                            UserId = id,
                            Username = r.GetString(r.GetOrdinal("Username")),
                            FullName = r.IsDBNull(r.GetOrdinal("FullName")) ? null : r.GetString(r.GetOrdinal("FullName")),
                            AvatarUrl = r.IsDBNull(r.GetOrdinal("AvatarUrl")) ? null : r.GetString(r.GetOrdinal("AvatarUrl")),
                            Bio = r.IsDBNull(r.GetOrdinal("Bio")) ? null : r.GetString(r.GetOrdinal("Bio")),
                            IsFollowing = r.GetInt32(r.GetOrdinal("IsFollowing")) == 1,
                            IsMe = viewerId > 0 && id == viewerId
                        });
                    }
                }
            }
            return list;
        }

        public static bool IsFollowing(int followerId, int followingId)
        {
            const string sql = "SELECT COUNT(1) FROM Follows WHERE FollowerId=@A AND FollowingId=@B";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@A", followerId);
                cmd.Parameters.AddWithValue("@B", followingId);
                return (int)cmd.ExecuteScalar() > 0;
            }
        }

        public static bool FollowUser(int followerId, int followingId)
        {
            const string sql = @"
                IF NOT EXISTS (SELECT 1 FROM Follows WHERE FollowerId=@A AND FollowingId=@B)
                BEGIN
                    INSERT INTO Follows (FollowerId, FollowingId) VALUES (@A, @B);
                    SELECT 1;
                END ELSE SELECT 0;";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@A", followerId);
                cmd.Parameters.AddWithValue("@B", followingId);
                return (int)cmd.ExecuteScalar() == 1;
            }
        }

        public static bool UnfollowUser(int followerId, int followingId)
        {
            const string sql = "DELETE FROM Follows WHERE FollowerId=@A AND FollowingId=@B";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@A", followerId);
                cmd.Parameters.AddWithValue("@B", followingId);
                return cmd.ExecuteNonQuery() > 0;
            }
        }

        // =============================================
        //  POSTS
        // =============================================

        public static List<PostDto> GetFeedPosts(int currentUserId, string feedType = "foryou", int limit = 20)
        {
            string sql;
            if (feedType == "following")
            {
                sql = @"
                    SELECT TOP (@Limit) p.PostId, p.UserId, p.PostType, p.Title, p.Content,
                           p.RecipeData, p.LocationName, p.LocationAddress, p.RestaurantId,
                           p.LikesCount, p.CommentsCount, p.SavesCount, p.ViewsCount, p.CreatedAt,
                           u.Username, u.FullName, u.AvatarUrl
                    FROM Posts p
                    INNER JOIN Users u ON p.UserId = u.UserId
                    INNER JOIN Follows f ON f.FollowingId = p.UserId AND f.FollowerId = @CurrentUserId
                    ORDER BY p.CreatedAt DESC";
            }
            else
            {
                sql = @"
                    SELECT TOP (@Limit) p.PostId, p.UserId, p.PostType, p.Title, p.Content,
                           p.RecipeData, p.LocationName, p.LocationAddress, p.RestaurantId,
                           p.LikesCount, p.CommentsCount, p.SavesCount, p.ViewsCount, p.CreatedAt,
                           u.Username, u.FullName, u.AvatarUrl
                    FROM Posts p
                    INNER JOIN Users u ON p.UserId = u.UserId
                    ORDER BY p.CreatedAt DESC";
            }

            var posts = new List<PostDto>();
            using (var conn = GetConnection())
            {
                using (var cmd = new SqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("@Limit", limit);
                    cmd.Parameters.AddWithValue("@CurrentUserId", currentUserId > 0 ? (object)currentUserId : DBNull.Value);
                    using (var r = cmd.ExecuteReader())
                        while (r.Read()) posts.Add(MapPostDto(r));
                }
                foreach (var post in posts)
                {
                    post.Images = GetPostImages(conn, int.Parse(post.Id));
                    if (currentUserId > 0)
                        FillInteractionState(conn, int.Parse(post.Id), currentUserId, post);
                }
            }
            return posts;
        }

        public static List<PostDto> GetPostsByUser(int userId, int currentUserId)
        {
            const string sql = @"
                SELECT p.PostId, p.UserId, p.PostType, p.Title, p.Content,
                       p.RecipeData, p.LocationName, p.LocationAddress, p.RestaurantId,
                       p.LikesCount, p.CommentsCount, p.SavesCount, p.ViewsCount, p.CreatedAt,
                       u.Username, u.FullName, u.AvatarUrl
                FROM Posts p
                INNER JOIN Users u ON p.UserId = u.UserId
                WHERE p.UserId = @UserId
                ORDER BY p.CreatedAt DESC";

            var posts = new List<PostDto>();
            using (var conn = GetConnection())
            {
                using (var cmd = new SqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("@UserId", userId);
                    using (var r = cmd.ExecuteReader())
                        while (r.Read()) posts.Add(MapPostDto(r));
                }
                foreach (var post in posts)
                {
                    post.Images = GetPostImages(conn, int.Parse(post.Id));
                    if (currentUserId > 0)
                        FillInteractionState(conn, int.Parse(post.Id), currentUserId, post);
                }
            }
            return posts;
        }

        // Xếp hạng thịnh hành: chỉ tính tương tác (like + 2*bình luận + 2*lưu) PHÁT SINH trong khoảng thời gian,
        // mỗi tương tác giảm dần theo tuổi: trọng số = w / (1 + tuổi_giờ / nửa_đời). Bài không có tương tác nào
        // trong khoảng thì không xuất hiện (không bịa thứ hạng). Đồng điểm: bài mới hơn trước.
        private const double TrendingHalfLifeHoursDay = 6.0;
        private const double TrendingHalfLifeHoursWeek = 48.0;

        public static List<PostDto> GetTrendingPosts(int currentUserId, string range, int limit, string type = null)
        {
            range = string.IsNullOrWhiteSpace(range) ? "day" : range.Trim().ToLowerInvariant();
            int days; double halfLife;
            if (range == "day") { days = 1; halfLife = TrendingHalfLifeHoursDay; }
            else if (range == "week") { days = 7; halfLife = TrendingHalfLifeHoursWeek; }
            else throw new ArgumentException("Tham số range chỉ nhận day hoặc week.");

            type = string.IsNullOrWhiteSpace(type) ? null : type.Trim().ToLowerInvariant();
            if (type != null && !FeedPostTypes.Contains(type))
                throw new ArgumentException("Tham số type không hợp lệ.");

            var sql = @"
                DECLARE @Now DATETIME2(7) = SYSUTCDATETIME();
                DECLARE @Since DATETIME2(7) = DATEADD(DAY, -@Days, @Now);
                ;WITH Act AS (
                    SELECT PostId, CreatedAt, CAST(1.0 AS FLOAT) AS W FROM Likes    WHERE CreatedAt >= @Since
                    UNION ALL
                    SELECT PostId, CreatedAt, CAST(2.0 AS FLOAT)      FROM Comments WHERE CreatedAt >= @Since
                    UNION ALL
                    SELECT PostId, CreatedAt, CAST(2.0 AS FLOAT)      FROM Saves    WHERE CreatedAt >= @Since
                ), Scored AS (
                    SELECT a.PostId, CAST(SUM(a.W / (1.0 + ag.AgeHours / @HalfLife)) AS FLOAT) AS Score
                    FROM Act a
                    CROSS APPLY (SELECT CASE WHEN DATEDIFF(MINUTE, a.CreatedAt, @Now) < 0 THEN 0.0
                                             ELSE DATEDIFF(MINUTE, a.CreatedAt, @Now) / 60.0 END AS AgeHours) ag
                    GROUP BY a.PostId
                )
                SELECT TOP (@Take) " + PostSelectColumns + @", sc.Score
                FROM Scored sc
                INNER JOIN Posts p ON p.PostId = sc.PostId
                INNER JOIN Users u ON p.UserId = u.UserId
                WHERE 1 = 1 " + (type != null ? "AND p.PostType = @Type " : "") + @"
                ORDER BY sc.Score DESC, p.CreatedAt DESC, p.PostId DESC";

            var posts = new List<PostDto>();
            using (var conn = GetConnection())
            {
                using (var cmd = new SqlCommand(sql, conn))
                {
                    cmd.Parameters.Add("@Days", SqlDbType.Int).Value = days;
                    cmd.Parameters.Add("@HalfLife", SqlDbType.Float).Value = halfLife;
                    cmd.Parameters.Add("@Take", SqlDbType.Int).Value = limit;
                    if (type != null) cmd.Parameters.Add("@Type", SqlDbType.NVarChar, 20).Value = type;
                    using (var r = cmd.ExecuteReader())
                    {
                        while (r.Read())
                        {
                            var dto = MapPostDto(r);
                            dto.TrendingScore = Math.Round(Convert.ToDouble(r["Score"], System.Globalization.CultureInfo.InvariantCulture), 2);
                            posts.Add(dto);
                        }
                    }
                }
                foreach (var post in posts)
                {
                    int pid = int.Parse(post.Id);
                    post.Images = GetPostImages(conn, pid);
                    if (currentUserId > 0) FillInteractionState(conn, pid, currentUserId, post);
                }
            }
            return posts;
        }

        public static List<PostDto> GetSavedPosts(int userId)
        {
            const string sql = @"
                SELECT p.PostId, p.UserId, p.PostType, p.Title, p.Content,
                       p.RecipeData, p.LocationName, p.LocationAddress, p.RestaurantId,
                       p.LikesCount, p.CommentsCount, p.SavesCount, p.ViewsCount, p.CreatedAt,
                       u.Username, u.FullName, u.AvatarUrl
                FROM Posts p
                INNER JOIN Users u  ON p.UserId  = u.UserId
                INNER JOIN Saves s  ON s.PostId  = p.PostId AND s.UserId = @UserId
                ORDER BY s.CreatedAt DESC";

            var posts = new List<PostDto>();
            using (var conn = GetConnection())
            {
                using (var cmd = new SqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("@UserId", userId);
                    using (var r = cmd.ExecuteReader())
                        while (r.Read()) posts.Add(MapPostDto(r));
                }
                foreach (var post in posts)
                {
                    post.Images = GetPostImages(conn, int.Parse(post.Id));
                    post.IsSaved = true;
                }
            }
            return posts;
        }

        public static List<PostDto> SearchPosts(int currentUserId, string query, string type = null, int limit = 20)
        {
            string sql = @"
                SELECT TOP (@Limit) p.PostId, p.UserId, p.PostType, p.Title, p.Content,
                       p.RecipeData, p.LocationName, p.LocationAddress, p.RestaurantId,
                       p.LikesCount, p.CommentsCount, p.SavesCount, p.ViewsCount, p.CreatedAt,
                       u.Username, u.FullName, u.AvatarUrl
                FROM Posts p
                INNER JOIN Users u ON p.UserId = u.UserId
                WHERE (p.Title LIKE @Q OR p.Content LIKE @Q OR p.LocationName LIKE @Q OR u.Username LIKE @Q)";

            if (!string.IsNullOrEmpty(type))
                sql += " AND p.PostType = @Type";

            sql += " ORDER BY p.LikesCount DESC, p.CreatedAt DESC";

            var posts = new List<PostDto>();
            using (var conn = GetConnection())
            {
                using (var cmd = new SqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("@Limit", limit);
                    cmd.Parameters.AddWithValue("@Q", $"%{query}%");
                    if (!string.IsNullOrEmpty(type))
                        cmd.Parameters.AddWithValue("@Type", type);
                    using (var r = cmd.ExecuteReader())
                        while (r.Read()) posts.Add(MapPostDto(r));
                }
                foreach (var post in posts)
                {
                    post.Images = GetPostImages(conn, int.Parse(post.Id));
                    if (currentUserId > 0)
                        FillInteractionState(conn, int.Parse(post.Id), currentUserId, post);
                }
            }
            return posts;
        }

        // ─────────────────────────────────────────────────────────────
        //  PHÂN TRANG BẰNG CURSOR (keyset). Cursor là chuỗi opaque, client chỉ gửi lại nguyên văn.
        //  Dạng: base64url("v1|likes|ticks|id"). Sắp xếp luôn có PostId làm khóa phụ nên không trùng/sót bài.
        // ─────────────────────────────────────────────────────────────
        private const string PostSelectColumns =
            "p.PostId, p.UserId, p.PostType, p.Title, p.Content, p.RecipeData, p.LocationName, p.LocationAddress, " +
            "p.RestaurantId, p.Category, p.LikesCount, p.CommentsCount, p.SavesCount, p.ViewsCount, p.CreatedAt, " +
            "u.Username, u.FullName, u.AvatarUrl";

        private static readonly HashSet<string> FeedPostTypes =
            new HashSet<string>(StringComparer.Ordinal) { "recipe", "review", "photo", "video", "location" };

        private static string EncodeCursor(int likes, DateTime createdAt, int id)
        {
            var raw = "v1|" + likes.ToString(System.Globalization.CultureInfo.InvariantCulture)
                    + "|" + createdAt.Ticks.ToString(System.Globalization.CultureInfo.InvariantCulture)
                    + "|" + id.ToString(System.Globalization.CultureInfo.InvariantCulture);
            return Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(raw))
                .TrimEnd('=').Replace('+', '-').Replace('/', '_');
        }

        private static void DecodeCursor(string cursor, out int likes, out DateTime createdAt, out int id)
        {
            try
            {
                if (cursor.Length > 120) throw new FormatException();
                var b64 = cursor.Trim().Replace('-', '+').Replace('_', '/');
                switch (b64.Length % 4)
                {
                    case 2: b64 += "=="; break;
                    case 3: b64 += "="; break;
                    case 1: throw new FormatException();
                }
                var parts = System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(b64)).Split('|');
                if (parts.Length != 4 || parts[0] != "v1") throw new FormatException();
                var inv = System.Globalization.CultureInfo.InvariantCulture;
                likes = int.Parse(parts[1], System.Globalization.NumberStyles.Integer, inv);
                createdAt = new DateTime(long.Parse(parts[2], System.Globalization.NumberStyles.Integer, inv), DateTimeKind.Unspecified);
                id = int.Parse(parts[3], System.Globalization.NumberStyles.Integer, inv);
            }
            catch (Exception)
            {
                throw new ArgumentException("Cursor không hợp lệ.");
            }
        }

        private static string TopClause(int? limit) { return limit.HasValue ? "TOP (@Take) " : ""; }

        // Đọc tối đa limit+1 dòng để biết còn trang sau hay không; limit = null => trả toàn bộ.
        private static PagedPosts ReadPostsPage(SqlConnection conn, SqlCommand cmd, int? limit, int currentUserId,
            bool markSaved, Func<SqlDataReader, PostDto, string> cursorOf)
        {
            if (limit.HasValue) cmd.Parameters.Add("@Take", SqlDbType.Int).Value = limit.Value + 1;

            var posts = new List<PostDto>();
            var cursors = new List<string>();
            using (var r = cmd.ExecuteReader())
            {
                while (r.Read())
                {
                    var dto = MapPostDto(r);
                    posts.Add(dto);
                    cursors.Add(cursorOf(r, dto));
                }
            }

            var page = new PagedPosts();
            if (limit.HasValue && posts.Count > limit.Value)
            {
                posts.RemoveRange(limit.Value, posts.Count - limit.Value);
                page.HasMore = true;
                page.NextCursor = cursors[limit.Value - 1];
            }

            foreach (var post in posts)
            {
                int pid = int.Parse(post.Id);
                post.Images = GetPostImages(conn, pid);
                if (currentUserId > 0) FillInteractionState(conn, pid, currentUserId, post);
                if (markSaved) post.IsSaved = true;
            }
            page.Items = posts;
            return page;
        }

        private static string PostCursor(SqlDataReader r, PostDto p)
        {
            return EncodeCursor(p.LikesCount, p.CreatedAt, int.Parse(p.Id));
        }

        public static PagedPosts GetFeedPostsPage(int currentUserId, string type, int limit, string cursor,
            string category = null, string sort = null)
        {
            type = (type ?? "foryou").Trim().ToLowerInvariant();
            if (type == "following" && currentUserId <= 0)
                throw new ArgumentException("Vui lòng đăng nhập để xem bài từ người đang theo dõi.");

            // sort: latest (mặc định) = mới nhất; likes = nhiều lượt thích nhất (đồng hạng thì mới nhất).
            sort = string.IsNullOrWhiteSpace(sort) ? "latest" : sort.Trim().ToLowerInvariant();
            if (sort != "latest" && sort != "likes")
                throw new ArgumentException("Tham số sort chỉ nhận latest hoặc likes.");

            // category chỉ có nghĩa với công thức; slug phải có trong bảng Categories.
            string cat = null;
            if (!string.IsNullOrWhiteSpace(category))
            {
                if (type != "recipe")
                    throw new ArgumentException("Danh mục chỉ áp dụng khi type=recipe.");
                cat = ResolveCategory(category, "recipe");
            }

            var sql = new System.Text.StringBuilder();
            sql.Append("SELECT ").Append(TopClause(limit)).Append(PostSelectColumns)
               .Append(" FROM Posts p INNER JOIN Users u ON p.UserId = u.UserId ");
            if (type == "following")
                sql.Append("INNER JOIN Follows f ON f.FollowingId = p.UserId AND f.FollowerId = @Me ");
            sql.Append("WHERE 1 = 1 ");
            bool byType = FeedPostTypes.Contains(type);
            if (byType) sql.Append("AND p.PostType = @Type ");
            if (cat != null) sql.Append("AND p.Category = @Cat ");
            bool hasCursor = !string.IsNullOrWhiteSpace(cursor);
            bool byLikes = sort == "likes";
            if (hasCursor)
            {
                if (byLikes)
                    sql.Append("AND (ISNULL(p.LikesCount, 0) < @CL OR (ISNULL(p.LikesCount, 0) = @CL AND ")
                       .Append("(p.CreatedAt < @CT OR (p.CreatedAt = @CT AND p.PostId < @CI)))) ");
                else
                    sql.Append("AND (p.CreatedAt < @CT OR (p.CreatedAt = @CT AND p.PostId < @CI)) ");
            }
            sql.Append(byLikes
                ? "ORDER BY ISNULL(p.LikesCount, 0) DESC, p.CreatedAt DESC, p.PostId DESC"
                : "ORDER BY p.CreatedAt DESC, p.PostId DESC");

            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql.ToString(), conn))
            {
                if (type == "following") cmd.Parameters.Add("@Me", SqlDbType.Int).Value = currentUserId;
                if (byType) cmd.Parameters.Add("@Type", SqlDbType.NVarChar, 20).Value = type;
                if (cat != null) cmd.Parameters.Add("@Cat", SqlDbType.NVarChar, 30).Value = cat;
                if (hasCursor)
                {
                    int likes, id; DateTime ct;
                    DecodeCursor(cursor, out likes, out ct, out id);
                    if (byLikes) cmd.Parameters.Add("@CL", SqlDbType.Int).Value = likes;
                    cmd.Parameters.Add("@CT", SqlDbType.DateTime2).Value = ct;
                    cmd.Parameters.Add("@CI", SqlDbType.Int).Value = id;
                }
                return ReadPostsPage(conn, cmd, limit, currentUserId, false, PostCursor);
            }
        }

        public static PagedPosts GetPostsByUserPage(int userId, int currentUserId, int? limit, string cursor)
        {
            var sql = new System.Text.StringBuilder();
            sql.Append("SELECT ").Append(TopClause(limit)).Append(PostSelectColumns)
               .Append(" FROM Posts p INNER JOIN Users u ON p.UserId = u.UserId WHERE p.UserId = @UserId ");
            bool hasCursor = !string.IsNullOrWhiteSpace(cursor);
            if (hasCursor) sql.Append("AND (p.CreatedAt < @CT OR (p.CreatedAt = @CT AND p.PostId < @CI)) ");
            sql.Append("ORDER BY p.CreatedAt DESC, p.PostId DESC");

            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql.ToString(), conn))
            {
                cmd.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
                if (hasCursor)
                {
                    int likes, id; DateTime ct;
                    DecodeCursor(cursor, out likes, out ct, out id);
                    cmd.Parameters.Add("@CT", SqlDbType.DateTime2).Value = ct;
                    cmd.Parameters.Add("@CI", SqlDbType.Int).Value = id;
                }
                return ReadPostsPage(conn, cmd, limit, currentUserId, false, PostCursor);
            }
        }

        // Sắp xếp theo thời điểm LƯU (Saves.CreatedAt) như bản cũ, PostId làm khóa phụ.
        public static PagedPosts GetSavedPostsPage(int userId, int? limit, string cursor)
        {
            var sql = new System.Text.StringBuilder();
            sql.Append("SELECT ").Append(TopClause(limit)).Append(PostSelectColumns).Append(", s.CreatedAt AS SavedAt ")
               .Append("FROM Posts p INNER JOIN Users u ON p.UserId = u.UserId ")
               .Append("INNER JOIN Saves s ON s.PostId = p.PostId AND s.UserId = @UserId WHERE 1 = 1 ");
            bool hasCursor = !string.IsNullOrWhiteSpace(cursor);
            if (hasCursor) sql.Append("AND (s.CreatedAt < @CT OR (s.CreatedAt = @CT AND p.PostId < @CI)) ");
            sql.Append("ORDER BY s.CreatedAt DESC, p.PostId DESC");

            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql.ToString(), conn))
            {
                cmd.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
                if (hasCursor)
                {
                    int likes, id; DateTime ct;
                    DecodeCursor(cursor, out likes, out ct, out id);
                    cmd.Parameters.Add("@CT", SqlDbType.DateTime2).Value = ct;
                    cmd.Parameters.Add("@CI", SqlDbType.Int).Value = id;
                }
                return ReadPostsPage(conn, cmd, limit, userId, true, (r, p) =>
                    EncodeCursor(0, r.IsDBNull(r.GetOrdinal("SavedAt")) ? DateTime.MinValue : r.GetDateTime(r.GetOrdinal("SavedAt")), int.Parse(p.Id)));
            }
        }

        private static string EscapeLike(string s)
        {
            return s.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_").Replace("[", "\\[");
        }

        // Sắp xếp: nhiều like nhất trước, rồi mới nhất, rồi PostId (giống bản không phân trang cũ).
        public static PagedPosts SearchPostsPage(int currentUserId, string query, string type, int limit, string cursor)
        {
            query = (query ?? "").Trim();
            if (query.Length == 0) throw new ArgumentException("Vui lòng nhập từ khóa tìm kiếm.");
            if (query.Length > 100) throw new ArgumentException("Từ khóa tối đa 100 ký tự.");

            var sql = new System.Text.StringBuilder();
            sql.Append("SELECT ").Append(TopClause(limit)).Append(PostSelectColumns)
               .Append(" FROM Posts p INNER JOIN Users u ON p.UserId = u.UserId ")
               .Append("WHERE (p.Title LIKE @Q ESCAPE '\\' OR p.Content LIKE @Q ESCAPE '\\' ")
               .Append("OR p.LocationName LIKE @Q ESCAPE '\\' OR u.Username LIKE @Q ESCAPE '\\') ");
            bool byType = !string.IsNullOrEmpty(type);
            if (byType) sql.Append("AND p.PostType = @Type ");
            bool hasCursor = !string.IsNullOrWhiteSpace(cursor);
            if (hasCursor)
                sql.Append("AND (ISNULL(p.LikesCount, 0) < @CL OR (ISNULL(p.LikesCount, 0) = @CL AND ")
                   .Append("(p.CreatedAt < @CT OR (p.CreatedAt = @CT AND p.PostId < @CI)))) ");
            sql.Append("ORDER BY ISNULL(p.LikesCount, 0) DESC, p.CreatedAt DESC, p.PostId DESC");

            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql.ToString(), conn))
            {
                cmd.Parameters.Add("@Q", SqlDbType.NVarChar, 300).Value = "%" + EscapeLike(query) + "%";
                if (byType) cmd.Parameters.Add("@Type", SqlDbType.NVarChar, 20).Value = type;
                if (hasCursor)
                {
                    int likes, id; DateTime ct;
                    DecodeCursor(cursor, out likes, out ct, out id);
                    cmd.Parameters.Add("@CL", SqlDbType.Int).Value = likes;
                    cmd.Parameters.Add("@CT", SqlDbType.DateTime2).Value = ct;
                    cmd.Parameters.Add("@CI", SqlDbType.Int).Value = id;
                }
                return ReadPostsPage(conn, cmd, limit, currentUserId, false, PostCursor);
            }
        }

// =============================================
        //  CATEGORIES (danh mục công thức)
        // =============================================

        public static List<string> GetCategorySlugs()
        {
            var list = new List<string>();
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand("SELECT Slug FROM Categories ORDER BY SortOrder, Slug", conn))
            using (var r = cmd.ExecuteReader())
                while (r.Read()) list.Add(r.GetString(0));
            return list;
        }

        public static bool CategoryExists(string slug)
        {
            if (string.IsNullOrEmpty(slug)) return false;
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand("SELECT COUNT(1) FROM Categories WHERE Slug = @S", conn))
            {
                cmd.Parameters.Add("@S", SqlDbType.NVarChar, 30).Value = slug;
                return Convert.ToInt32(cmd.ExecuteScalar()) > 0;
            }
        }

        /// <summary>
        /// Chuẩn hóa + kiểm tra danh mục gửi lên. Trống => null (chưa phân loại). Có giá trị thì bài phải là recipe
        /// và slug phải có trong bảng Categories; sai => ArgumentException (controller trả 400).
        /// </summary>
        public static string ResolveCategory(string input, string postType)
        {
            if (string.IsNullOrWhiteSpace(input)) return null;
            var slug = input.Trim().ToLowerInvariant();
            if (!string.Equals(postType, "recipe", StringComparison.Ordinal))
                throw new ArgumentException("Danh mục chỉ dùng cho bài công thức.");
            if (slug.Length > 30 || !CategoryExists(slug))
                throw new ArgumentException("Danh mục không hợp lệ. Danh mục hợp lệ: " + string.Join(", ", GetCategorySlugs()) + ".");
            return slug;
        }

        /// <summary>Danh mục + số bài recipe THẬT của từng danh mục (đếm trực tiếp, không cache).</summary>
        public static CategoryListResult GetCategoryList()
        {
            const string sql = @"
                SELECT c.Slug, c.Name, c.Emoji, c.SortOrder, COUNT(p.PostId) AS PostCount
                FROM Categories c
                LEFT JOIN Posts p ON p.Category = c.Slug AND p.PostType = N'recipe'
                GROUP BY c.Slug, c.Name, c.Emoji, c.SortOrder
                ORDER BY c.SortOrder, c.Name;

                SELECT COUNT(1) AS Total,
                       ISNULL(SUM(CASE WHEN Category IS NULL THEN 1 ELSE 0 END), 0) AS Uncategorized
                FROM Posts WHERE PostType = N'recipe';";

            var result = new CategoryListResult();
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            using (var r = cmd.ExecuteReader())
            {
                while (r.Read())
                {
                    result.Items.Add(new CategoryDto
                    {
                        Slug = r.GetString(0),
                        Name = r.GetString(1),
                        Emoji = r.GetString(2),
                        SortOrder = r.GetInt32(3),
                        PostCount = r.GetInt32(4)
                    });
                }
                if (r.NextResult() && r.Read())
                {
                    result.TotalRecipes = r.GetInt32(0);
                    result.Uncategorized = r.GetInt32(1);
                }
            }
            return result;
        }

        /// <summary>Tổng số bình luận của bài (gồm cả trả lời).</summary>
        public static int GetCommentCount(int postId)
        {
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand("SELECT COUNT(1) FROM Comments WHERE PostId = @P", conn))
            {
                cmd.Parameters.Add("@P", SqlDbType.Int).Value = postId;
                return Convert.ToInt32(cmd.ExecuteScalar());
            }
        }

        public static PostDto GetPostById(int postId, int currentUserId)
        {
            const string sql = @"
                SELECT p.PostId, p.UserId, p.PostType, p.Title, p.Content,
                       p.RecipeData, p.LocationName, p.LocationAddress, p.RestaurantId,
                       p.LikesCount, p.CommentsCount, p.SavesCount, p.ViewsCount, p.CreatedAt,
                       u.Username, u.FullName, u.AvatarUrl, p.Category
                FROM Posts p
                INNER JOIN Users u ON p.UserId = u.UserId
                WHERE p.PostId = @PostId";

            using (var conn = GetConnection())
            {
                PostDto post = null;
                using (var cmd = new SqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("@PostId", postId);
                    using (var r = cmd.ExecuteReader())
                        if (r.Read()) post = MapPostDto(r);
                }
                if (post != null)
                {
                    post.Images = GetPostImages(conn, postId);
                    if (currentUserId > 0)
                        FillInteractionState(conn, postId, currentUserId, post);
                }
                return post;
            }
        }

        public static int CreatePost(int userId, CreatePostRequest req)
        {
            const string sql = @"
                INSERT INTO Posts (UserId, Content, Title, PostType, LocationName, LocationAddress, RecipeData, RestaurantId, Category, CreatedAt, UpdatedAt)
                VALUES (@UserId, @Content, @Title, @PostType, @LocName, @LocAddr, @Recipe, @RestId, @Category, GETUTCDATE(), GETUTCDATE());
                SELECT CAST(SCOPE_IDENTITY() AS INT);";

            int postId;
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@UserId", userId);
                cmd.Parameters.AddWithValue("@Content", (object)req.Content ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@Title", (object)req.Title ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@PostType", req.PostType ?? "photo");
                cmd.Parameters.AddWithValue("@LocName", (object)req.LocationName ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@LocAddr", (object)req.LocationAddress ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@Recipe", (object)req.RecipeData ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@RestId", (object)req.RestaurantId ?? DBNull.Value);
                // Kiểm tra lại ở tầng dữ liệu (không tin controller): bài không phải recipe hoặc slug lạ => ArgumentException.
                var category = ResolveCategory(req.Category, req.PostType ?? "photo");
                cmd.Parameters.Add("@Category", SqlDbType.NVarChar, 30).Value = (object)category ?? DBNull.Value;
                postId = (int)cmd.ExecuteScalar();
            }

            // Cập nhật PostsCount cho user
            UpdateUserPostsCount(userId);
            return postId;
        }

        public static void AddPostImage(int postId, string imageUrl, int displayOrder = 0)
        {
            const string sql = @"
                INSERT INTO PostImages (PostId, ImageUrl, DisplayOrder)
                VALUES (@PostId, @ImageUrl, @Order)";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@PostId", postId);
                cmd.Parameters.AddWithValue("@ImageUrl", imageUrl);
                cmd.Parameters.AddWithValue("@Order", displayOrder);
                cmd.ExecuteNonQuery(); // ← thêm dòng này
            }
        }
        // =============================================
        //  DELETE / UPDATE POST
        // =============================================

        public static bool DeletePost(int postId, int userId)
        {
            using (var conn = GetConnection())
            {
                // Kiểm tra quyền sở hữu
                const string check = "SELECT UserId FROM Posts WHERE PostId=@P";
                using (var cmd = new SqlCommand(check, conn))
                {
                    cmd.Parameters.AddWithValue("@P", postId);
                    var owner = cmd.ExecuteScalar();
                    if (owner == null || (int)owner != userId) return false;
                }

                // Xóa toàn bộ dữ liệu phụ thuộc rồi xóa bài trong MỘT transaction (lỗi giữa chừng thì không mất dữ liệu nửa vời).
                // Reposts có FK tới Posts nên phải xóa trước, đồng thời trả lại bộ đếm RepostsCount của những người đã đăng lại.
                using (var tx = conn.BeginTransaction())
                {
                    try
                    {
                        foreach (var sql in new[] {
                            "UPDATE u SET RepostsCount = CASE WHEN ISNULL(u.RepostsCount,0) > 0 THEN u.RepostsCount - 1 ELSE 0 END " +
                                "FROM Users u WHERE u.UserId IN (SELECT UserId FROM Reposts WHERE PostId=@P)",
                            "DELETE FROM Reposts  WHERE PostId=@P",
                            "DELETE FROM Likes    WHERE PostId=@P",
                            "DELETE FROM Saves    WHERE PostId=@P",
                            "DELETE FROM Comments WHERE PostId=@P",
                            "DELETE FROM PostImages WHERE PostId=@P",
                            "DELETE FROM Posts WHERE PostId=@P AND UserId=@U"
                        })
                        {
                            using (var cmd = new SqlCommand(sql, conn, tx))
                            {
                                cmd.Parameters.AddWithValue("@P", postId);
                                if (sql.Contains("@U")) cmd.Parameters.AddWithValue("@U", userId);
                                cmd.ExecuteNonQuery();
                            }
                        }
                        tx.Commit();
                    }
                    catch
                    {
                        tx.Rollback();
                        throw;
                    }
                }

                UpdateUserPostsCount(userId);
                return true;
            }
        }

        public static PostDto UpdatePost(int postId, int userId, UpdatePostRequest req)
        {
            using (var conn = GetConnection())
            {
                const string check = "SELECT UserId, PostType FROM Posts WHERE PostId=@P";
                string postType = null;
                using (var cmd = new SqlCommand(check, conn))
                {
                    cmd.Parameters.AddWithValue("@P", postId);
                    using (var rd = cmd.ExecuteReader())
                    {
                        if (!rd.Read() || rd.GetInt32(0) != userId) return null;
                        postType = rd.GetString(1);
                    }
                }

                // Category: null = giữ nguyên; "" = bỏ phân loại; slug hợp lệ = đổi (chỉ bài recipe). Sai => ArgumentException.
                bool setCategory = req.Category != null;
                string newCategory = setCategory ? ResolveCategory(req.Category, postType) : null;

                const string sql = @"
                    UPDATE Posts SET
                        Title           = @Title,
                        Content         = @Content,
                        RecipeData      = @Recipe,
                        LocationName    = @LocName,
                        LocationAddress = @LocAddr,
                        Category        = CASE WHEN @SetCat = 1 THEN @Cat ELSE Category END,
                        UpdatedAt       = GETUTCDATE()
                    WHERE PostId = @PostId AND UserId = @UserId";

                using (var cmd = new SqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("@Title", (object)req.Title ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@Content", (object)req.Content ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@Recipe", (object)req.RecipeData ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@LocName", (object)req.LocationName ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@LocAddr", (object)req.LocationAddress ?? DBNull.Value);
                    cmd.Parameters.Add("@SetCat", SqlDbType.Bit).Value = setCategory;
                    cmd.Parameters.Add("@Cat", SqlDbType.NVarChar, 30).Value = (object)newCategory ?? DBNull.Value;
                    cmd.Parameters.AddWithValue("@PostId", postId);
                    cmd.Parameters.AddWithValue("@UserId", userId);
                    cmd.ExecuteNonQuery();
                }

                return GetPostById(postId, userId);
            }
        }

        // =============================================
        //  LIKE / SAVE / COMMENT  (dùng đúng bảng)
        // =============================================

        public static bool ToggleLike(int postId, int userId)
        {
            using (var conn = GetConnection())
            {
                const string check = "SELECT COUNT(1) FROM Likes WHERE PostId=@P AND UserId=@U";
                bool exists;
                using (var cmd = new SqlCommand(check, conn))
                {
                    cmd.Parameters.AddWithValue("@P", postId);
                    cmd.Parameters.AddWithValue("@U", userId);
                    exists = (int)cmd.ExecuteScalar() > 0;
                }

                if (exists)
                {
                    using (var cmd = new SqlCommand("DELETE FROM Likes WHERE PostId=@P AND UserId=@U", conn))
                    {
                        cmd.Parameters.AddWithValue("@P", postId);
                        cmd.Parameters.AddWithValue("@U", userId);
                        cmd.ExecuteNonQuery();
                    }
                }
                else
                {
                    using (var cmd = new SqlCommand("INSERT INTO Likes (PostId,UserId) VALUES (@P,@U)", conn))
                    {
                        cmd.Parameters.AddWithValue("@P", postId);
                        cmd.Parameters.AddWithValue("@U", userId);
                        cmd.ExecuteNonQuery();
                    }
                }

                // Cập nhật LikesCount
                using (var cmd = new SqlCommand(
                    "UPDATE Posts SET LikesCount=(SELECT COUNT(*) FROM Likes WHERE PostId=@P) WHERE PostId=@P", conn))
                {
                    cmd.Parameters.AddWithValue("@P", postId);
                    cmd.ExecuteNonQuery();
                }

                return !exists; // true = đã like, false = đã unlike
            }
        }

        public static bool ToggleSave(int postId, int userId)
        {
            using (var conn = GetConnection())
            {
                const string check = "SELECT COUNT(1) FROM Saves WHERE PostId=@P AND UserId=@U";
                bool exists;
                using (var cmd = new SqlCommand(check, conn))
                {
                    cmd.Parameters.AddWithValue("@P", postId);
                    cmd.Parameters.AddWithValue("@U", userId);
                    exists = (int)cmd.ExecuteScalar() > 0;
                }

                if (exists)
                {
                    using (var cmd = new SqlCommand("DELETE FROM Saves WHERE PostId=@P AND UserId=@U", conn))
                    {
                        cmd.Parameters.AddWithValue("@P", postId);
                        cmd.Parameters.AddWithValue("@U", userId);
                        cmd.ExecuteNonQuery();
                    }
                }
                else
                {
                    using (var cmd = new SqlCommand("INSERT INTO Saves (PostId,UserId) VALUES (@P,@U)", conn))
                    {
                        cmd.Parameters.AddWithValue("@P", postId);
                        cmd.Parameters.AddWithValue("@U", userId);
                        cmd.ExecuteNonQuery();
                    }
                }

                using (var cmd = new SqlCommand(
                    "UPDATE Posts SET SavesCount=(SELECT COUNT(*) FROM Saves WHERE PostId=@P) WHERE PostId=@P", conn))
                {
                    cmd.Parameters.AddWithValue("@P", postId);
                    cmd.ExecuteNonQuery();
                }

                return !exists;
            }
        }
        // ── REPOST ────────────────────────────────────────────────
        public static bool ToggleRepost(int postId, int userId, string comment = null)
        {
            using (var conn = GetConnection())
            {
                // Kiểm tra đã repost chưa
                const string check = "SELECT COUNT(1) FROM Reposts WHERE UserId=@U AND PostId=@P";
                using (var cmd = new SqlCommand(check, conn))
                {
                    cmd.Parameters.AddWithValue("@U", userId);
                    cmd.Parameters.AddWithValue("@P", postId);
                    bool already = (int)cmd.ExecuteScalar() > 0;

                    if (already)
                    {
                        // Bỏ repost
                        using (var del = new SqlCommand(
                            "DELETE FROM Reposts WHERE UserId=@U AND PostId=@P", conn))
                        {
                            del.Parameters.AddWithValue("@U", userId);
                            del.Parameters.AddWithValue("@P", postId);
                            del.ExecuteNonQuery();
                        }
                        // Giảm count
                        using (var upd = new SqlCommand(
                            "UPDATE Posts SET RepostsCount = CASE WHEN RepostsCount>0 THEN RepostsCount-1 ELSE 0 END WHERE PostId=@P;" +
                            "UPDATE Users SET RepostsCount = CASE WHEN RepostsCount>0 THEN RepostsCount-1 ELSE 0 END WHERE UserId=@U", conn))
                        {
                            upd.Parameters.AddWithValue("@P", postId);
                            upd.Parameters.AddWithValue("@U", userId);
                            upd.ExecuteNonQuery();
                        }
                        return false; // đã bỏ repost
                    }
                    else
                    {
                        // Thêm repost
                        using (var ins = new SqlCommand(
                            "INSERT INTO Reposts (UserId, PostId, Comment) VALUES (@U, @P, @C)", conn))
                        {
                            ins.Parameters.AddWithValue("@U", userId);
                            ins.Parameters.AddWithValue("@P", postId);
                            ins.Parameters.AddWithValue("@C", (object)comment ?? DBNull.Value);
                            ins.ExecuteNonQuery();
                        }
                        // Tăng count
                        using (var upd = new SqlCommand(
                            "UPDATE Posts SET RepostsCount = RepostsCount+1 WHERE PostId=@P;" +
                            "UPDATE Users SET RepostsCount = RepostsCount+1 WHERE UserId=@U", conn))
                        {
                            upd.Parameters.AddWithValue("@P", postId);
                            upd.Parameters.AddWithValue("@U", userId);
                            upd.ExecuteNonQuery();
                        }
                        return true; // đã repost
                    }
                }
            }
        }

        public static List<PostDto> GetUserReposts(int userId, int currentUserId)
        {
            using (var conn = GetConnection())
            {
                const string sql = @"
            SELECT p.PostId, p.UserId, p.PostType, p.Title, p.Content,
                   p.RecipeData, p.LocationName, p.LocationAddress, p.Category,
                   p.LikesCount, p.CommentsCount, p.SavesCount,
                   p.CreatedAt,
                   u.Username, u.FullName, u.AvatarUrl,
                   r.CreatedAt AS RepostedAt, r.Comment AS RepostComment,
                   CASE WHEN l.UserId IS NOT NULL THEN 1 ELSE 0 END AS IsLiked,
                   CASE WHEN s.UserId IS NOT NULL THEN 1 ELSE 0 END AS IsSaved,
                   CASE WHEN rp.UserId IS NOT NULL THEN 1 ELSE 0 END AS IsReposted
            FROM Reposts r
            JOIN Posts p ON p.PostId = r.PostId
            JOIN Users u ON u.UserId = p.UserId
            LEFT JOIN Likes l ON l.PostId = p.PostId AND l.UserId = @Current
            LEFT JOIN Saves s ON s.PostId = p.PostId AND s.UserId = @Current
            LEFT JOIN Reposts rp ON rp.PostId = p.PostId AND rp.UserId = @Current
            WHERE r.UserId = @UserId
            ORDER BY r.CreatedAt DESC";

                using (var cmd = new SqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("@UserId", userId);
                    cmd.Parameters.AddWithValue("@Current", currentUserId);

                    var list = new List<PostDto>();
                    using (var rd = cmd.ExecuteReader())
                    {
                        while (rd.Read())
                        {
                            var post = MapPostDto(rd);
                            // Đánh dấu là bài repost
                            if (post.Author != null)
                            {
                                // Thêm info repost vào content nếu có caption
                                var repostComment = rd["RepostComment"] as string;
                                if (!string.IsNullOrEmpty(repostComment))
                                    post.Content = "[Đăng lại] " + repostComment + (post.Content != null ? "\n" + post.Content : "");
                            }
                            post.IsLiked = Convert.ToInt32(rd["IsLiked"]) == 1;
                            post.IsSaved = Convert.ToInt32(rd["IsSaved"]) == 1;
                            list.Add(post);
                        }
                    }
                    // Load ảnh
                    foreach (var p in list)
                    {
                        if (int.TryParse(p.Id, out int pid))
                            p.Images = GetPostImages(conn, pid);
                    }
                    return list;
                }
            }
        }
        /// <summary>
        /// Trả cây bình luận của bài: gốc mới nhất trước; trả lời (Replies) cũ nhất trước, lồng theo ParentId.
        /// </summary>
        public static List<CommentDto> GetComments(int postId, int currentUserId = 0)
        {
            const string sql = @"
                SELECT c.CommentId, c.ParentId, c.Content, c.CreatedAt, c.UserId,
                       u.FullName, u.Username, u.AvatarUrl,
                       (SELECT COUNT(1) FROM CommentLikes cl WHERE cl.CommentId = c.CommentId) AS LikesCount,
                       CAST(CASE WHEN @CurrentUserId > 0 AND EXISTS (
                           SELECT 1 FROM CommentLikes mine
                           WHERE mine.CommentId = c.CommentId AND mine.UserId = @CurrentUserId
                       ) THEN 1 ELSE 0 END AS bit) AS IsLiked
                FROM Comments c
                INNER JOIN Users u ON c.UserId = u.UserId
                WHERE c.PostId = @PostId
                ORDER BY c.CreatedAt ASC, c.CommentId ASC";

            var all = new List<CommentDto>();
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.Add("@PostId", SqlDbType.Int).Value = postId;
                cmd.Parameters.Add("@CurrentUserId", SqlDbType.Int).Value = currentUserId;
                using (var r = cmd.ExecuteReader())
                {
                    while (r.Read())
                    {
                        all.Add(new CommentDto
                        {
                            Id = r.GetInt32(r.GetOrdinal("CommentId")),
                            ParentId = r.IsDBNull(r.GetOrdinal("ParentId")) ? (int?)null : r.GetInt32(r.GetOrdinal("ParentId")),
                            Content = r.IsDBNull(r.GetOrdinal("Content")) ? string.Empty : r.GetString(r.GetOrdinal("Content")),
                            CreatedAt = r.IsDBNull(r.GetOrdinal("CreatedAt")) ? DateTime.MinValue : r.GetDateTime(r.GetOrdinal("CreatedAt")),
                            LikesCount = Convert.ToInt32(r["LikesCount"]),
                            IsLiked = Convert.ToBoolean(r["IsLiked"]),
                            Author = new PostAuthorDto
                            {
                                UserId = r.GetInt32(r.GetOrdinal("UserId")),
                                Name = r.GetString(r.GetOrdinal("FullName")),
                                Username = r.GetString(r.GetOrdinal("Username")),
                                AvatarUrl = r.IsDBNull(r.GetOrdinal("AvatarUrl")) ? null : r.GetString(r.GetOrdinal("AvatarUrl"))
                            }
                        });
                    }
                }
            }

            var byId = new Dictionary<int, CommentDto>();
            foreach (var c in all) byId[c.Id] = c;
            var roots = new List<CommentDto>();
            foreach (var c in all)   // all đã sắp xếp cũ -> mới nên Replies tự có thứ tự cũ -> mới
            {
                CommentDto parent;
                if (c.ParentId.HasValue && byId.TryGetValue(c.ParentId.Value, out parent) && parent != c)
                    parent.Replies.Add(c);
                else
                    roots.Add(c);
            }
            roots.Reverse();   // bình luận gốc: mới nhất trước
            return roots;
        }

        /// <summary>
        /// Toggle like cho một bình luận thuộc đúng bài viết. Serializable + khóa phạm vi
        /// giúp ngăn hai request đồng thời tạo trạng thái hoặc bản ghi like trùng nhau.
        /// </summary>
        public static CommentLikeResult ToggleCommentLike(int postId, int commentId, int userId)
        {
            using (var conn = GetConnection())
            using (var transaction = conn.BeginTransaction(IsolationLevel.Serializable))
            {
                using (var checkComment = new SqlCommand(
                    "SELECT COUNT(1) FROM Comments WHERE CommentId=@C AND PostId=@P", conn, transaction))
                {
                    checkComment.Parameters.Add("@C", SqlDbType.Int).Value = commentId;
                    checkComment.Parameters.Add("@P", SqlDbType.Int).Value = postId;
                    if (Convert.ToInt32(checkComment.ExecuteScalar()) == 0)
                    {
                        transaction.Rollback();
                        return null;
                    }
                }

                bool alreadyLiked;
                using (var checkLike = new SqlCommand(
                    "SELECT 1 FROM CommentLikes WITH (UPDLOCK, HOLDLOCK) WHERE CommentId=@C AND UserId=@U",
                    conn, transaction))
                {
                    checkLike.Parameters.Add("@C", SqlDbType.Int).Value = commentId;
                    checkLike.Parameters.Add("@U", SqlDbType.Int).Value = userId;
                    alreadyLiked = checkLike.ExecuteScalar() != null;
                }

                if (alreadyLiked)
                {
                    using (var delete = new SqlCommand(
                        "DELETE FROM CommentLikes WHERE CommentId=@C AND UserId=@U", conn, transaction))
                    {
                        delete.Parameters.Add("@C", SqlDbType.Int).Value = commentId;
                        delete.Parameters.Add("@U", SqlDbType.Int).Value = userId;
                        delete.ExecuteNonQuery();
                    }
                }
                else
                {
                    using (var insert = new SqlCommand(
                        "INSERT INTO CommentLikes (CommentId, UserId) VALUES (@C, @U)", conn, transaction))
                    {
                        insert.Parameters.Add("@C", SqlDbType.Int).Value = commentId;
                        insert.Parameters.Add("@U", SqlDbType.Int).Value = userId;
                        insert.ExecuteNonQuery();
                    }
                }

                int likesCount;
                using (var count = new SqlCommand(
                    "SELECT COUNT(1) FROM CommentLikes WHERE CommentId=@C", conn, transaction))
                {
                    count.Parameters.Add("@C", SqlDbType.Int).Value = commentId;
                    likesCount = Convert.ToInt32(count.ExecuteScalar());
                }

                transaction.Commit();
                return new CommentLikeResult { IsLiked = !alreadyLiked, LikesCount = likesCount };
            }
        }

        /// <summary>
        /// Thêm bình luận (parentId = null: bình luận gốc). Trả null nếu bài/bình luận gốc không tồn tại
        /// hoặc bình luận gốc không thuộc bài này. Chèn + cập nhật CommentsCount trong cùng transaction.
        /// </summary>
        public static CommentDto AddComment(int postId, int userId, string content, int? parentId)
        {
            var createdAt = DateTime.UtcNow;
            int commentId;
            using (var conn = GetConnection())
            using (var tx = conn.BeginTransaction())
            {
                using (var check = new SqlCommand("SELECT COUNT(1) FROM Posts WHERE PostId = @P", conn, tx))
                {
                    check.Parameters.Add("@P", SqlDbType.Int).Value = postId;
                    if (Convert.ToInt32(check.ExecuteScalar()) == 0) { tx.Rollback(); return null; }
                }
                if (parentId.HasValue)
                {
                    using (var check = new SqlCommand("SELECT COUNT(1) FROM Comments WHERE CommentId = @Pa AND PostId = @P", conn, tx))
                    {
                        check.Parameters.Add("@Pa", SqlDbType.Int).Value = parentId.Value;
                        check.Parameters.Add("@P", SqlDbType.Int).Value = postId;
                        if (Convert.ToInt32(check.ExecuteScalar()) == 0) { tx.Rollback(); return null; }
                    }
                }

                using (var cmd = new SqlCommand(@"
                    INSERT INTO Comments (PostId, UserId, ParentId, Content, CreatedAt)
                    VALUES (@P, @U, @Pa, @C, @Now);
                    SELECT CAST(SCOPE_IDENTITY() AS INT);", conn, tx))
                {
                    cmd.Parameters.Add("@P", SqlDbType.Int).Value = postId;
                    cmd.Parameters.Add("@U", SqlDbType.Int).Value = userId;
                    cmd.Parameters.Add("@Pa", SqlDbType.Int).Value = parentId.HasValue ? (object)parentId.Value : DBNull.Value;
                    cmd.Parameters.Add("@C", SqlDbType.NVarChar, -1).Value = content;
                    cmd.Parameters.Add("@Now", SqlDbType.DateTime2).Value = createdAt;
                    commentId = (int)cmd.ExecuteScalar();
                }
                using (var cmd = new SqlCommand(
                    "UPDATE Posts SET CommentsCount=(SELECT COUNT(*) FROM Comments WHERE PostId=@P) WHERE PostId=@P", conn, tx))
                {
                    cmd.Parameters.Add("@P", SqlDbType.Int).Value = postId;
                    cmd.ExecuteNonQuery();
                }
                tx.Commit();
            }

            var user = GetUserById(userId);
            return new CommentDto
            {
                Id = commentId,
                ParentId = parentId,
                Content = content,
                CreatedAt = createdAt,
                LikesCount = 0,
                IsLiked = false,
                Author = new PostAuthorDto
                {
                    UserId = userId,
                    Name = user?.FullName ?? "Ẩn danh",
                    Username = user?.Username ?? "user",
                    AvatarUrl = user?.AvatarUrl
                }
            };
        }

        // =============================================
        //  RESTAURANTS
        // =============================================

        public static List<Restaurant> GetAllRestaurants()
        {
            // Legacy compatibility helper. The API controller returns DTOs through RestaurantRepository.
            const string sql = @"SELECT RestaurantId, Name, Address, City, District, Latitude, Longitude,
Phone, OpeningHours, PriceRange, ISNULL(AvgRating,0) AS AvgRating, ISNULL(ReviewCount,0) AS ReviewCount, CreatedAt
FROM dbo.Restaurants WHERE ApprovalStatus=N'approved' AND IsActive=1 ORDER BY AvgRating DESC, RestaurantId DESC";
            var list = new List<Restaurant>();
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            using (var r = cmd.ExecuteReader())
                while (r.Read()) list.Add(MapRestaurant(r));
            return list;
        }

        public static List<Restaurant> GetNearbyRestaurants(double lat, double lng, double radiusKm = 5)
        {
            if (double.IsNaN(lat) || double.IsInfinity(lat) || lat < -90 || lat > 90)
                throw new ArgumentOutOfRangeException("lat", "Latitude phải nằm trong khoảng -90 đến 90.");
            if (double.IsNaN(lng) || double.IsInfinity(lng) || lng < -180 || lng > 180)
                throw new ArgumentOutOfRangeException("lng", "Longitude phải nằm trong khoảng -180 đến 180.");
            if (double.IsNaN(radiusKm) || double.IsInfinity(radiusKm) || radiusKm <= 0 || radiusKm > 50)
                throw new ArgumentOutOfRangeException("radiusKm", "Bán kính phải lớn hơn 0 và không vượt quá 50 km.");

            const string angle = "(COS(RADIANS(@Lat)) * COS(RADIANS(Latitude)) * COS(RADIANS(Longitude) - RADIANS(@Lng)) + SIN(RADIANS(@Lat)) * SIN(RADIANS(Latitude)))";
            string distanceExpression = "(6371.0 * ACOS(CASE WHEN " + angle + " > 1 THEN 1.0 WHEN " + angle + " < -1 THEN -1.0 ELSE " + angle + " END))";
            string sql = @"
SELECT RestaurantId, Name, Address, City, District, Latitude, Longitude, Phone, OpeningHours,
       PriceRange, ISNULL(AvgRating,0) AS AvgRating, ISNULL(ReviewCount,0) AS ReviewCount, CreatedAt
FROM dbo.Restaurants
WHERE ApprovalStatus=N'approved' AND IsActive=1
  AND Latitude IS NOT NULL AND Longitude IS NOT NULL
  AND " + distanceExpression + @" <= @Radius
ORDER BY " + distanceExpression + @" ASC, RestaurantId ASC
OFFSET 0 ROWS FETCH NEXT 50 ROWS ONLY;";

            var list = new List<Restaurant>();
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.Add("@Lat", SqlDbType.Float).Value = lat;
                cmd.Parameters.Add("@Lng", SqlDbType.Float).Value = lng;
                cmd.Parameters.Add("@Radius", SqlDbType.Float).Value = radiusKm;
                using (var r = cmd.ExecuteReader())
                    while (r.Read()) list.Add(MapRestaurant(r));
            }
            return list;
        }

        public static void AddReview(int userId, ReviewRequest req)
        {
            RestaurantRepository.UpsertReview(userId, req);
        }

        public static int FindOrCreateRestaurant(string name, string address, string city, string priceRange)
        {
            using (var conn = GetConnection())
            {
                // Tìm theo tên + địa chỉ chính xác
                const string find = @"
            SELECT TOP 1 RestaurantId FROM Restaurants
            WHERE Name = @Name
              AND (@Address IS NULL OR Address = @Address)";

                using (var cmd = new SqlCommand(find, conn))
                {
                    cmd.Parameters.AddWithValue("@Name", name);
                    cmd.Parameters.AddWithValue("@Address", (object)address ?? DBNull.Value);
                    var found = cmd.ExecuteScalar();
                    if (found != null) return (int)found;
                }

                // Chưa có → tạo mới
                const string insert = @"
            INSERT INTO Restaurants (Name, Address, City, PriceRange, CreatedAt)
            VALUES (@Name, @Address, @City, @Price, GETUTCDATE());
            SELECT CAST(SCOPE_IDENTITY() AS INT);";

                using (var cmd = new SqlCommand(insert, conn))
                {
                    cmd.Parameters.AddWithValue("@Name", name);
                    cmd.Parameters.AddWithValue("@Address", (object)address ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@City", (object)city ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@Price", (object)priceRange ?? DBNull.Value);
                    return (int)cmd.ExecuteScalar();
                }
            }
        }

        // =============================================
        //  ADMIN USE CASES
        // =============================================

        /// <summary>
        /// Kiểm tra quyền Admin từ database, không tin role do client gửi lên.
        /// Trim khoảng trắng để xử lý dữ liệu cũ kiểu CHAR hoặc giá trị bị nhập dư khoảng trắng.
        /// Không tìm thấy tài khoản luôn trả về false (fail closed).
        /// </summary>
        public static bool IsAdmin(int userId)
        {
            if (userId <= 0) return false;

            const string sql = @"
                SELECT CASE
                    WHEN LOWER(LTRIM(RTRIM(ISNULL(Role, N'user')))) = N'admin' THEN 1
                    ELSE 0
                END
                FROM Users
                WHERE UserId = @UserId";

            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.Add("@UserId", SqlDbType.Int).Value = userId;
                var result = cmd.ExecuteScalar();
                return result != null && result != DBNull.Value && Convert.ToInt32(result) == 1;
            }
        }
        /// <summary>Lấy danh sách tất cả user (cho admin).</summary>
        public static List<AdminUserDto> AdminGetAllUsers()
        {
            const string sql = @"
                SELECT u.UserId, u.Username, u.FullName, u.Email,
                       ISNULL(u.Role,'user') AS Role, u.CreatedAt,
                       (SELECT COUNT(*) FROM Posts WHERE UserId = u.UserId) AS PostsCount
                FROM Users u
                ORDER BY u.CreatedAt DESC";

            var list = new List<AdminUserDto>();
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            using (var r = cmd.ExecuteReader())
            {
                while (r.Read())
                {
                    list.Add(new AdminUserDto
                    {
                        UserId = r.GetInt32(r.GetOrdinal("UserId")),
                        Username = r.GetString(r.GetOrdinal("Username")),
                        FullName = r.GetString(r.GetOrdinal("FullName")),
                        Email = r.GetString(r.GetOrdinal("Email")),
                        Role = r.GetString(r.GetOrdinal("Role")),
                        CreatedAt = r.GetDateTime(r.GetOrdinal("CreatedAt")),
                        PostsCount = r.GetInt32(r.GetOrdinal("PostsCount"))
                    });
                }
            }
            return list;
        }
        /// <summary>Xóa user (admin) — xóa cả bài viết, likes, saves, comments.</summary>
        public static void AdminDeleteUser(int userId)
        {
            using (var conn = GetConnection())
            {
                // Xóa theo thứ tự tránh FK
                foreach (var sql in new[]
                {
                    // CommentLikes.UserId dùng NO ACTION để tránh multiple cascade paths trong SQL Server.
                    "DELETE FROM CommentLikes WHERE UserId = @U",
                    "DELETE FROM Likes    WHERE UserId = @U",
                    "DELETE FROM Saves    WHERE UserId = @U",
                    "DELETE FROM Comments WHERE UserId = @U",
                    "DELETE FROM Follows  WHERE FollowerId = @U OR FollowingId = @U",
                    // Reposts có FK tới cả Users và Posts: trả lại bộ đếm rồi xóa (bài đăng lại của user này + bài đăng lại bài của user này)
                    "UPDATE p SET RepostsCount = CASE WHEN ISNULL(p.RepostsCount,0) > 0 THEN p.RepostsCount - 1 ELSE 0 END " +
                        "FROM Posts p INNER JOIN Reposts r ON r.PostId = p.PostId WHERE r.UserId = @U AND p.UserId <> @U",
                    "UPDATE u SET RepostsCount = CASE WHEN ISNULL(u.RepostsCount,0) > 0 THEN u.RepostsCount - 1 ELSE 0 END " +
                        "FROM Users u INNER JOIN Reposts r ON r.UserId = u.UserId INNER JOIN Posts p ON p.PostId = r.PostId WHERE p.UserId = @U AND u.UserId <> @U",
                    "DELETE FROM Reposts  WHERE UserId = @U",
                    "DELETE R FROM Reposts R INNER JOIN Posts P ON R.PostId = P.PostId WHERE P.UserId = @U",
                    // Nhà hàng vẫn tồn tại sau khi tài khoản người tạo bị xóa; bỏ liên kết nullable.
                    "UPDATE Restaurants SET CreatedBy = NULL WHERE CreatedBy = @U",
                    // Xóa likes/saves/comments của bài viết user này
                    "DELETE L FROM Likes    L INNER JOIN Posts P ON L.PostId = P.PostId WHERE P.UserId = @U",
                    "DELETE S FROM Saves    S INNER JOIN Posts P ON S.PostId = P.PostId WHERE P.UserId = @U",
                    "DELETE C FROM Comments C INNER JOIN Posts P ON C.PostId = P.PostId WHERE P.UserId = @U",
                    "DELETE I FROM PostImages I INNER JOIN Posts P ON I.PostId = P.PostId WHERE P.UserId = @U",
                    "DELETE FROM Posts WHERE UserId = @U",
                    "DELETE FROM Users WHERE UserId = @U"
                })
                {
                    using (var cmd = new SqlCommand(sql, conn))
                    {
                        cmd.Parameters.AddWithValue("@U", userId);
                        cmd.ExecuteNonQuery();
                    }
                }
                // Reviews có ON DELETE CASCADE theo Users; đồng bộ lại thống kê nhà hàng sau khi xóa review của user.
                using (var cmd = new SqlCommand(@"UPDATE r SET
ReviewCount = agg.ReviewCount,
AvgRating = agg.AvgRating
FROM dbo.Restaurants r
CROSS APPLY (SELECT COUNT(1) AS ReviewCount, ISNULL(AVG(CAST(rv.RatingOverall AS FLOAT)),0) AS AvgRating
             FROM dbo.Reviews rv WHERE rv.RestaurantId=r.RestaurantId) agg;", conn))
                {
                    cmd.ExecuteNonQuery();
                }
            }
        }
        /// <summary>Xóa bất kỳ bài viết nào (không kiểm tra ownership).</summary>
        public static void AdminDeletePost(int postId)
        {
            using (var conn = GetConnection())
            {
                // Lấy userId để update PostsCount sau
                int ownerId = 0;
                using (var cmd = new SqlCommand("SELECT UserId FROM Posts WHERE PostId=@P", conn))
                {
                    cmd.Parameters.AddWithValue("@P", postId);
                    var obj = cmd.ExecuteScalar();
                    if (obj != null) ownerId = (int)obj;
                }

                foreach (var sql in new[]
                {
                    "UPDATE u SET RepostsCount = CASE WHEN ISNULL(u.RepostsCount,0) > 0 THEN u.RepostsCount - 1 ELSE 0 END " +
                        "FROM Users u WHERE u.UserId IN (SELECT UserId FROM Reposts WHERE PostId=@P)",
                    "DELETE FROM Reposts    WHERE PostId=@P",
                    "DELETE FROM Likes      WHERE PostId=@P",
                    "DELETE FROM Saves      WHERE PostId=@P",
                    "DELETE FROM Comments   WHERE PostId=@P",
                    "DELETE FROM PostImages WHERE PostId=@P",
                    "DELETE FROM Posts      WHERE PostId=@P"
                })
                {
                    using (var cmd = new SqlCommand(sql, conn))
                    {
                        cmd.Parameters.AddWithValue("@P", postId);
                        cmd.ExecuteNonQuery();
                    }
                }

                if (ownerId > 0)
                    UpdateUserPostsCount(ownerId);
            }
        }
        /// <summary>Danh sách bình luận cho trang admin (mới nhất trước); q lọc theo nội dung hoặc username.</summary>
        public static AdminCommentPage AdminGetComments(int page, int limit, string q)
        {
            if (page < 1) page = 1;
            if (limit < 1 || limit > 50) limit = 20;
            string like = null;
            if (!string.IsNullOrWhiteSpace(q))
            {
                var t = q.Trim();
                if (t.Length > 100) t = t.Substring(0, 100);
                like = "%" + t.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_").Replace("[", "\\[") + "%";
            }
            const string whereSql = " WHERE (@Like IS NULL OR c.Content LIKE @Like ESCAPE '\\' OR u.Username LIKE @Like ESCAPE '\\') ";
            const string fromSql = " FROM Comments c INNER JOIN Users u ON u.UserId = c.UserId INNER JOIN Posts p ON p.PostId = c.PostId ";
            var result = new AdminCommentPage();
            using (var conn = GetConnection())
            {
                using (var cmd = new SqlCommand("SELECT COUNT(1)" + fromSql + whereSql, conn))
                {
                    cmd.Parameters.Add("@Like", SqlDbType.NVarChar, 250).Value = (object)like ?? DBNull.Value;
                    result.Total = Convert.ToInt32(cmd.ExecuteScalar());
                }
                const string sql = @"SELECT c.CommentId, c.PostId, c.ParentId, LEFT(c.Content, 500) AS Content, c.CreatedAt,
                       u.UserId, u.Username, u.FullName,
                       ISNULL(NULLIF(p.Title, N''), LEFT(ISNULL(p.Content, N''), 60)) AS PostTitle";
                using (var cmd = new SqlCommand(sql + fromSql + whereSql +
                    " ORDER BY c.CreatedAt DESC, c.CommentId DESC OFFSET @Off ROWS FETCH NEXT @Lim ROWS ONLY", conn))
                {
                    cmd.Parameters.Add("@Like", SqlDbType.NVarChar, 250).Value = (object)like ?? DBNull.Value;
                    cmd.Parameters.Add("@Off", SqlDbType.Int).Value = (page - 1) * limit;
                    cmd.Parameters.Add("@Lim", SqlDbType.Int).Value = limit;
                    using (var r = cmd.ExecuteReader())
                    {
                        while (r.Read())
                        {
                            result.Items.Add(new AdminCommentDto
                            {
                                CommentId = r.GetInt32(0),
                                PostId = r.GetInt32(1),
                                ParentId = r.IsDBNull(2) ? (int?)null : r.GetInt32(2),
                                Content = r.IsDBNull(3) ? "" : r.GetString(3),
                                CreatedAt = r.IsDBNull(4) ? DateTime.MinValue : r.GetDateTime(4),
                                UserId = r.GetInt32(5),
                                Username = r.GetString(6),
                                FullName = r.IsDBNull(7) ? "" : r.GetString(7),
                                PostTitle = r.IsDBNull(8) ? "" : r.GetString(8)
                            });
                        }
                    }
                }
            }
            return result;
        }

        /// <summary>
        /// Xóa bình luận bất kỳ (admin) cùng toàn bộ trả lời của nó (Comments.ParentId có FK không cascade nên phải xóa cả cây),
        /// rồi đồng bộ CommentsCount của bài. Trả false nếu bình luận không tồn tại.
        /// </summary>
        public static bool AdminDeleteComment(int commentId)
        {
            using (var conn = GetConnection())
            using (var tx = conn.BeginTransaction())
            {
                try
                {
                    int postId = 0;
                    using (var cmd = new SqlCommand("SELECT PostId FROM Comments WHERE CommentId=@C", conn, tx))
                    {
                        cmd.Parameters.AddWithValue("@C", commentId);
                        var obj = cmd.ExecuteScalar();
                        if (obj == null) { tx.Rollback(); return false; }
                        postId = (int)obj;
                    }

                    const string sql = @"
                        DECLARE @D TABLE (Id INT PRIMARY KEY);
                        ;WITH T AS (
                            SELECT CommentId FROM Comments WHERE CommentId = @C
                            UNION ALL
                            SELECT c.CommentId FROM Comments c INNER JOIN T ON c.ParentId = T.CommentId
                        )
                        INSERT INTO @D SELECT CommentId FROM T;
                        DELETE FROM CommentLikes WHERE CommentId IN (SELECT Id FROM @D);
                        DELETE FROM Comments WHERE CommentId IN (SELECT Id FROM @D);
                        UPDATE Posts SET CommentsCount = (SELECT COUNT(*) FROM Comments WHERE PostId = @P) WHERE PostId = @P;";
                    using (var cmd = new SqlCommand(sql, conn, tx))
                    {
                        cmd.Parameters.AddWithValue("@C", commentId);
                        cmd.Parameters.AddWithValue("@P", postId);
                        cmd.ExecuteNonQuery();
                    }
                    tx.Commit();
                    return true;
                }
                catch
                {
                    if (tx.Connection != null) tx.Rollback();
                    throw;
                }
            }
        }
        /// <summary>Thống kê tổng quan cho trang admin.</summary>
        public static AdminStatsDto AdminGetStats()
        {
            using (var conn = GetConnection())
            {
                const string sql = @"
            SELECT
                (SELECT COUNT(*) FROM Users)    AS TotalUsers,
                (SELECT COUNT(*) FROM Posts)    AS TotalPosts,
                (SELECT COUNT(*) FROM Likes)    AS TotalLikes,
                (SELECT COUNT(*) FROM Comments) AS TotalComments,
                (SELECT COUNT(*) FROM Posts WHERE CreatedAt >= CAST(GETUTCDATE() AS DATE)) AS PostsToday,
                (SELECT COUNT(*) FROM Users WHERE CreatedAt >= DATEADD(day,-7,GETUTCDATE())) AS NewUsersThisWeek";
                using (var cmd = new SqlCommand(sql, conn))
                using (var rd = cmd.ExecuteReader())
                {
                    if (rd.Read())
                    {
                        return new AdminStatsDto
                        {
                            TotalUsers = Convert.ToInt32(rd["TotalUsers"]),
                            TotalPosts = Convert.ToInt32(rd["TotalPosts"]),
                            TotalLikes = Convert.ToInt64(rd["TotalLikes"]),
                            TotalComments = Convert.ToInt64(rd["TotalComments"]),
                            PostsToday = Convert.ToInt32(rd["PostsToday"]),
                            NewUsersThisWeek = Convert.ToInt32(rd["NewUsersThisWeek"])
                        };
                    }
                    return new AdminStatsDto();
                }
            }
        }
        /// <summary>Thêm nhà hàng mới (admin).</summary>
        public static void AdminAddRestaurant(Restaurant r)
        {
            const string sql = @"
                INSERT INTO Restaurants (Name, Address, City, PriceRange, AvgRating, ReviewCount, CreatedAt)
                VALUES (@Name, @Addr, @City, @Price, 0, 0, GETUTCDATE())";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@Name", r.Name);
                cmd.Parameters.AddWithValue("@Addr", (object)r.Address ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@City", (object)r.City ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@Price", (object)r.PriceRange ?? DBNull.Value);
                cmd.ExecuteNonQuery();
            }
        }
        /// <summary>Cập nhật thông tin nhà hàng (admin).</summary>
        public static void AdminUpdateRestaurant(int id, Restaurant r)
        {
            const string sql = @"
                UPDATE Restaurants SET
                    Name       = @Name,
                    Address    = @Addr,
                    City       = @City,
                    PriceRange = @Price
                WHERE RestaurantId = @Id";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@Id", id);
                cmd.Parameters.AddWithValue("@Name", r.Name);
                cmd.Parameters.AddWithValue("@Addr", (object)r.Address ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@City", (object)r.City ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@Price", (object)r.PriceRange ?? DBNull.Value);
                cmd.ExecuteNonQuery();
            }
        }
        /// <summary>Xóa nhà hàng (admin).</summary>
        public static void AdminDeleteRestaurant(int id)
        {
            const string sql = "DELETE FROM Restaurants WHERE RestaurantId = @Id";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@Id", id);
                cmd.ExecuteNonQuery();
            }
        }
        // =============================================
        //  PRIVATE HELPERS
        // =============================================

        private static void UpdateUserPostsCount(int userId)
        {
            const string sql = "UPDATE Users SET PostsCount=(SELECT COUNT(*) FROM Posts WHERE UserId=@U) WHERE UserId=@U";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@U", userId);
                cmd.ExecuteNonQuery();
            }
        }

        private static List<PostImageDto> GetPostImages(SqlConnection conn, int postId)
        {
            const string sql = "SELECT ImageUrl FROM PostImages WHERE PostId=@P ORDER BY DisplayOrder";
            var list = new List<PostImageDto>();
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@P", postId);
                using (var r = cmd.ExecuteReader())
                {
                    while (r.Read())
                    {
                        list.Add(new PostImageDto
                        {
                            Url = r.IsDBNull(0) ? null : r.GetString(0),
                            Emoji = "🍽️",
                            ColorClass = "img-warm"
                        });
                    }
                }
            }
            return list;
        }

        private static void FillInteractionState(SqlConnection conn, int postId, int userId, PostDto post)
        {
            if (userId <= 0) return;

            const string likeSql = "SELECT COUNT(1) FROM Likes WHERE PostId=@P AND UserId=@U";
            using (var cmd = new SqlCommand(likeSql, conn))
            {
                cmd.Parameters.AddWithValue("@P", postId);
                cmd.Parameters.AddWithValue("@U", userId);
                post.IsLiked = (int)cmd.ExecuteScalar() > 0;
            }

            const string saveSql = "SELECT COUNT(1) FROM Saves WHERE PostId=@P AND UserId=@U";
            using (var cmd = new SqlCommand(saveSql, conn))
            {
                cmd.Parameters.AddWithValue("@P", postId);
                cmd.Parameters.AddWithValue("@U", userId);
                post.IsSaved = (int)cmd.ExecuteScalar() > 0;
            }
        }

        private static PostDto MapPostDto(SqlDataReader r)
        {
            var postType = r.GetString(r.GetOrdinal("PostType"));
            var recipeDataRaw = r.IsDBNull(r.GetOrdinal("RecipeData")) ? null : r.GetString(r.GetOrdinal("RecipeData"));
            var locName = r.IsDBNull(r.GetOrdinal("LocationName")) ? null : r.GetString(r.GetOrdinal("LocationName"));
            var locAddr = r.IsDBNull(r.GetOrdinal("LocationAddress")) ? null : r.GetString(r.GetOrdinal("LocationAddress"));

            PostRecipeDto recipe = null;
            if (postType == "recipe" && !string.IsNullOrEmpty(recipeDataRaw))
            {
                try { recipe = JsonConvert.DeserializeObject<PostRecipeDto>(recipeDataRaw); }
                catch { /* ignore */ }
            }

            return new PostDto
            {
                Id = r.GetInt32(r.GetOrdinal("PostId")).ToString(),
                Type = postType,
                Title = r.IsDBNull(r.GetOrdinal("Title")) ? null : r.GetString(r.GetOrdinal("Title")),
                Content = r.IsDBNull(r.GetOrdinal("Content")) ? null : r.GetString(r.GetOrdinal("Content")),
                CreatedAt = r.GetDateTime(r.GetOrdinal("CreatedAt")),
                LikesCount = r.GetInt32(r.GetOrdinal("LikesCount")),
                CommentsCount = r.GetInt32(r.GetOrdinal("CommentsCount")),
                SavesCount = r.GetInt32(r.GetOrdinal("SavesCount")),
                Author = new PostAuthorDto
                {
                    UserId = r.GetInt32(r.GetOrdinal("UserId")),
                    Name = r.GetString(r.GetOrdinal("FullName")),
                    Username = r.GetString(r.GetOrdinal("Username")),
                    AvatarUrl = r.IsDBNull(r.GetOrdinal("AvatarUrl")) ? null : r.GetString(r.GetOrdinal("AvatarUrl"))
                },
                Location = string.IsNullOrEmpty(locName) ? null : new PostLocationDto { Name = locName, Address = locAddr },
                Recipe = recipe,
                Category = ReadOptionalString(r, "Category"),
                Images = new List<PostImageDto>()
            };
        }

        // Đọc cột tùy chọn: các câu SELECT cũ (admin, repost...) có thể không chọn cột này => trả null thay vì ném lỗi.
        private static string ReadOptionalString(SqlDataReader r, string column)
        {
            for (int i = 0; i < r.FieldCount; i++)
            {
                if (string.Equals(r.GetName(i), column, StringComparison.OrdinalIgnoreCase))
                    return r.IsDBNull(i) ? null : r.GetString(i);
            }
            return null;
        }

        private static User MapUser(SqlDataReader r)
        {
            return new User
            {
                UserId = r.GetInt32(r.GetOrdinal("UserId")),
                Username = r.GetString(r.GetOrdinal("Username")),
                PasswordHash = r.GetString(r.GetOrdinal("PasswordHash")),
                Email = r.GetString(r.GetOrdinal("Email")),
                FullName = r.GetString(r.GetOrdinal("FullName")),
                AvatarUrl = r.IsDBNull(r.GetOrdinal("AvatarUrl")) ? null : r.GetString(r.GetOrdinal("AvatarUrl")),
                Bio = r.IsDBNull(r.GetOrdinal("Bio")) ? null : r.GetString(r.GetOrdinal("Bio")),
                Location = r.IsDBNull(r.GetOrdinal("Location")) ? null : r.GetString(r.GetOrdinal("Location")),
                CreatedAt = r.GetDateTime(r.GetOrdinal("CreatedAt")),
                Role = r.IsDBNull(r.GetOrdinal("Role")) || string.IsNullOrWhiteSpace(r.GetString(r.GetOrdinal("Role")))
                    ? "user"
                    : r.GetString(r.GetOrdinal("Role")).Trim().ToLowerInvariant()
            };
        }

        private static Restaurant MapRestaurant(SqlDataReader r)
        {
            return new Restaurant
            {
                RestaurantId = r.GetInt32(r.GetOrdinal("RestaurantId")),
                Name = r.GetString(r.GetOrdinal("Name")),
                Address = r.IsDBNull(r.GetOrdinal("Address")) ? null : r.GetString(r.GetOrdinal("Address")),
                City = r.IsDBNull(r.GetOrdinal("City")) ? null : r.GetString(r.GetOrdinal("City")),
                District = r.IsDBNull(r.GetOrdinal("District")) ? null : r.GetString(r.GetOrdinal("District")),
                Latitude = r.IsDBNull(r.GetOrdinal("Latitude")) ? (double?)null : r.GetDouble(r.GetOrdinal("Latitude")),
                Longitude = r.IsDBNull(r.GetOrdinal("Longitude")) ? (double?)null : r.GetDouble(r.GetOrdinal("Longitude")),
                Phone = r.IsDBNull(r.GetOrdinal("Phone")) ? null : r.GetString(r.GetOrdinal("Phone")),
                OpeningHours = r.IsDBNull(r.GetOrdinal("OpeningHours")) ? null : r.GetString(r.GetOrdinal("OpeningHours")),
                PriceRange = r.IsDBNull(r.GetOrdinal("PriceRange")) ? null : r.GetString(r.GetOrdinal("PriceRange")),
                AvgRating = r.GetDouble(r.GetOrdinal("AvgRating")),
                ReviewCount = r.GetInt32(r.GetOrdinal("ReviewCount")),
                CreatedAt = r.GetDateTime(r.GetOrdinal("CreatedAt"))
            };
        }
        public static void UpdateUserProfile(int userId, string fullName, string bio, string location)
        {
            using (var conn = GetConnection())
            {
                const string sql = @"
            UPDATE Users SET
                FullName  = @F,
                Bio       = @B,
                Location  = @L,
                UpdatedAt = GETUTCDATE()
            WHERE UserId = @U";
                using (var cmd = new SqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("@F", (object)fullName ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@B", (object)bio ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@L", (object)location ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@U", userId);
                    cmd.ExecuteNonQuery();
                }
            }
        }

        // Đặt ảnh đại diện (url = null để gỡ ảnh, quay về chữ cái đầu).
        public static void SetUserAvatar(int userId, string url)
        {
            const string sql = "UPDATE Users SET AvatarUrl = @V, UpdatedAt = GETUTCDATE() WHERE UserId = @U";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@V", (object)url ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@U", userId);
                cmd.ExecuteNonQuery();
            }
        }

        // Đặt ảnh bìa (url = null để gỡ ảnh, quay về nền gradient mặc định).
        public static void SetUserCover(int userId, string url)
        {
            const string sql = "UPDATE Users SET CoverUrl = @V, UpdatedAt = GETUTCDATE() WHERE UserId = @U";
            using (var conn = GetConnection())
            using (var cmd = new SqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("@V", (object)url ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@U", userId);
                cmd.ExecuteNonQuery();
            }
        }
    }
}