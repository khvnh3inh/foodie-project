using System;
using System.IO;
using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Security.Claims;
using System.Threading;
using System.Web.Http;
using FoodieProject.Helpers;
using FoodieProject.Models;

namespace FoodieProject.Controllers
{
    /// <summary>
    /// API Users: profile, follow/unfollow.
    /// Yêu cầu JWT token.
    /// </summary>
    [RoutePrefix("api/users")]
    public class UserController : ApiController
    {
        // GET /api/users/profile
        [HttpGet]
        [Route("profile")]
        public IHttpActionResult GetMyProfile()
        {
            try
            {
                int userId = GetCurrentUserId();
                var profile = DatabaseHelper.GetUserProfile(userId);
                if (profile == null) return NotFound();
                return Ok(profile);
            }
            catch (UnauthorizedAccessException)
            {
                return Unauthorized();
            }
        }

        // GET /api/users/profile/{id}
        [HttpGet]
        [Route("profile/{id:int}")]
        public IHttpActionResult GetUserProfile(int id)
        {
            var profile = DatabaseHelper.GetUserProfile(id);
            if (profile == null) return NotFound();

            bool isFollowing = false;
            try
            {
                int currentUserId = GetCurrentUserId();
                isFollowing = DatabaseHelper.IsFollowing(currentUserId, id);
            }
            catch { }

            return Ok(new
            {
                profile.UserId,
                profile.Username,
                profile.FullName,
                profile.AvatarUrl,
                profile.CoverUrl,
                profile.Bio,
                profile.CreatedAt,
                profile.FollowersCount,
                profile.FollowingCount,
                profile.PostsCount,
                IsFollowing = isFollowing
            });
        }

        // POST /api/users/follow/{id}
        [HttpPost]
        [Route("follow/{id:int}")]
        public IHttpActionResult ToggleFollow(int id)
        {
            try
            {
                int currentUserId = GetCurrentUserId();

                if (currentUserId == id)
                    return BadRequest("Không thể tự follow chính mình.");

                var targetUser = DatabaseHelper.GetUserById(id);
                if (targetUser == null)
                    return Content(HttpStatusCode.NotFound,
                        new { error = "Người dùng không tồn tại." });

                bool alreadyFollowing = DatabaseHelper.IsFollowing(currentUserId, id);

                if (alreadyFollowing)
                {
                    DatabaseHelper.UnfollowUser(currentUserId, id);
                    return Ok(new FollowResponse
                    {
                        IsFollowing = false,
                        Message = $"Đã bỏ theo dõi {targetUser.Username}."
                    });
                }
                else
                {
                    DatabaseHelper.FollowUser(currentUserId, id);
                    return Ok(new FollowResponse
                    {
                        IsFollowing = true,
                        Message = $"Đã theo dõi {targetUser.Username}."
                    });
                }
            }
            catch (UnauthorizedAccessException)
            {
                return Unauthorized();
            }
        }
        // GET /api/users/{id}/followers  — danh sách người theo dõi
        [HttpGet]
        [Route("{id:int}/followers")]
        public IHttpActionResult GetFollowers(int id) { return FollowList(id, true); }

        // GET /api/users/{id}/following  — danh sách đang theo dõi
        [HttpGet]
        [Route("{id:int}/following")]
        public IHttpActionResult GetFollowing(int id) { return FollowList(id, false); }

        private IHttpActionResult FollowList(int id, bool followers)
        {
            if (DatabaseHelper.GetUserById(id) == null)
                return Content(HttpStatusCode.NotFound, new { error = "Người dùng không tồn tại." });

            int viewerId = 0;
            try { viewerId = GetCurrentUserId(); } catch { }

            return Ok(new { data = DatabaseHelper.GetFollowList(id, viewerId, followers) });
        }

