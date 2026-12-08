using System;
using System.Web.Http;
using FoodieProject.Helpers;

namespace FoodieProject.Controllers
{
    /// <summary>
    /// GET /api/explore/categories  – Danh mục công thức + số bài recipe thật (ẩn danh được gọi)
    /// </summary>
    [RoutePrefix("api/explore")]
    public class ExploreController : ApiController
    {
        // Trả:
        //   data[]        : { slug, name, emoji, sortOrder, postCount }  (postCount = số bài PostType='recipe' của danh mục)
        //   totalRecipes  : tổng bài recipe (gồm chưa phân loại) – số hiển thị ở "Tất cả"
        //   uncategorized : bài recipe chưa có danh mục (totalRecipes = tổng postCount + uncategorized)
        // Luôn đếm trực tiếp từ DB để đăng/xóa công thức xong là thấy số mới ngay; trình duyệt/proxy không được cache.
        [HttpGet]
        [Route("categories")]
        [AllowAnonymous]
        public IHttpActionResult GetCategories()
        {
            try
            {
                var result = DatabaseHelper.GetCategoryList();
                var response = Ok(new
                {
                    success = true,
                    data = result.Items,
                    count = result.Items.Count,
                    totalRecipes = result.TotalRecipes,
                    uncategorized = result.Uncategorized
                });
                return new NoCacheResult(response, Request);
            }
            catch (Exception ex)
            {
                return InternalServerError(ex);
            }
        }
    }
}
