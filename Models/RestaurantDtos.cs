using System;
using System.Collections.Generic;

namespace FoodieProject.Models
{
    public class RestaurantBaseDto
    {
        public int RestaurantId { get; set; }
        public string Name { get; set; }
        public string Address { get; set; }
        public string City { get; set; }
        public string District { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public string Phone { get; set; }
        public string OpeningHours { get; set; }
        public TimeSpan? OpenTime { get; set; }
        public TimeSpan? CloseTime { get; set; }
        public string Cuisine { get; set; }
        public string CoverImageUrl { get; set; }
        public string PriceRange { get; set; }
        public int? PriceMin { get; set; }
        public int? PriceMax { get; set; }
        public double AvgRating { get; set; }
        public int ReviewCount { get; set; }
        public bool IsActive { get; set; }
        public string ApprovalStatus { get; set; }
        public DateTime? CreatedAt { get; set; }
        public double? DistanceKm { get; set; }
        public bool IsOpenNow { get; set; }
        public List<string> Tags { get; set; } = new List<string>();
    }

    public class RestaurantListItemDto : RestaurantBaseDto { }

    /// <summary>Điểm trung bình/điểm của một bài theo 4 tiêu chí (thang 1–5). Null = chưa có dữ liệu.</summary>
    public class RatingBreakdownDto
    {
        public double? Taste { get; set; }
        public double? Price { get; set; }
        public double? Space { get; set; }
        public double? Service { get; set; }
        public double? Overall { get; set; }
    }

    public class RestaurantDetailDto : RestaurantBaseDto
    {
        // Trung bình từng tiêu chí từ bảng Reviews; null khi quán chưa có đánh giá.
        public RatingBreakdownDto RatingBreakdown { get; set; }
    }

    public class ReviewPostImageDto
    {
        public string Url { get; set; }
    }

    /// <summary>Một bài Posts (PostType='review') gắn với nhà hàng. Không chứa email/mật khẩu của tác giả.</summary>
    public class RestaurantReviewPostDto
    {
        public int PostId { get; set; }
        public string Title { get; set; }
        public string Content { get; set; }
        public DateTime? CreatedAt { get; set; }
        public int LikesCount { get; set; }
        public int CommentsCount { get; set; }
        public ReviewAuthorDto Author { get; set; }
        public List<ReviewPostImageDto> Images { get; set; } = new List<ReviewPostImageDto>();
        // Điểm 4 tiêu chí của chính tác giả cho quán này (từ Reviews); null nếu tác giả chưa chấm.
        public RatingBreakdownDto Ratings { get; set; }
    }

    public class CuisineCountDto
    {
        public string Cuisine { get; set; }
        public int RestaurantCount { get; set; }
    }

    public class ReviewAuthorDto
    {
        public int UserId { get; set; }
        public string Name { get; set; }
        public string Username { get; set; }
        public string AvatarUrl { get; set; }
    }

    public class RestaurantReviewDto
    {
        public int ReviewId { get; set; }
        public int UserId { get; set; }
        public int RestaurantId { get; set; }
        public double RatingTaste { get; set; }
        public double RatingPrice { get; set; }
        public double RatingSpace { get; set; }
        public double RatingService { get; set; }
        public double RatingOverall { get; set; }
        public string Content { get; set; }
        public DateTime? VisitedAt { get; set; }
        public DateTime? CreatedAt { get; set; }
        public ReviewAuthorDto Author { get; set; }
    }

    public class PagedResponseDto<T>
    {
        public IList<T> Data { get; set; }
        public int Total { get; set; }
        public int Page { get; set; }
        public int Limit { get; set; }
    }

    public class RestaurantSearchQuery
    {
        public string Q { get; set; }
        public string Cuisine { get; set; }
        public string Tag { get; set; }
        public double? MinRating { get; set; }
        public int? MaxPrice { get; set; }
        public bool? OpenNow { get; set; }
        public string Sort { get; set; } = "rating";
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public int Page { get; set; } = 1;
        public int Limit { get; set; } = 20;
    }

    public class RestaurantAdminRequest
    {
        public string Name { get; set; }
        public string Address { get; set; }
        public string City { get; set; }
        public string District { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public string Phone { get; set; }
        public string OpeningHours { get; set; }
        public TimeSpan? OpenTime { get; set; }
        public TimeSpan? CloseTime { get; set; }
        public string Cuisine { get; set; }
        public string CoverImageUrl { get; set; }
        public string PriceRange { get; set; }
        public int? PriceMin { get; set; }
        public int? PriceMax { get; set; }
        public bool IsActive { get; set; } = true;
        public List<string> Tags { get; set; } = new List<string>();
    }

    public class RestaurantSubmitResultDto
    {
        public int RestaurantId { get; set; }
        public int ReviewId { get; set; }
        public bool RestaurantCreated { get; set; }
        public bool ReviewUpdated { get; set; }
        public double AvgRating { get; set; }
        public int ReviewCount { get; set; }
        public string ApprovalStatus { get; set; }
    }
}