        // PUT /api/users/profile
        [HttpPut]
        [Route("profile")]
        [Authorize]
        public IHttpActionResult UpdateProfile([FromBody] UpdateProfileRequest req)
        {
            if (req == null) return BadRequest("Dữ liệu không hợp lệ.");
            try
            {
                int userId = GetCurrentUserId();
                DatabaseHelper.UpdateUserProfile(userId, req.FullName, req.Bio, req.Location);
                var profile = DatabaseHelper.GetUserProfile(userId);
                return Ok(profile);
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // ═══════════════════════════════════════════════════════════
        //  ẢNH ĐẠI DIỆN & ẢNH BÌA
        //  Nhận ảnh dạng base64 (cùng kiểu UploadImageRequest với upload ảnh bài viết),
        //  kiểm tra chữ ký tệp thật (không tin MIME do client gửi), lưu vào
        //  ~/Uploads/Avatars/ hoặc ~/Uploads/Covers/ với tên do server sinh.
        // ═══════════════════════════════════════════════════════════
        private const int MaxAvatarBytes = 3 * 1024 * 1024;
        private const int MaxCoverBytes = 5 * 1024 * 1024;

        // POST /api/users/profile/avatar
        [HttpPost]
        [Route("profile/avatar")]
        [Authorize]
        public IHttpActionResult UploadAvatar([FromBody] UploadImageRequest req)
        {
            try
            {
                int userId = GetCurrentUserId();
                var current = DatabaseHelper.GetUserById(userId);
                if (current == null) return NotFound();

                string url; IHttpActionResult error;
                if (!TrySaveProfileImage(req, userId, "Avatars", "avatar", MaxAvatarBytes, out url, out error))
                    return error;

                DatabaseHelper.SetUserAvatar(userId, url);
                DeleteOldProfileImage(current.AvatarUrl, "Avatars");
                return Ok(new { avatarUrl = url });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // DELETE /api/users/profile/avatar  – gỡ ảnh, quay về chữ cái đầu
        [HttpDelete]
        [Route("profile/avatar")]
        [Authorize]
        public IHttpActionResult RemoveAvatar()
        {
            try
            {
                int userId = GetCurrentUserId();
                var current = DatabaseHelper.GetUserById(userId);
                if (current == null) return NotFound();

                DatabaseHelper.SetUserAvatar(userId, null);
                DeleteOldProfileImage(current.AvatarUrl, "Avatars");
                return Ok(new { avatarUrl = (string)null });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // POST /api/users/profile/cover
        [HttpPost]
        [Route("profile/cover")]
        [Authorize]
        public IHttpActionResult UploadCover([FromBody] UploadImageRequest req)
        {
            try
            {
                int userId = GetCurrentUserId();
                var current = DatabaseHelper.GetUserProfile(userId);
                if (current == null) return NotFound();

                string url; IHttpActionResult error;
                if (!TrySaveProfileImage(req, userId, "Covers", "cover", MaxCoverBytes, out url, out error))
                    return error;

                DatabaseHelper.SetUserCover(userId, url);
                DeleteOldProfileImage(current.CoverUrl, "Covers");
                return Ok(new { coverUrl = url });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // DELETE /api/users/profile/cover  – gỡ ảnh bìa, quay về nền gradient mặc định
        [HttpDelete]
        [Route("profile/cover")]
        [Authorize]
        public IHttpActionResult RemoveCover()
        {
            try
            {
                int userId = GetCurrentUserId();
                var current = DatabaseHelper.GetUserProfile(userId);
                if (current == null) return NotFound();

                DatabaseHelper.SetUserCover(userId, null);
                DeleteOldProfileImage(current.CoverUrl, "Covers");
                return Ok(new { coverUrl = (string)null });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // Giải mã + kiểm tra + ghi tệp. Trả false và gán error (JSON { error }) nếu không hợp lệ.
        private bool TrySaveProfileImage(UploadImageRequest req, int userId, string folderName, string prefix,
                                         int maxBytes, out string url, out IHttpActionResult error)
        {
            url = null; error = null;
            string maxText = (maxBytes / (1024 * 1024)) + "MB";

            if (req == null || string.IsNullOrWhiteSpace(req.Base64))
            {
                error = Content(HttpStatusCode.BadRequest, new { error = "Không có dữ liệu ảnh." });
                return false;
            }

            string b64 = req.Base64.Trim();
            if (b64.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
            {
                int comma = b64.IndexOf(',');
                if (comma >= 0) b64 = b64.Substring(comma + 1);
            }

            // Chặn chuỗi quá lớn trước khi giải mã để không tốn bộ nhớ vô ích.
            if (b64.Length > ((maxBytes / 3) + 2) * 4)
            {
                error = Content(HttpStatusCode.BadRequest, new { error = "Ảnh quá lớn, tối đa " + maxText + "." });
                return false;
            }

            byte[] bytes;
            try { bytes = Convert.FromBase64String(b64); }
            catch (FormatException)
            {
                error = Content(HttpStatusCode.BadRequest, new { error = "Dữ liệu ảnh không hợp lệ." });
                return false;
            }

            if (bytes.Length == 0 || bytes.Length > maxBytes)
            {
                error = Content(HttpStatusCode.BadRequest, new { error = "Ảnh phải có dung lượng tối đa " + maxText + "." });
                return false;
            }

            string ext = DetectImageExtension(bytes);
            if (ext == null)
            {
                error = Content(HttpStatusCode.BadRequest, new { error = "Chỉ chấp nhận ảnh JPG, PNG hoặc GIF." });
                return false;
            }

            string folder = System.Web.HttpContext.Current.Server.MapPath("~/Uploads/" + folderName + "/");
            Directory.CreateDirectory(folder);   // không lỗi nếu thư mục đã tồn tại

            string fileName = prefix + "_" + userId + "_" + Guid.NewGuid().ToString("N") + ext;
            File.WriteAllBytes(Path.Combine(folder, fileName), bytes);

            // Tên tệp luôn mới (có GUID) nên trình duyệt không bị kẹt ảnh cũ trong cache.
            url = "/Uploads/" + folderName + "/" + fileName;
            return true;
        }

        // Nhận diện loại ảnh theo byte đầu tệp: JPEG, PNG, GIF.
        private static string DetectImageExtension(byte[] b)
        {
            if (b.Length >= 3 && b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return ".jpg";
            if (b.Length >= 8 && b[0] == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47
                              && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) return ".png";
            if (b.Length >= 6 && b[0] == 0x47 && b[1] == 0x49 && b[2] == 0x46 && b[3] == 0x38
                              && (b[4] == 0x37 || b[4] == 0x39) && b[5] == 0x61) return ".gif";
            return null;
        }

        // Xóa tệp ảnh cũ do chính hệ thống lưu (chỉ trong đúng thư mục Uploads/<folder>/).
        private static void DeleteOldProfileImage(string oldUrl, string folderName)
        {
            try
            {
                string prefix = "/Uploads/" + folderName + "/";
                if (string.IsNullOrEmpty(oldUrl) || !oldUrl.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)) return;

                string fileName = Path.GetFileName(oldUrl.Substring(prefix.Length)); // chặn ../
                if (string.IsNullOrEmpty(fileName)) return;

                string path = Path.Combine(
                    System.Web.HttpContext.Current.Server.MapPath("~/Uploads/" + folderName + "/"), fileName);
                if (File.Exists(path)) File.Delete(path);
            }
            catch { /* dọn tệp cũ thất bại không được làm hỏng thao tác chính */ }
        }

        private int GetCurrentUserId()
        {
            var principal = Thread.CurrentPrincipal as ClaimsPrincipal
                         ?? System.Web.HttpContext.Current?.User as ClaimsPrincipal;
            if (principal == null)
                throw new UnauthorizedAccessException();
            return JwtHelper.GetUserIdFromPrincipal(principal);
        }
    }
}
