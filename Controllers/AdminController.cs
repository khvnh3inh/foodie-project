using System;
using System.Net;
using System.Net.Http;
using System.Security.Claims;
using System.Threading;
using System.Web.Http;
using FoodieProject.Helpers;
using FoodieProject.Models;

namespace FoodieProject.Controllers
{
    [RoutePrefix("api/admin")]

    [Authorize] // Bắt buộc phải cấu hình JWT Token hợp lệ
    public class AdminController : ApiController
    {
        // Hàm trợ giúp kiểm tra quyền hạn nội bộ
        private void ValidateAdminRole()
        {
            // Ưu tiên principal gắn với request của Web API; fallback cho các host legacy.
            var principal = User as ClaimsPrincipal
                         ?? System.Web.HttpContext.Current?.User as ClaimsPrincipal
                         ?? Thread.CurrentPrincipal as ClaimsPrincipal;

            if (principal == null || principal.Identity == null || !principal.Identity.IsAuthenticated)
                throw new HttpResponseException(Request.CreateErrorResponse(
                    HttpStatusCode.Unauthorized, "Vui lòng đăng nhập bằng tài khoản hợp lệ."));

            int userId;
            try
            {
                userId = JwtHelper.GetUserIdFromPrincipal(principal);
            }
            catch (UnauthorizedAccessException)
            {
                throw new HttpResponseException(Request.CreateErrorResponse(
                    HttpStatusCode.Unauthorized, "Token không chứa định danh người dùng hợp lệ."));
            }

            // Vai trò luôn được đọc lại từ database; tuyệt đối không tin role từ localStorage/JWT payload.
            if (!DatabaseHelper.IsAdmin(userId))
            {
                throw new HttpResponseException(Request.CreateErrorResponse(
                    HttpStatusCode.Forbidden, "Tài khoản này chưa được cấp quyền Quản trị viên."));
            }
        }

