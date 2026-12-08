using System;
using System.Net;
using System.Threading;
using System.Security.Claims;
using System.Web.Http;
using FoodieProject.Helpers;
using FoodieProject.Models;

namespace FoodieProject.Controllers
{

    /// <summary>
    /// GET  /api/posts/feed?type=foryou|following|recipe|review  – Feed trang chủ
    ///        (type=recipe còn nhận: category=&lt;slug&gt;, sort=latest|likes; cursor phân trang)
    /// GET  /api/posts/trending?range=day|week&amp;limit=&amp;type=      – Thịnh hành theo điểm (ẩn danh được)
    /// GET  /api/posts/search?q=...                               – Tìm kiếm (ẩn danh được)
    /// GET  /api/posts/user/{id}                                  – Bài của user X
    /// GET  /api/posts/{id}                                       – Chi tiết 1 bài
    /// POST /api/posts                                            – Đăng bài mới
    /// POST /api/posts/{id}/like                                  – Toggle like
    /// POST /api/posts/{id}/save                                  – Toggle save
    /// GET  /api/posts/{id}/comments                              – Lấy bình luận
    /// POST /api/posts/{id}/comments                              – Thêm bình luận
    /// POST /api/posts/{postId}/comments/{commentId}/like         – Toggle like bình luận
    /// GET  /api/posts/saved                                      – Bài đã lưu (cần JWT)
    /// </summary>
    [RoutePrefix("api/posts")]
    public class PostsController : ApiController
    {
        // ── GET /api/posts/feed ───────────────────────────────────────
        [HttpGet]
        [Route("feed")]
        [AllowAnonymous]
        public IHttpActionResult GetFeed(string type = "foryou", int limit = 20, string cursor = null,
            string category = null, string sort = null)
        {
            int currentUserId = TryGetUserId();

            // "following" yêu cầu đăng nhập
            if (type == "following" && currentUserId <= 0)
                return Content(HttpStatusCode.Unauthorized,
                    new { error = "Vui lòng đăng nhập để xem bài từ người đang theo dõi." });

            try
            {
                var page = DatabaseHelper.GetFeedPostsPage(currentUserId, type, ClampLimit(limit), cursor, category, sort);
                return Ok(new { success = true, data = page.Items, count = page.Items.Count, nextCursor = page.NextCursor, hasMore = page.HasMore });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
            catch (Exception ex)
            {
                return InternalServerError(ex);
            }
        }

        // ── GET /api/posts/trending?range=day|week&limit=&type= ──────
        // Điểm = likes + 2*bình luận + 2*lưu phát sinh trong khoảng (có suy giảm theo tuổi tương tác).
        // Ẩn danh được gọi; có JWT thì trả thêm isLiked/isSaved.
        [HttpGet]
        [Route("trending")]
        [AllowAnonymous]
        public IHttpActionResult GetTrending(string range = "day", int limit = 8, string type = null)
        {
            try
            {
                int currentUserId = TryGetUserId();
                var items = DatabaseHelper.GetTrendingPosts(currentUserId, range, ClampTrendingLimit(limit), type);
                return Ok(new
                {
                    success = true,
                    range = string.IsNullOrWhiteSpace(range) ? "day" : range.Trim().ToLowerInvariant(),
                    data = items,
                    count = items.Count
                });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
            catch (Exception ex)
            {
                return InternalServerError(ex);
            }
        }

        // limit thịnh hành hợp lệ: 1..30 (mặc định 8)
        private static int ClampTrendingLimit(int limit)
        {
            if (limit < 1) return 8;
            return Math.Min(limit, 30);
        }

        // limit hợp lệ: 1..50
        private static int ClampLimit(int limit)
        {
            if (limit < 1) return 20;
            return Math.Min(limit, 50);
        }

        // ── GET /api/posts/saved ──────────────────────────────────────
        [HttpGet]
        [Route("saved")]
        [Authorize]
        public IHttpActionResult GetSaved(int? limit = null, string cursor = null)
        {
            try
            {
                int userId = GetCurrentUserId();
                // Không truyền limit/cursor: trả toàn bộ như trước (tương thích ngược).
                int? effLimit = (limit.HasValue || !string.IsNullOrWhiteSpace(cursor)) ? ClampLimit(limit ?? 20) : (int?)null;
                var page = DatabaseHelper.GetSavedPostsPage(userId, effLimit, cursor);
                return Ok(new { success = true, data = page.Items, count = page.Items.Count, nextCursor = page.NextCursor, hasMore = page.HasMore });
            }
            catch (UnauthorizedAccessException)
            {
                return Unauthorized();
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // ── GET /api/posts/user/{id} ──────────────────────────────────
        [HttpGet]
        [Route("user/{id:int}")]
        [AllowAnonymous]
        public IHttpActionResult GetUserPosts(int id, int? limit = null, string cursor = null)
        {
            int currentUserId = TryGetUserId();
            try
            {
                int? effLimit = (limit.HasValue || !string.IsNullOrWhiteSpace(cursor)) ? ClampLimit(limit ?? 20) : (int?)null;
                var page = DatabaseHelper.GetPostsByUserPage(id, currentUserId, effLimit, cursor);
                return Ok(new { success = true, data = page.Items, count = page.Items.Count, nextCursor = page.NextCursor, hasMore = page.HasMore });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
            catch (Exception ex)
            {
                return InternalServerError(ex);
            }
        }

        // ── GET /api/posts/{id} ───────────────────────────────────────
        [HttpGet]
        [Route("{id:int}")]
        [AllowAnonymous]
        public IHttpActionResult GetPost(int id)
        {
            int currentUserId = TryGetUserId();
            var post = DatabaseHelper.GetPostById(id, currentUserId);

            if (post == null)
                return Content(HttpStatusCode.NotFound, new { error = "Bài viết không tồn tại." });

            return Ok(new { success = true, data = post });
        }

        // ── POST /api/posts ───────────────────────────────────────────
        [HttpPost]
        [Route("")]
        [Authorize]
        public IHttpActionResult CreatePost([FromBody] CreatePostRequest req)
        {
            if (req == null)
                return BadRequest("Dữ liệu không hợp lệ.");

            // Chỉ cần có content HOẶC title – không bắt buộc ảnh
            if (string.IsNullOrWhiteSpace(req.Content) && string.IsNullOrWhiteSpace(req.Title))
                return BadRequest("Vui lòng nhập nội dung hoặc tiêu đề bài viết.");

            // Validate PostType
            var validTypes = new[] { "recipe", "review", "photo", "video", "location" };
            if (string.IsNullOrEmpty(req.PostType) || Array.IndexOf(validTypes, req.PostType) < 0)
                req.PostType = "photo";

            if (req.RestaurantId.HasValue && req.RestaurantId.Value <= 0)
                return BadRequest("RestaurantId không hợp lệ.");

            try
            {
                // Danh mục: chỉ cho bài recipe và phải nằm trong bảng Categories (sai => 400, không ghi gì vào DB).
                req.Category = DatabaseHelper.ResolveCategory(req.Category, req.PostType);

                int userId = GetCurrentUserId();
                // Bài gắn nhà hàng chỉ hợp lệ khi nhà hàng tồn tại và người đăng được phép thấy (public/chủ quán/admin).
                if (req.RestaurantId.HasValue &&
                    !RestaurantRepository.CanView(req.RestaurantId.Value, userId, DatabaseHelper.IsAdmin(userId)))
                    return BadRequest("Nhà hàng không tồn tại hoặc chưa được công khai.");
                int postId = DatabaseHelper.CreatePost(userId, req);
                var post = DatabaseHelper.GetPostById(postId, userId);

                return Content(HttpStatusCode.Created, new { success = true, data = post });
            }
            catch (UnauthorizedAccessException)
            {
                return Unauthorized();
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
            catch (Exception ex)
            {
                return InternalServerError(ex);
            }
        }

        // ── POST /api/posts/{id}/like ─────────────────────────────────
        [HttpPost]
        [Route("{id:int}/like")]
        [Authorize]
        public IHttpActionResult ToggleLike(int id)
        {
            try
            {
                int userId = GetCurrentUserId();
                bool isLiked = DatabaseHelper.ToggleLike(id, userId);
                var post = DatabaseHelper.GetPostById(id, userId);

                return Ok(new
                {
                    success = true,
                    isLiked = isLiked,
                    likesCount = post?.LikesCount ?? 0
                });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // ── POST /api/posts/{id}/save ─────────────────────────────────
        [HttpPost]
        [Route("{id:int}/save")]
        [Authorize]
        public IHttpActionResult ToggleSave(int id)
        {
            try
            {
                int userId = GetCurrentUserId();
                bool isSaved = DatabaseHelper.ToggleSave(id, userId);
                var post = DatabaseHelper.GetPostById(id, userId);

                return Ok(new
                {
                    success = true,
                    isSaved = isSaved,
                    savesCount = post?.SavesCount ?? 0
                });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // ── GET /api/posts/{id}/comments ──────────────────────────────
        [HttpGet]
        [Route("{id:int}/comments")]
        [AllowAnonymous]
        public IHttpActionResult GetComments(int id)
        {
            try
            {
                // GET vẫn công khai; nếu có JWT hợp lệ thì trả thêm trạng thái người dùng đã like hay chưa.
                var comments = DatabaseHelper.GetComments(id, TryGetUserId());
                return Ok(new { success = true, data = comments, count = DatabaseHelper.GetCommentCount(id) });
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // ── POST /api/posts/{postId}/comments/{commentId}/like ───────
        [HttpPost]
        [Route("{postId:int}/comments/{commentId:int}/like")]
        [Authorize]
        public IHttpActionResult ToggleCommentLike(int postId, int commentId)
        {
            try
            {
                int userId = GetCurrentUserId();
                var result = DatabaseHelper.ToggleCommentLike(postId, commentId, userId);
                if (result == null)
                    return Content(HttpStatusCode.NotFound, new { error = "Bình luận không tồn tại hoặc không thuộc bài viết này." });

                return Ok(new
                {
                    success = true,
                    isLiked = result.IsLiked,
                    likesCount = result.LikesCount
                });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // ── POST /api/posts/{id}/comments ─────────────────────────────
        [HttpPost]
        [Route("{id:int}/comments")]
        [Authorize]
        public IHttpActionResult AddComment(int id, [FromBody] CreateCommentRequest req)
        {
            if (req == null)
                return BadRequest("Dữ liệu bình luận không hợp lệ.");

            var content = (req.Content ?? string.Empty).Trim();
            if (content.Length == 0)
                return BadRequest("Nội dung bình luận không được để trống.");
            if (content.Length > 1000)
                return BadRequest("Bình luận không được vượt quá 1000 ký tự.");

            try
            {
                int userId = GetCurrentUserId();
                if (req.ParentId.HasValue && req.ParentId.Value <= 0)
                    return BadRequest("Bình luận được trả lời không hợp lệ.");

                var comment = DatabaseHelper.AddComment(id, userId, content, req.ParentId);
                if (comment == null)
                    return Content(HttpStatusCode.NotFound, new { error = "Không tìm thấy bình luận gốc trong bài viết này." });
                return Content(HttpStatusCode.Created, new { success = true, data = comment });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // ── Helpers ───────────────────────────────────────────────────
        private int GetCurrentUserId()
        {
            return JwtHelper.GetUserIdFromPrincipal(
                Thread.CurrentPrincipal as ClaimsPrincipal
                ?? System.Web.HttpContext.Current?.User as ClaimsPrincipal
            );
        }

        private int TryGetUserId()
        {
            try { return GetCurrentUserId(); }
            catch { return 0; }
        }

        // ── POST /api/posts/{id}/images ───────────────────────────────
        [HttpPost]
        [Route("{id:int}/images")]
        [Authorize]
        public IHttpActionResult AddImage(int id, [FromBody] AddImageRequest req)
        {
            if (req == null || string.IsNullOrWhiteSpace(req.ImageUrl))
                return BadRequest("URL ảnh không hợp lệ.");
            try
            {
                int userId = GetCurrentUserId();
                var post = DatabaseHelper.GetPostById(id, userId);
                if (post == null) return NotFound();
                if (post.Author == null || post.Author.UserId != userId)
                    return Content(HttpStatusCode.Forbidden, new { error = "Bạn không có quyền thêm ảnh vào bài này." });
                DatabaseHelper.AddPostImage(id, req.ImageUrl, req.DisplayOrder);
                return Ok(new { success = true });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }
        // POST /api/posts/{id}/images/upload
        [HttpPost]
        [Route("{id:int}/images/upload")]
        [Authorize]
        public IHttpActionResult UploadImage(int id, [FromBody] UploadImageRequest req)
        {
            if (req == null || string.IsNullOrWhiteSpace(req.Base64))
                return BadRequest("Không có dữ liệu ảnh.");
            try
            {
                int userId = GetCurrentUserId();
                var post = DatabaseHelper.GetPostById(id, userId);
                if (post == null) return NotFound();
                if (post.Author == null || post.Author.UserId != userId)
                    return Content(HttpStatusCode.Forbidden, new { error = "Bạn không có quyền thêm ảnh vào bài này." });

                // Decode base64 → lưu file vào ~/Uploads/Posts/
                byte[] bytes;
                try { bytes = Convert.FromBase64String(req.Base64); }
                catch (FormatException) { return BadRequest("Dữ liệu ảnh không hợp lệ."); }
                if (bytes.Length == 0 || bytes.Length > 8 * 1024 * 1024)
                    return BadRequest("Ảnh phải có dung lượng từ 1 byte đến 8MB.");
                string mime = (req.MimeType ?? "").ToLowerInvariant();
                if (!mime.StartsWith("image/"))
                    return BadRequest("Chỉ chấp nhận tệp ảnh.");
                string ext = (req.MimeType ?? "").Contains("png") ? ".png"
                           : (req.MimeType ?? "").Contains("gif") ? ".gif" : ".jpg";
                string fileName = $"post_{id}_{Guid.NewGuid().ToString("N")}{ext}";
                string folder = System.Web.HttpContext.Current.Server.MapPath("~/Uploads/Posts/");

                if (!System.IO.Directory.Exists(folder))
                    System.IO.Directory.CreateDirectory(folder);

                System.IO.File.WriteAllBytes(System.IO.Path.Combine(folder, fileName), bytes);

                string imageUrl = "/Uploads/Posts/" + fileName;
                DatabaseHelper.AddPostImage(id, imageUrl, req.DisplayOrder);

                return Ok(new { success = true, imageUrl });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }
        // DELETE /api/posts/{id}
        [HttpDelete]
        [Route("{id:int}")]
        [Authorize]
        public IHttpActionResult DeletePost(int id)
        {
            try
            {
                int userId = GetCurrentUserId();
                bool ok = DatabaseHelper.DeletePost(id, userId);
                if (!ok) return Content(HttpStatusCode.Forbidden,
                    new { error = "Bạn không có quyền xóa bài này." });
                return Ok(new { success = true });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // PUT /api/posts/{id}  – thay thế toàn bộ title/content/recipeData/địa điểm; riêng category: null = giữ nguyên.
        [HttpPut]
        [Route("{id:int}")]
        [Authorize]
        public IHttpActionResult UpdatePost(int id, [FromBody] UpdatePostRequest req)
        {
            if (req == null) return BadRequest("Dữ liệu không hợp lệ.");
            try
            {
                int userId = GetCurrentUserId();
                var post = DatabaseHelper.UpdatePost(id, userId, req);
                if (post == null) return Content(HttpStatusCode.Forbidden,
                    new { error = "Bạn không có quyền sửa bài này." });
                return Ok(new { success = true, data = post });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (ArgumentException ex) { return BadRequest(ex.Message); }
            catch (Exception ex) { return InternalServerError(ex); }
        }
        // GET /api/posts/search?q=...&type=...&limit=20&cursor=...
        [HttpGet]
        [Route("search")]
        [AllowAnonymous]
        public IHttpActionResult Search(string q = "", string type = null, int limit = 20, string cursor = null)
        {
            if (string.IsNullOrWhiteSpace(q))
                return BadRequest("Vui lòng nhập từ khóa tìm kiếm.");
            try
            {
                int currentUserId = TryGetUserId();
                var page = DatabaseHelper.SearchPostsPage(currentUserId, q.Trim(), type, ClampLimit(limit), cursor);
                return Ok(new { success = true, data = page.Items, count = page.Items.Count, query = q, nextCursor = page.NextCursor, hasMore = page.HasMore });
            }
            catch (ArgumentException ex) { return BadRequest(ex.Message); }
            catch (Exception ex) { return InternalServerError(ex); }
        }
        // POST /api/posts/{id}/repost
        [HttpPost]
        [Route("{id:int}/repost")]
        [Authorize]
        public IHttpActionResult ToggleRepost(int id, [FromBody] RepostRequest req)
        {
            try
            {
                int userId = GetCurrentUserId();
                string comment = req?.Comment;
                bool isReposted = DatabaseHelper.ToggleRepost(id, userId, comment);
                return Ok(new { success = true, isReposted });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // GET /api/posts/reposts/user/{id}
        [HttpGet]
        [Route("reposts/user/{id:int}")]
        [AllowAnonymous]
        public IHttpActionResult GetUserReposts(int id)
        {
            int currentUserId = TryGetUserId();
            try
            {
                var posts = DatabaseHelper.GetUserReposts(id, currentUserId);
                return Ok(new { success = true, data = posts, count = posts.Count });
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }
    }   // ← đóng class PostsController
}       // ← đóng namespace