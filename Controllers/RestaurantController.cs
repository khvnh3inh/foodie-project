using System;
using System.Net;
using System.Security.Claims;
using System.Threading;
using System.Web.Http;
using FoodieProject.Helpers;
using FoodieProject.Models;

namespace FoodieProject.Controllers
{
    [RoutePrefix("api/restaurants")]
    public class RestaurantController : ApiController
    {
        // GET /api/restaurants?q=&cuisine=&tag=&minRating=&maxPrice=&openNow=&sort=&lat=&lng=&page=&limit=
        [HttpGet, Route("")]
        public IHttpActionResult GetAll(string q = null, string cuisine = null, string tag = null,
            double? minRating = null, int? maxPrice = null, bool? openNow = null, string sort = "rating",
            double? lat = null, double? lng = null, int page = 1, int limit = 20)
        {
            if (page < 1 || (long)(page - 1) * limit > int.MaxValue) return BadRequest("page không hợp lệ hoặc vượt giới hạn phân trang.");
            if (!ValidLimit(limit)) return BadRequest("limit phải nằm trong khoảng 1–50.");
            if (!ValidText(q, 200, "q") || !ValidText(cuisine, 50, "cuisine") || !ValidText(tag, 50, "tag"))
                return BadRequest("Một trong các bộ lọc văn bản vượt quá độ dài cho phép.");
            if (minRating.HasValue && (!Finite(minRating.Value) || minRating.Value < 0 || minRating.Value > 5))
                return BadRequest("minRating phải nằm trong khoảng 0–5.");
            if (maxPrice.HasValue && (maxPrice.Value < 0 || maxPrice.Value > 100000000))
                return BadRequest("maxPrice phải nằm trong khoảng 0–100.000.000.");
            if (!ValidCoordinatePair(lat, lng)) return BadRequest("lat và lng phải được cung cấp cùng nhau và nằm trong phạm vi hợp lệ.");
            sort = string.IsNullOrWhiteSpace(sort) ? "rating" : sort.Trim().ToLowerInvariant();
            if (sort != "rating" && sort != "reviews" && sort != "distance" && sort != "newest")
                return BadRequest("sort chỉ nhận rating, reviews, distance hoặc newest.");
            if (sort == "distance" && !lat.HasValue) return BadRequest("sort=distance yêu cầu cả lat và lng.");

            try
            {
                var identity = GetOptionalIdentity();
                var query = new RestaurantSearchQuery
                {
                    Q = q, Cuisine = cuisine, Tag = tag, MinRating = minRating, MaxPrice = maxPrice,
                    OpenNow = openNow, Sort = sort, Latitude = lat, Longitude = lng, Page = page, Limit = limit
                };
                return Ok(RestaurantRepository.Search(query, identity.UserId, identity.IsAdmin));
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // GET /api/restaurants/{id}
        [HttpGet, Route("{id:int}")]
        public IHttpActionResult GetById(int id)
        {
            if (id <= 0) return BadRequest("id không hợp lệ.");
            try
            {
                var identity = GetOptionalIdentity();
                var dto = RestaurantRepository.GetById(id, identity.UserId, identity.IsAdmin);
                if (dto == null) return NotFound();
                return Ok(dto);
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // GET /api/restaurants/{id}/reviews?page=1&limit=20
        [HttpGet, Route("{id:int}/reviews")]
        public IHttpActionResult GetReviews(int id, int page = 1, int limit = 20)
        {
            if (id <= 0) return BadRequest("id không hợp lệ.");
            if (page < 1 || (long)(page - 1) * limit > int.MaxValue) return BadRequest("page không hợp lệ hoặc vượt giới hạn phân trang.");
            if (!ValidLimit(limit)) return BadRequest("limit phải nằm trong khoảng 1–50.");
            try
            {
                var identity = GetOptionalIdentity();
                if (!RestaurantRepository.CanView(id, identity.UserId, identity.IsAdmin)) return NotFound();
                return Ok(RestaurantRepository.GetReviews(id, page, limit));
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // GET /api/restaurants/{id}/review-posts?page=1&limit=10 - các bài Posts type=review của nhà hàng
        [HttpGet, Route("{id:int}/review-posts")]
        public IHttpActionResult GetReviewPosts(int id, int page = 1, int limit = 10)
        {
            if (id <= 0) return BadRequest("id không hợp lệ.");
            if (page < 1 || (long)(page - 1) * limit > int.MaxValue) return BadRequest("page không hợp lệ hoặc vượt giới hạn phân trang.");
            if (!ValidLimit(limit)) return BadRequest("limit phải nằm trong khoảng 1–50.");
            try
            {
                var identity = GetOptionalIdentity();
                if (!RestaurantRepository.CanView(id, identity.UserId, identity.IsAdmin)) return NotFound();
                return Ok(RestaurantRepository.GetReviewPosts(id, page, limit));
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // GET /api/restaurants/cuisines?limit=8 -> { data: [{ cuisine, restaurantCount }] } (chỉ quán active + approved)
        [HttpGet, Route("cuisines")]
        public IHttpActionResult GetCuisines(int limit = 8)
        {
            if (!ValidLimit(limit)) return BadRequest("limit phải nằm trong khoảng 1–50.");
            try { return Ok(new { data = RestaurantRepository.GetCuisines(limit) }); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // GET /api/restaurants/nearby?lat=&lng=&radius=5&limit=20
        [HttpGet, Route("nearby")]
        public IHttpActionResult GetNearby(double? lat = null, double? lng = null, double radius = 5, int limit = 20)
        {
            if (!ValidCoordinatePair(lat, lng) || !lat.HasValue) return BadRequest("Cần lat [-90,90] và lng [-180,180].");
            if (!Finite(radius) || radius <= 0 || radius > 50) return BadRequest("radius phải lớn hơn 0 và không vượt quá 50 km.");
            if (!ValidLimit(limit)) return BadRequest("limit phải nằm trong khoảng 1–50.");
            try
            {
                var identity = GetOptionalIdentity();
                return Ok(RestaurantRepository.GetNearby(lat.Value, lng.Value, radius, limit, identity.UserId, identity.IsAdmin));
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // GET /api/restaurants/featured?lat=&lng=&limit=3
        [HttpGet, Route("featured")]
        public IHttpActionResult GetFeatured(double? lat = null, double? lng = null, int limit = 3)
        {
            if (!ValidCoordinatePair(lat, lng)) return BadRequest("lat và lng phải được cung cấp cùng nhau và nằm trong phạm vi hợp lệ.");
            if (!ValidLimit(limit)) return BadRequest("limit phải nằm trong khoảng 1–50.");
            try
            {
                var identity = GetOptionalIdentity();
                return Ok(RestaurantRepository.GetFeatured(lat, lng, limit, identity.UserId, identity.IsAdmin));
            }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // POST /api/restaurants/review - upsert một review trên mỗi user/restaurant
        [HttpPost, Route("review")]
        [Authorize]
        public IHttpActionResult PostReview([FromBody] ReviewRequest request)
        {
            if (request == null) return BadRequest("Dữ liệu đánh giá không hợp lệ.");
            if (request.RestaurantId <= 0) return BadRequest("RestaurantId không hợp lệ.");
            if (!ValidRating(request.RatingTaste) || !ValidRating(request.RatingPrice) ||
                !ValidRating(request.RatingSpace) || !ValidRating(request.RatingService))
                return BadRequest("Cả 4 tiêu chí phải nằm trong khoảng 1–5.");
            if (!ValidText(request.Content, 4000, "content")) return BadRequest("Nội dung đánh giá tối đa 4000 ký tự.");
            try
            {
                int userId = GetCurrentUserId();
                bool admin = DatabaseHelper.IsAdmin(userId);
                if (!RestaurantRepository.CanView(request.RestaurantId, userId, admin)) return NotFound();
                int reviewId = RestaurantRepository.UpsertReview(userId, request);
                return Ok(new { message = "Đã lưu đánh giá.", reviewId = reviewId });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        // POST /api/restaurants/submit - tìm/tạo quán + upsert review trong một transaction
        [HttpPost, Route("submit")]
        [Authorize]
        public IHttpActionResult SubmitReview([FromBody] ReviewSubmitRequest request)
        {
            if (request == null) return BadRequest("Dữ liệu đánh giá không hợp lệ.");
            if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Trim().Length > 200)
                return BadRequest("Tên nhà hàng bắt buộc và tối đa 200 ký tự.");
            if (string.IsNullOrWhiteSpace(request.Address) || request.Address.Trim().Length > 500)
                return BadRequest("Địa chỉ nhà hàng bắt buộc và tối đa 500 ký tự.");
            if (!ValidText(request.City, 100, "city") || !ValidText(request.District, 100, "district") ||
                !ValidText(request.Cuisine, 50, "cuisine") || !ValidText(request.Phone, 20, "phone") ||
                !ValidText(request.OpeningHours, 200, "openingHours") || !ValidText(request.PriceRange, 50, "priceRange") ||
                !ValidText(request.CoverImageUrl, 300, "coverImageUrl") || !ValidText(request.Content, 4000, "content"))
                return BadRequest("Một trong các trường văn bản vượt quá độ dài cho phép.");
            if (!ValidRating(request.RatingTaste) || !ValidRating(request.RatingPrice) ||
                !ValidRating(request.RatingSpace) || !ValidRating(request.RatingService))
                return BadRequest("Cả 4 tiêu chí đánh giá bắt buộc nằm trong khoảng 1–5.");
            if (!ValidCoordinatePair(request.Latitude, request.Longitude)) return BadRequest("Latitude và Longitude phải cùng có hoặc cùng bỏ trống; tọa độ phải hợp lệ.");
            if ((request.PriceMin.HasValue && (request.PriceMin.Value < 0 || request.PriceMin.Value > 100000000)) ||
                (request.PriceMax.HasValue && (request.PriceMax.Value < 0 || request.PriceMax.Value > 100000000)) ||
                (request.PriceMin.HasValue && request.PriceMax.HasValue && request.PriceMin.Value > request.PriceMax.Value))
                return BadRequest("PriceMin và PriceMax phải trong khoảng 0–100.000.000 và PriceMin không được lớn hơn PriceMax.");
            if (request.OpenTime.HasValue != request.CloseTime.HasValue) return BadRequest("OpenTime và CloseTime phải cùng có hoặc cùng bỏ trống.");
            if ((request.OpenTime.HasValue && !ValidTime(request.OpenTime.Value)) || (request.CloseTime.HasValue && !ValidTime(request.CloseTime.Value)))
                return BadRequest("OpenTime và CloseTime phải nằm trong một ngày, từ 00:00 đến trước 24:00.");

            try
            {
                int userId = GetCurrentUserId();
                var result = RestaurantRepository.SubmitReview(userId, request);
                return Ok(new { message = "Đã lưu nhà hàng và đánh giá.", data = result });
            }
            catch (UnauthorizedAccessException) { return Unauthorized(); }
            catch (RestaurantVisibilityException ex) { return Content(HttpStatusCode.Conflict, new { message = ex.Message }); }
            catch (ArgumentException ex) { return BadRequest(ex.Message); }
            catch (Exception ex) { return InternalServerError(ex); }
        }

        private int GetCurrentUserId()
        {
            var principal = Thread.CurrentPrincipal as ClaimsPrincipal
                         ?? System.Web.HttpContext.Current?.User as ClaimsPrincipal;
            if (principal == null) throw new UnauthorizedAccessException();
            return JwtHelper.GetUserIdFromPrincipal(principal);
        }

        private RequestIdentity GetOptionalIdentity()
        {
            // Read identity from this request's bearer token rather than a possibly reused thread principal.
            var result = new RequestIdentity();
            var header = Request.Headers.Authorization;
            if (header == null || !string.Equals(header.Scheme, "Bearer", StringComparison.OrdinalIgnoreCase) || string.IsNullOrWhiteSpace(header.Parameter))
                return result;
            var principal = JwtHelper.ValidateToken(header.Parameter);
            if (principal == null) return result;
            try
            {
                int id = JwtHelper.GetUserIdFromPrincipal(principal);
                result.UserId = id;
                result.IsAdmin = DatabaseHelper.IsAdmin(id);
            }
            catch (UnauthorizedAccessException) { }
            return result;
        }

        private static bool ValidLimit(int limit) { return limit >= 1 && limit <= 50; }
        private static bool ValidText(string value, int max, string field) { return value == null || value.Trim().Length <= max; }
        private static bool Finite(double value) { return !double.IsNaN(value) && !double.IsInfinity(value); }
        private static bool ValidRating(double value) { return Finite(value) && value >= 1 && value <= 5; }
        private static bool ValidTime(TimeSpan value) { return value >= TimeSpan.Zero && value < TimeSpan.FromDays(1); }
        private static bool ValidCoordinatePair(double? lat, double? lng)
        {
            if (lat.HasValue != lng.HasValue) return false;
            if (!lat.HasValue) return true;
            return Finite(lat.Value) && Finite(lng.Value) && lat.Value >= -90 && lat.Value <= 90 && lng.Value >= -180 && lng.Value <= 180;
        }

        private sealed class RequestIdentity
        {
            public int? UserId { get; set; }
            public bool IsAdmin { get; set; }
        }
    }
}
