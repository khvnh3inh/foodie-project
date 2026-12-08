using System;

namespace FoodieProject.Models
{
    public class Follow
    {
        public int FollowerId { get; set; }
        public int FollowingId { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class FollowResponse
    {
        public bool IsFollowing { get; set; }
        public string Message { get; set; }
    }

    public class FollowUserDto
    {
        public int UserId { get; set; }
        public string Username { get; set; }
        public string FullName { get; set; }
        public string AvatarUrl { get; set; }
        public string Bio { get; set; }
        public bool IsFollowing { get; set; }   // người đang xem có theo dõi người này không
        public bool IsMe { get; set; }          // chính là người đang xem
    }
}