        // ═══════════════════════════════════════════
        //       QUẢN LÝ NHÀ HÀNG (RESTAURANTS)
        // ═══════════════════════════════════════════B
        [HttpPost]
        [Route("restaurants")]
        public IHttpActionResult AddRestaurant([FromBody] RestaurantAdminRequest restaurant)
        {
            ValidateAdminRole();
            string error = ValidateRestaurantRequest(restaurant);
            if (error != null) return BadRequest(error);
            try
            {
                var principal = User as ClaimsPrincipal ?? Thread.CurrentPrincipal as ClaimsPrincipal;
                var userId = JwtHelper.GetUserIdFromPrincipal(principal);
                var created = RestaurantRepository.AdminAdd(restaurant, userId);
                return Ok(new { success = true, message = "Thêm nhà hàng thành công.", data = created });
            }
            catch (ArgumentException ex) { return BadRequest(ex.Message); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        [HttpGet]
        [Route("restaurants")]
        public IHttpActionResult GetRestaurants()
        {
            ValidateAdminRole();
            try { return Ok(new { success = true, data = RestaurantRepository.GetAdminRestaurants() }); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        [HttpPut]
        [Route("restaurants/{id:int}")]
        public IHttpActionResult UpdateRestaurant(int id, [FromBody] RestaurantAdminRequest restaurant)
        {
            ValidateAdminRole();
            if (id <= 0) return BadRequest("ID nhà hàng không hợp lệ.");
            string error = ValidateRestaurantRequest(restaurant);
            if (error != null) return BadRequest(error);
            try
            {
                if (!RestaurantRepository.AdminUpdate(id, restaurant)) return NotFound();
                return Ok(new { success = true, message = "Cập nhật nhà hàng thành công." });
            }
            catch (ArgumentException ex) { return BadRequest(ex.Message); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        [HttpDelete]
        [Route("restaurants/{id:int}")]
        public IHttpActionResult DeleteRestaurant(int id)
        {
            ValidateAdminRole();
            if (id <= 0) return BadRequest("ID nhà hàng không hợp lệ.");
            try
            {
                if (!RestaurantRepository.AdminDelete(id)) return NotFound();
                return Ok(new { success = true, message = "Đã xóa nhà hàng." });
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        [HttpPost]
        [Route("restaurants/{id:int}/approve")]
        public IHttpActionResult ApproveRestaurant(int id)
        {
            ValidateAdminRole();
            if (id <= 0) return BadRequest("ID nhà hàng không hợp lệ.");
            try
            {
                if (!RestaurantRepository.SetApproval(id, "approved")) return NotFound();
                return Ok(new { success = true, message = "Đã duyệt và công khai nhà hàng." });
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        [HttpPost]
        [Route("restaurants/{id:int}/reject")]
        public IHttpActionResult RejectRestaurant(int id)
        {
            ValidateAdminRole();
            if (id <= 0) return BadRequest("ID nhà hàng không hợp lệ.");
            try
            {
                if (!RestaurantRepository.SetApproval(id, "rejected")) return NotFound();
                return Ok(new { success = true, message = "Đã từ chối nhà hàng." });
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        private static string ValidateRestaurantRequest(RestaurantAdminRequest restaurant)
        {
            if (restaurant == null) return "Dữ liệu nhà hàng không hợp lệ.";
            if (string.IsNullOrWhiteSpace(restaurant.Name) || restaurant.Name.Trim().Length > 200)
                return "Tên nhà hàng bắt buộc và tối đa 200 ký tự.";
            if (!restaurant.Latitude.HasValue || !restaurant.Longitude.HasValue)
                return "Admin bắt buộc nhập cả vĩ độ và kinh độ khi tạo hoặc sửa nhà hàng.";
            if (double.IsNaN(restaurant.Latitude.Value) || double.IsInfinity(restaurant.Latitude.Value) || restaurant.Latitude.Value < -90 || restaurant.Latitude.Value > 90)
                return "Latitude phải nằm trong khoảng -90 đến 90.";
            if (double.IsNaN(restaurant.Longitude.Value) || double.IsInfinity(restaurant.Longitude.Value) || restaurant.Longitude.Value < -180 || restaurant.Longitude.Value > 180)
                return "Longitude phải nằm trong khoảng -180 đến 180.";
            if (restaurant.Address != null && restaurant.Address.Length > 500) return "Address tối đa 500 ký tự.";
            if (restaurant.City != null && restaurant.City.Length > 100) return "City tối đa 100 ký tự.";
            if (restaurant.District != null && restaurant.District.Length > 100) return "District tối đa 100 ký tự.";
            if (restaurant.Phone != null && restaurant.Phone.Length > 20) return "Phone tối đa 20 ký tự.";
            if (restaurant.OpeningHours != null && restaurant.OpeningHours.Length > 200) return "OpeningHours tối đa 200 ký tự.";
            if (restaurant.Cuisine != null && restaurant.Cuisine.Length > 50) return "Cuisine tối đa 50 ký tự.";
            if (restaurant.CoverImageUrl != null && restaurant.CoverImageUrl.Length > 300) return "CoverImageUrl tối đa 300 ký tự.";
            if (restaurant.PriceRange != null && restaurant.PriceRange.Length > 50) return "PriceRange tối đa 50 ký tự.";
            if ((restaurant.PriceMin.HasValue && (restaurant.PriceMin.Value < 0 || restaurant.PriceMin.Value > 100000000)) ||
                (restaurant.PriceMax.HasValue && (restaurant.PriceMax.Value < 0 || restaurant.PriceMax.Value > 100000000)) ||
                (restaurant.PriceMin.HasValue && restaurant.PriceMax.HasValue && restaurant.PriceMin.Value > restaurant.PriceMax.Value))
                return "PriceMin và PriceMax phải trong khoảng 0–100.000.000 và PriceMin không được lớn hơn PriceMax.";
            if (restaurant.OpenTime.HasValue != restaurant.CloseTime.HasValue) return "OpenTime và CloseTime phải cùng có hoặc cùng bỏ trống.";
            if ((restaurant.OpenTime.HasValue && (restaurant.OpenTime.Value < TimeSpan.Zero || restaurant.OpenTime.Value >= TimeSpan.FromDays(1))) ||
                (restaurant.CloseTime.HasValue && (restaurant.CloseTime.Value < TimeSpan.Zero || restaurant.CloseTime.Value >= TimeSpan.FromDays(1))))
                return "OpenTime và CloseTime phải nằm trong một ngày, từ 00:00 đến trước 24:00.";
            if (restaurant.Tags != null && restaurant.Tags.Count > 20) return "Mỗi nhà hàng tối đa 20 tag.";
            if (restaurant.Tags != null)
                foreach (var tag in restaurant.Tags)
                    if (tag != null && tag.Trim().Length > 50) return "Mỗi tag tối đa 50 ký tự.";
            return null;
        }

        // ═══════════════════════════════════════════
        //      KIỂM DUYỆT BÀI VIẾT & BÌNH LUẬN
        // ═══════════════════════════════════════════

        [HttpDelete]
        [Route("posts/{id:int}")]
        public IHttpActionResult DeletePost(int id)
        {
            ValidateAdminRole();
            try
            {
                DatabaseHelper.AdminDeletePost(id);
                return Ok(new { success = true, message = "Đã gỡ bỏ bài viết vi phạm tiêu chuẩn cộng đồng." });
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        [HttpDelete]
        [Route("comments/{id:int}")]
        public IHttpActionResult DeleteComment(int id)
        {
            ValidateAdminRole();
            if (id <= 0) return BadRequest("ID bình luận không hợp lệ.");
            try
            {
                if (!DatabaseHelper.AdminDeleteComment(id)) return NotFound();
                return Ok(new { success = true, message = "Đã xóa bình luận vi phạm (kèm các trả lời của nó)." });
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // GET /api/admin/comments?page=1&limit=20&q=  – danh sách bình luận để kiểm duyệt
        [HttpGet]
        [Route("comments")]
        public IHttpActionResult GetComments(int page = 1, int limit = 20, string q = null)
        {
            ValidateAdminRole();
            try
            {
                var result = DatabaseHelper.AdminGetComments(page, limit, q);
                return Ok(new { success = true, data = result.Items, total = result.Total, page = page < 1 ? 1 : page });
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // ═══════════════════════════════════════════
        //        QUẢN LÝ NGƯỜI DÙNG (USERS)
        // ═══════════════════════════════════════════

        [HttpGet]
        [Route("users")]
        public IHttpActionResult GetAllUsers()
        {
            ValidateAdminRole();
            try
            {
                var users = DatabaseHelper.AdminGetAllUsers();
                return Ok(new { success = true, data = users });
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        [HttpDelete]
        [Route("users/{id:int}")]
        public IHttpActionResult BanUser(int id)
        {
            ValidateAdminRole();
            if (id <= 0) return BadRequest("ID người dùng không hợp lệ.");

            try
            {
                var principal = User as ClaimsPrincipal
                             ?? System.Web.HttpContext.Current?.User as ClaimsPrincipal
                             ?? Thread.CurrentPrincipal as ClaimsPrincipal;
                int currentAdminId = JwtHelper.GetUserIdFromPrincipal(principal);

                if (id == currentAdminId)
                    return BadRequest("Không thể tự xóa tài khoản quản trị viên đang đăng nhập.");
                if (DatabaseHelper.IsAdmin(id))
                    return BadRequest("Không thể xóa tài khoản quản trị viên bằng chức năng xóa người dùng.");

                DatabaseHelper.AdminDeleteUser(id);
                return Ok(new { success = true, message = "Đã khóa và xóa toàn bộ dữ liệu của tài khoản này." });
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }
        // GET /api/admin/stats
        [HttpGet]
        [Route("stats")]
        public IHttpActionResult GetStats()
        {
            ValidateAdminRole();
            try
            {
                var stats = DatabaseHelper.AdminGetStats();
                return Ok(new { success = true, data = stats });
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // GET /api/admin/posts
        [HttpGet]
        [Route("posts")]
        public IHttpActionResult GetAllPosts(int page = 1, int limit = 20)
        {
            ValidateAdminRole();
            try
            {
                int currentUserId = 0;
                try
                {
                    currentUserId = JwtHelper.GetUserIdFromPrincipal(
                    Thread.CurrentPrincipal as ClaimsPrincipal);
                }
                catch { }
                var posts = DatabaseHelper.GetFeedPosts(currentUserId, "foryou", limit);
                return Ok(new { success = true, data = posts });
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }
    }
}