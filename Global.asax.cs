using System;
using System.Web;
using System.Web.Http;
using FoodieProject.Helpers;

namespace FoodieProject
{
    public class Global : HttpApplication
    {
        protected void Application_Start(object sender, EventArgs e)
        {
            // Fail-fast: JWT secret thiếu hoặc < 32 byte thì dừng ngay khi khởi động, với thông báo rõ ràng.
            JwtHelper.EnsureConfigured();

            // Đăng ký Web API configuration
            GlobalConfiguration.Configure(App_Start.WebApiConfig.Register);
        }
    }
}
