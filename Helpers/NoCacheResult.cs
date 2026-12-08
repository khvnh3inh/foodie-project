using System.Net.Http;
using System.Net.Http.Headers;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Http;

namespace FoodieProject.Helpers
{
    /// <summary>
    /// Bọc một kết quả Web API và thêm Cache-Control: no-store để số liệu đếm (danh mục, thịnh hành) không bị
    /// trình duyệt / proxy giữ bản cũ sau khi người dùng đăng hoặc xóa bài.
    /// </summary>
    public class NoCacheResult : IHttpActionResult
    {
        private readonly IHttpActionResult _inner;

        public NoCacheResult(IHttpActionResult inner, HttpRequestMessage request)
        {
            _inner = inner;
        }

        public async Task<HttpResponseMessage> ExecuteAsync(CancellationToken cancellationToken)
        {
            var response = await _inner.ExecuteAsync(cancellationToken);
            response.Headers.CacheControl = new CacheControlHeaderValue { NoStore = true, NoCache = true, MustRevalidate = true };
            response.Headers.Pragma.ParseAdd("no-cache");
            return response;
        }
    }
}
