using System;
using System.Web;
using System.Web.Http;

namespace FoodieProject
{
    public class Global : HttpApplication
    {
        protected void Application_Start(object sender, EventArgs e)
        {
            // Đăng ký Web API configuration
            GlobalConfiguration.Configure(App_Start.WebApiConfig.Register);
        }
    }
}
