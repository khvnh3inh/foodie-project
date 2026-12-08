using System;

namespace FoodieProject.Models
{
    public class Review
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
        public DateTime CreatedAt { get; set; }
    }

    public class ReviewRequest
    {
        public int RestaurantId { get; set; }
        public double RatingTaste { get; set; }
        public double RatingPrice { get; set; }
        public double RatingSpace { get; set; }
        public double RatingService { get; set; }
        public string Content { get; set; }
        public DateTime? VisitedAt { get; set; }
    }
    public class ReviewSubmitRequest
    {
        public string Name { get; set; }
        public string Address { get; set; }
        public string City { get; set; }
        public string District { get; set; }
        public string Cuisine { get; set; }
        public string Phone { get; set; }
        public string OpeningHours { get; set; }
        public string PriceRange { get; set; }
        public int? PriceMin { get; set; }
        public int? PriceMax { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public TimeSpan? OpenTime { get; set; }
        public TimeSpan? CloseTime { get; set; }
        public string CoverImageUrl { get; set; }
        public double RatingTaste { get; set; }
        public double RatingPrice { get; set; }
        public double RatingSpace { get; set; }
        public double RatingService { get; set; }
        public string Content { get; set; }
        public DateTime? VisitedAt { get; set; }
    }
}
