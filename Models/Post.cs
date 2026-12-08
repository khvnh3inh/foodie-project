using System;
using System.Collections.Generic;

namespace FoodieProject.Models
{
    // ─── Entity: Post ─────────────────────────────
    public class Post
    {
        public int PostId { get; set; }
        public int UserId { get; set; }
        public string Content { get; set; }
        public string Title { get; set; }
        public string PostType { get; set; }       // recipe | review | photo | video | location
        public string LocationName { get; set; }
        public string LocationAddress { get; set; }
        public string RecipeData { get; set; }      // JSON string
        public int? RestaurantId { get; set; }
        public int LikesCount { get; set; }
        public int CommentsCount { get; set; }
        public int SavesCount { get; set; }
        public int ViewsCount { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    // ─── Entity: PostImage ────────────────────────
    public class PostImage
    {
        public int ImageId { get; set; }
        public int PostId { get; set; }
        public string ImageUrl { get; set; }
        public string Emoji { get; set; }
        public string ColorClass { get; set; }
        public int DisplayOrder { get; set; }
    }

    // ─── DTO: Trả về cho frontend (khớp M4 JS) ───
    public class PostDto
    {
        public string Id { get; set; }              // PostId dạng string cho JS
        public string Type { get; set; }            // recipe | review | photo ...
        public string Title { get; set; }
        public string Content { get; set; }
        public DateTime CreatedAt { get; set; }

        // Tác giả
        public PostAuthorDto Author { get; set; }

        // Hình ảnh
        public List<PostImageDto> Images { get; set; }

        // Vị trí (nếu có)
        public PostLocationDto Location { get; set; }

        // Recipe (nếu type == recipe)
        public PostRecipeDto Recipe { get; set; }

        // Review (nếu type == review)
        public PostReviewDto Review { get; set; }

        // Danh mục (slug, vd "mon-nuoc"); chỉ có với bài recipe đã được phân loại
        public string Category { get; set; }

        // Điểm thịnh hành (chỉ có ở GET /api/posts/trending; null ở nơi khác nên không được serialize)
        public double? TrendingScore { get; set; }

        // Counts
        public int LikesCount { get; set; }
        public int CommentsCount { get; set; }
        public int SavesCount { get; set; }

        // Trạng thái của user hiện tại
        public bool IsLiked { get; set; }
        public bool IsSaved { get; set; }
    }

    // ─── Kết quả phân trang bằng cursor ───────────
    public class PagedPosts
    {
        public List<PostDto> Items { get; set; } = new List<PostDto>();
        public string NextCursor { get; set; }   // null khi hết bài
        public bool HasMore { get; set; }
    }

    // ─── Kết quả phân trang theo trang (admin) ────
    public class AdminPostPage
    {
        public List<PostDto> Items { get; set; } = new List<PostDto>();
        public int Total { get; set; }
        public int Page { get; set; }
        public int Limit { get; set; }
    }

    public class PostAuthorDto
    {
        public int UserId { get; set; }
        public string Name { get; set; }
        public string Username { get; set; }
        public string AvatarUrl { get; set; }
    }

    public class PostImageDto
    {
        public string Url { get; set; }
        public string Emoji { get; set; }
        public string ColorClass { get; set; }
    }

    public class PostLocationDto
    {
        public string Name { get; set; }
        public string Address { get; set; }
    }

    public class PostRecipeDto
    {
        public List<string> Ingredients { get; set; }
        public List<string> Steps { get; set; }
        // Lưu trong RecipeData JSON (form đăng bài); có thể trống với bài cũ
        public string CookTime { get; set; }
        public string Servings { get; set; }
        public string Difficulty { get; set; }
    }

    public class PostReviewDto
    {
        public double Rating { get; set; }
        public Dictionary<string, double> Categories { get; set; }
    }

    // ─── Request: Tạo bài viết mới ───────────────
    public class CreatePostRequest
    {
        public string Content { get; set; }
        public string Title { get; set; }
        public string PostType { get; set; }
        public string LocationName { get; set; }
        public string LocationAddress { get; set; }
        public string RecipeData { get; set; }      // JSON string
        public int? RestaurantId { get; set; }
        // Slug danh mục (chỉ cho PostType = recipe). Bỏ trống = chưa phân loại. Phải nằm trong bảng Categories.
        public string Category { get; set; }
    }

    // ─── DTO: Comment ─────────────────────────────
    public class CommentDto
    {
        public int Id { get; set; }
        public int? ParentId { get; set; }
        public string Content { get; set; }
        public DateTime CreatedAt { get; set; }
        public int LikesCount { get; set; }
        // Trạng thái like của người gọi hiện tại; false với khách chưa đăng nhập.
        public bool IsLiked { get; set; }
        public PostAuthorDto Author { get; set; }
        // Bình luận con, được lồng theo Comments.ParentId.
        public List<CommentDto> Replies { get; set; } = new List<CommentDto>();
    }

    public class CommentLikeResult
    {
        public bool IsLiked { get; set; }
        public int LikesCount { get; set; }
    }
    public class AddImageRequest
    {
        public string ImageUrl { get; set; }
        public int DisplayOrder { get; set; } = 0;
    }
    public class CreateCommentRequest
    {
        public string Content { get; set; }
        // Null = bình luận gốc; có giá trị = trả lời bình luận hiện có.
        public int? ParentId { get; set; }
    }
    public class UploadImageRequest
    {
        public string Base64 { get; set; }
        public string MimeType { get; set; }
        public string FileName { get; set; }
        public int DisplayOrder { get; set; } = 0;
    }
    public class UpdatePostRequest
    {
        public string Title { get; set; }
        public string Content { get; set; }
        public string RecipeData { get; set; }
        public string LocationName { get; set; }
        public string LocationAddress { get; set; }
        // null = giữ nguyên danh mục hiện tại; "" = bỏ phân loại; slug = đổi sang danh mục đó (chỉ bài recipe).
        public string Category { get; set; }
    }
    public class RepostRequest
    {
        public string Comment { get; set; }
    }
}


