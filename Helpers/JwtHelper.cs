using System;
using System.Configuration;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace FoodieProject.Helpers
{
    /// <summary>
    /// Tạo và xác thực JWT token.
    /// Issuer/Audience/ExpirationHours đọc từ Web.config (appSettings).
    /// Secret KHÔNG nằm trong Web.config: đọc từ biến môi trường FOODIE_JWT_SECRET,
    /// nếu không có thì đọc appSettings "Jwt:SecretKey" từ App_Data/secrets.config (không commit).
    /// NuGet: System.IdentityModel.Tokens.Jwt (>= 6.x)
    /// </summary>
    public static class JwtHelper
    {
        public const string SecretEnvironmentVariable = "FOODIE_JWT_SECRET";
        public const int MinSecretBytes = 32;
        private const string SecretAppSettingKey = "Jwt:SecretKey";

        private static readonly object SecretLock = new object();
        private static byte[] _secretKeyBytes;
        private static readonly string Issuer = ConfigurationManager.AppSettings["Jwt:Issuer"];
        private static readonly string Audience = ConfigurationManager.AppSettings["Jwt:Audience"];
        private static readonly int ExpirationHours = int.Parse(ConfigurationManager.AppSettings["Jwt:ExpirationHours"] ?? "24");

        /// <summary>
        /// Kiểm tra cấu hình secret. Gọi trong Application_Start để lỗi cấu hình lộ ra ngay khi khởi động.
        /// Ném InvalidOperationException nếu secret rỗng hoặc ngắn hơn 32 byte.
        /// </summary>
        public static void EnsureConfigured()
        {
            GetSecretKeyBytes();
        }

        private static byte[] GetSecretKeyBytes()
        {
            var cached = _secretKeyBytes;
            if (cached != null) return cached;

            lock (SecretLock)
            {
                if (_secretKeyBytes == null)
                    _secretKeyBytes = LoadSecretKeyBytes();
                return _secretKeyBytes;
            }
        }

        private static byte[] LoadSecretKeyBytes()
        {
            // Ưu tiên biến môi trường; nếu trống thì dùng App_Data/secrets.config (appSettings file="App_Data/secrets.config").
            string secret = Environment.GetEnvironmentVariable(SecretEnvironmentVariable);
            string source = "biến môi trường " + SecretEnvironmentVariable;

            if (string.IsNullOrWhiteSpace(secret))
            {
                secret = ConfigurationManager.AppSettings[SecretAppSettingKey];
                source = "App_Data/secrets.config (khóa \"" + SecretAppSettingKey + "\")";
            }

            secret = secret == null ? null : secret.Trim();

            if (string.IsNullOrEmpty(secret))
            {
                throw new InvalidOperationException(
                    "Chưa cấu hình JWT secret. Hãy đặt biến môi trường " + SecretEnvironmentVariable +
                    " hoặc tạo App_Data/secrets.config (sao chép từ App_Data/secrets.config.example) chứa khóa \"" + SecretAppSettingKey +
                    "\". Secret phải dài tối thiểu " + MinSecretBytes + " byte.");
            }

            byte[] bytes = Encoding.UTF8.GetBytes(secret);
            if (bytes.Length < MinSecretBytes)
            {
                throw new InvalidOperationException(
                    "JWT secret quá ngắn (" + bytes.Length + " byte, nguồn: " + source + "). Yêu cầu tối thiểu " +
                    MinSecretBytes + " byte. Hãy sinh secret ngẫu nhiên mới (ví dụ 48 byte mã hóa Base64).");
            }

            return bytes;
        }

        public static string GenerateToken(int userId, string username)
        {
            var securityKey = new SymmetricSecurityKey(GetSecretKeyBytes());
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, userId.ToString()),
                new Claim(JwtRegisteredClaimNames.UniqueName, username),
                new Claim("userId", userId.ToString()),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                new Claim(JwtRegisteredClaimNames.Iat,
                    new DateTimeOffset(DateTime.UtcNow).ToUnixTimeSeconds().ToString(),
                    ClaimValueTypes.Integer64)
            };

            var token = new JwtSecurityToken(
                issuer: Issuer,
                audience: Audience,
                claims: claims,
                notBefore: DateTime.UtcNow,
                expires: DateTime.UtcNow.AddHours(ExpirationHours),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        public static ClaimsPrincipal ValidateToken(string token)
        {
            var tokenHandler = new JwtSecurityTokenHandler();
            var key = GetSecretKeyBytes();

            try
            {
                var validationParameters = new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(key),
                    ValidateIssuer = true,
                    ValidIssuer = Issuer,
                    ValidateAudience = true,
                    ValidAudience = Audience,
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromMinutes(5)
                };

                SecurityToken validatedToken;
                return tokenHandler.ValidateToken(token, validationParameters, out validatedToken);
            }
            catch
            {
                return null;
            }
        }

        public static int GetUserIdFromPrincipal(ClaimsPrincipal principal)
        {
            var claim = principal.FindFirst("userId")
                     ?? principal.FindFirst(ClaimTypes.NameIdentifier)
                     ?? principal.FindFirst(JwtRegisteredClaimNames.Sub);

            if (claim != null && int.TryParse(claim.Value, out int userId))
                return userId;

            throw new UnauthorizedAccessException("Không tìm thấy UserId trong token.");
        }
    }
}
