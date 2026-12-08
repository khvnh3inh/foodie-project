using System.Collections.Generic;

namespace FoodieProject.Models
{
    // ─── DTO: Danh mục công thức (GET /api/explore/categories) ───
    public class CategoryDto
    {
        public string Slug { get; set; }
        public string Name { get; set; }
        public string Emoji { get; set; }
        public int SortOrder { get; set; }
        // Số bài PostType = 'recipe' thuộc danh mục này (đếm trực tiếp từ bảng Posts, không cache)
        public int PostCount { get; set; }
    }

    public class CategoryListResult
    {
        public List<CategoryDto> Items { get; set; } = new List<CategoryDto>();
        // Tổng số bài recipe (gồm cả bài chưa phân loại) = số hiển thị ở "Tất cả"
        public int TotalRecipes { get; set; }
        // Số bài recipe chưa có danh mục (bài cũ). TotalRecipes = sum(Items.PostCount) + Uncategorized
        public int Uncategorized { get; set; }
    }
}
