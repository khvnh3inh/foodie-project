using System;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

namespace FoodieProject.Helpers
{
    /// <summary>
    /// MessageHandler xác thực JWT cho Web API pipeline.
    ///
    /// Quy tắc (khớp các route thật trong Controllers/):
    ///  1) POST /api/auth/login, /api/auth/register: bỏ qua xác thực.
    ///  2) Request có Bearer token hợp lệ: gắn principal (userId) cho controller.
    ///  3) Token SAI/HẾT HẠN:
    ///       - trên route GET công khai (PublicGetExact / PublicGetPattern): coi như khách ẩn danh và vẫn trả dữ liệu
    ///         (Khám phá/Công thức không được vỡ chỉ vì trình duyệt còn giữ token cũ);
    ///       - route khác: 401.
    ///  4) Không có token: GET đi tiếp (route cần đăng nhập đã có [Authorize] ở controller, vd GET /api/posts/saved);
    ///     mọi method khác trả 401.
    /// </summary>
    public class JwtAuthHandler : DelegatingHandler
    {
        // POST ẩn danh
        private static readonly string[] AnonymousPaths = new[]
        {
            "/api/auth/login",
            "/api/auth/register"
        };

        // GET công khai, đường dẫn cố định (đều là route có thật; xem [Route] trong PostController/ExploreController)
        private static readonly string[] PublicGetExact = new[]
        {
            "/api/explore/categories",   // ExploreController.GetCategories
            "/api/posts/feed",           // PostsController.GetFeed   (type, category, sort, cursor)
            "/api/posts/trending",       // PostsController.GetTrending (range, limit)
            "/api/posts/search"          // PostsController.Search
        };

        // GET công khai, có tham số trong đường dẫn
        private static readonly Regex PublicGetPattern = new Regex(
            @"^/api/(" +
            @"posts/\d+(/comments)?" +        // chi tiết bài + bình luận
            @"|posts/user/\d+" +              // bài của một user
            @"|posts/reposts/user/\d+" +      // bài đăng lại của một user
            @"|users/profile/\d+" +           // hồ sơ công khai
            @"|restaurants(/.*)?" +           // toàn bộ API nhà hàng (GET)
            @")$",
            RegexOptions.Compiled | RegexOptions.CultureInvariant);

        // Lấy phần đường dẫn từ "/api/..." (chịu được site chạy trong virtual directory), chữ thường, bỏ "/" cuối.
        private static string ApiPath(HttpRequestMessage request)
        {
            string p = request.RequestUri.AbsolutePath.ToLowerInvariant();
            int i = p.IndexOf("/api/", StringComparison.Ordinal);
            if (i < 0) return null;
            p = p.Substring(i);
            return p.Length > 5 ? p.TrimEnd('/') : p;
        }

        private static bool IsPublicGet(HttpRequestMessage request, string path)
        {
            if (request.Method != HttpMethod.Get) return false;
            return PublicGetExact.Contains(path) || PublicGetPattern.IsMatch(path);
        }

        private static Task<HttpResponseMessage> Unauthorized(string message)
        {
            return Task.FromResult(new HttpResponseMessage(HttpStatusCode.Unauthorized)
            {
                Content = new StringContent("{\"error\":\"" + message + "\"}", System.Text.Encoding.UTF8, "application/json")
            });
        }

        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            string path = ApiPath(request);

            // Không phải /api/ (trang, tĩnh...) => không xác thực
            if (path == null)
                return base.SendAsync(request, cancellationToken);

            // login/register
            if (request.Method == HttpMethod.Post && AnonymousPaths.Contains(path))
                return base.SendAsync(request, cancellationToken);

            var authHeader = request.Headers.Authorization;
            bool hasToken = authHeader != null
                         && authHeader.Scheme == "Bearer"
                         && !string.IsNullOrEmpty(authHeader.Parameter);

            if (hasToken)
            {
                var principal = JwtHelper.ValidateToken(authHeader.Parameter);
                if (principal != null)
                {
                    Thread.CurrentPrincipal = principal;
                    if (System.Web.HttpContext.Current != null)
                        System.Web.HttpContext.Current.User = principal;

                    return base.SendAsync(request, cancellationToken);
                }

                // Token sai/hết hạn: route GET công khai vẫn phục vụ như khách ẩn danh
                if (IsPublicGet(request, path))
                    return base.SendAsync(request, cancellationToken);

                return Unauthorized("Token không hợp lệ hoặc đã hết hạn.");
            }

            // Không có token: GET đi tiếp ([Authorize] ở controller chặn các route cần đăng nhập)
            if (request.Method == HttpMethod.Get)
                return base.SendAsync(request, cancellationToken);

            return Unauthorized("Token không được cung cấp.");
        }
    }
}
