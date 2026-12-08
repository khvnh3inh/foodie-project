/*
  Dữ liệu MẪU cho Khám phá / Công thức: 6 tác giả mẫu + 24 công thức (4 món x 6 danh mục) + like/lưu/bình luận
  rải trong 6 ngày gần đây để "Đang thịnh hành" có dữ liệu thật. Idempotent: chạy lại không nhân đôi.
  Yêu cầu: đã chạy 006_ExploreCategories.sql. Gỡ bỏ: 007_SeedRecipes.down.sql.
  - Tài khoản mẫu có username bắt đầu bằng "seed_", mật khẩu KHÔNG đăng nhập được (hash không hợp lệ).
  - Ảnh: /Uploads/Posts/seed_<danh-mục>_<n>.jpg (ảnh minh họa đi kèm project).
*/
USE [FoodieDB];
SET NOCOUNT ON; SET XACT_ABORT ON;
IF COL_LENGTH(N'dbo.Posts', N'Category') IS NULL THROW 51030, N'Hãy chạy 006_ExploreCategories.sql trước.', 1;
GO
BEGIN TRY
BEGIN TRANSACTION;

DECLARE @Users TABLE (Username NVARCHAR(50), Email NVARCHAR(100), FullName NVARCHAR(100), Location NVARCHAR(200));
INSERT INTO @Users VALUES
        (N'seed_bepmeo', N'seed_bepmeo@seed.foodie.local', N'Bếp Mẹ Oanh', N'Hà Nội'),
        (N'seed_linhnauan', N'seed_linhnauan@seed.foodie.local', N'Linh Nấu Ăn', N'TP. Hồ Chí Minh'),
        (N'seed_minhtu', N'seed_minhtu@seed.foodie.local', N'Minh Tú', N'Đà Nẵng'),
        (N'seed_chaykhongkhoi', N'seed_chaykhongkhoi@seed.foodie.local', N'Chay Không Khói', N'Huế'),
        (N'seed_anhbep', N'seed_anhbep@seed.foodie.local', N'Anh Bếp Biển', N'Nha Trang'),
        (N'seed_hoalaubanh', N'seed_hoalaubanh@seed.foodie.local', N'Hoa Làm Bánh', N'Hà Nội');

INSERT INTO dbo.Users (Username, Email, PasswordHash, FullName, Bio, Location, FollowersCount, FollowingCount, PostsCount, CreatedAt, UpdatedAt, RepostsCount, Role, IsAdmin)
SELECT u.Username, u.Email, N'!SEED-ACCOUNT-NO-LOGIN!', u.FullName, N'Tài khoản mẫu (seed) - có thể xóa bằng 007_SeedRecipes.down.sql', u.Location,
       0, 0, 0, DATEADD(DAY, -45, SYSUTCDATETIME()), SYSUTCDATETIME(), 0, N'user', 0
FROM @Users u
WHERE NOT EXISTS (SELECT 1 FROM dbo.Users x WHERE x.Username = u.Username OR x.Email = u.Email);

DECLARE @Seed TABLE (Cat NVARCHAR(30), UserIdx INT, Title NVARCHAR(300), Content NVARCHAR(MAX), RecipeData NVARCHAR(MAX), ImageUrl NVARCHAR(500), N INT);
INSERT INTO @Seed VALUES
    (N'mon-nuoc', 0, N'Phở bò Hà Nội nấu tại nhà', N'Nước dùng trong, thơm quế hồi, thịt bò tái mềm. Công thức mẹ truyền lại.', N'{"cookTime": "3 giờ", "servings": "4", "difficulty": "Trung bình", "ingredients": ["1 kg xương ống bò", "500 g thịt bò tái", "1 củ hành tây nướng", "1 mẩu gừng nướng", "2 hoa hồi, 1 thanh quế, 3 quả thảo quả", "Bánh phở tươi, hành lá, ngò"], "steps": ["Chần xương qua nước sôi, rửa sạch.", "Nướng hành, gừng; rang thơm hoa hồi, quế.", "Ninh xương với gia vị 2,5 giờ, hớt bọt, nêm nước mắm.", "Trụng bánh phở, xếp thịt bò, chan nước dùng nóng."]}', N'/Uploads/Posts/seed_mon-nuoc_1.jpg', 1),
    (N'mon-nuoc', 1, N'Bún riêu cua đồng', N'Riêu cua gạch vàng, nước dùng chua nhẹ từ cà chua và me.', N'{"cookTime": "1 giờ", "servings": "4", "difficulty": "Trung bình", "ingredients": ["300 g cua đồng xay", "3 quả trứng vịt", "4 quả cà chua", "Đậu phụ chiên", "Bún tươi, rau sống", "Mẻ hoặc me chua"], "steps": ["Lọc cua với nước, trộn trứng, nêm nhẹ.", "Phi hành, xào cà chua làm nước dùng.", "Cho riêu vào khi nước sôi liu riu, không khuấy mạnh.", "Thêm đậu chiên, ăn kèm bún và rau."]}', N'/Uploads/Posts/seed_mon-nuoc_2.jpg', 2),
    (N'mon-nuoc', 2, N'Mì Quảng gà', N'Mì Quảng nước sệt đậm đà, bánh tráng nướng giòn.', N'{"cookTime": "1 giờ 15 phút", "servings": "3", "difficulty": "Dễ", "ingredients": ["400 g đùi gà", "Mì Quảng tươi", "Nghệ tươi, hành tím", "Đậu phộng rang", "Bánh tráng mè", "Rau sống các loại"], "steps": ["Ướp gà với nghệ, hành, tiêu 30 phút.", "Xào gà, đổ nước xâm xấp, om đến sệt.", "Chần mì, xếp rau, chan gà và ít nước.", "Rắc đậu phộng, ăn với bánh tráng."]}', N'/Uploads/Posts/seed_mon-nuoc_3.jpg', 3),
    (N'mon-nuoc', 3, N'Hủ tiếu nước chay thanh đạm', N'Nước ngọt từ củ cải, bắp và nấm, hợp ngày rằm.', N'{"cookTime": "1 giờ", "servings": "2", "difficulty": "Dễ", "ingredients": ["1 củ cải trắng", "1 bắp ngô", "100 g nấm rơm", "Đậu phụ", "Hủ tiếu khô", "Hành phi, cần tây"], "steps": ["Ninh củ cải, bắp, nấm 40 phút lấy nước ngọt.", "Chiên vàng đậu phụ.", "Trụng hủ tiếu, xếp đậu, nấm.", "Chan nước, rắc hành phi, cần tây."]}', N'/Uploads/Posts/seed_mon-nuoc_4.jpg', 4),
    (N'mon-chay', 3, N'Đậu hũ sốt cà chua', N'Món chay dễ làm, đậu non sốt cà chua đậm vị.', N'{"cookTime": "25 phút", "servings": "3", "difficulty": "Dễ", "ingredients": ["4 bìa đậu hũ", "4 quả cà chua", "Hành lá", "Nước tương, đường, tiêu"], "steps": ["Chiên vàng đậu hũ.", "Xào cà chua nhuyễn với chút đường, nước tương.", "Cho đậu vào sốt 5 phút.", "Rắc hành lá, dùng nóng với cơm."]}', N'/Uploads/Posts/seed_mon-chay_1.jpg', 5),
    (N'mon-chay', 3, N'Gỏi cuốn chay rau củ', N'Cuốn thanh mát, chấm tương đậu phộng béo bùi.', N'{"cookTime": "30 phút", "servings": "4", "difficulty": "Dễ", "ingredients": ["Bánh tráng", "Bún tươi", "Dưa leo, cà rốt, xà lách", "Đậu hũ chiên", "Tương đậu phộng"], "steps": ["Thái rau củ và đậu hũ thành sợi.", "Nhúng bánh tráng, xếp rau, bún, đậu.", "Cuốn chặt tay.", "Chấm tương đậu phộng pha chanh."]}', N'/Uploads/Posts/seed_mon-chay_2.jpg', 6),
    (N'mon-chay', 1, N'Nấm xào sả ớt', N'Nấm đùi gà xào sả thơm cay, ăn với cơm trắng.', N'{"cookTime": "20 phút", "servings": "2", "difficulty": "Dễ", "ingredients": ["300 g nấm đùi gà", "3 cây sả", "1 trái ớt", "Nước tương chay", "Dầu ăn"], "steps": ["Cắt nấm, sả băm.", "Phi sả ớt thơm, cho nấm vào xào lửa lớn.", "Nêm nước tương, tiêu.", "Xào đến nấm săn, cháy cạnh nhẹ."]}', N'/Uploads/Posts/seed_mon-chay_3.jpg', 7),
    (N'mon-chay', 2, N'Canh bí đỏ nấm hương', N'Canh ngọt dịu từ bí đỏ, thêm nấm hương thơm.', N'{"cookTime": "30 phút", "servings": "3", "difficulty": "Dễ", "ingredients": ["300 g bí đỏ", "6 tai nấm hương", "Rau mùi", "Hạt nêm chay"], "steps": ["Ngâm nấm hương, cắt nhỏ.", "Đun nước, cho nấm và bí.", "Nấu mềm 15 phút, nêm vừa ăn.", "Thêm rau mùi trước khi tắt bếp."]}', N'/Uploads/Posts/seed_mon-chay_4.jpg', 8),
    (N'com-lua', 0, N'Cơm tấm sườn nướng', N'Sườn nướng mật ong, mỡ hành, nước mắm chua ngọt.', N'{"cookTime": "1 giờ", "servings": "3", "difficulty": "Trung bình", "ingredients": ["500 g sườn cốt lết", "Gạo tấm", "Sả, tỏi, mật ong", "Mỡ hành", "Nước mắm pha, đồ chua"], "steps": ["Ướp sườn với sả, tỏi, mật ong 2 giờ.", "Nướng 2 mặt đến xém cạnh.", "Nấu cơm tấm, làm mỡ hành.", "Dọn kèm đồ chua và nước mắm."]}', N'/Uploads/Posts/seed_com-lua_1.jpg', 9),
    (N'com-lua', 1, N'Cơm chiên dương châu', N'Cơm tơi, trứng, lạp xưởng, đậu Hà Lan.', N'{"cookTime": "20 phút", "servings": "2", "difficulty": "Dễ", "ingredients": ["2 chén cơm nguội", "2 quả trứng", "1 cây lạp xưởng", "Đậu Hà Lan, cà rốt hạt lựu", "Hành lá"], "steps": ["Đánh trứng, chiên tơi riêng.", "Xào lạp xưởng, cà rốt, đậu.", "Cho cơm vào đảo lửa lớn.", "Trộn trứng, nêm hạt nêm, rắc hành."]}', N'/Uploads/Posts/seed_com-lua_2.jpg', 10),
    (N'com-lua', 2, N'Cơm gà Hội An', N'Cơm vàng nấu nước luộc gà, gà xé trộn hành tây.', N'{"cookTime": "1 giờ 30 phút", "servings": "4", "difficulty": "Trung bình", "ingredients": ["1 con gà ta nhỏ", "2 chén gạo", "Nghệ tươi", "Hành tây, rau răm", "Muối tiêu chanh"], "steps": ["Luộc gà với nghệ, để nguội xé nhỏ.", "Nấu gạo bằng nước luộc gà.", "Trộn gà với hành tây, rau răm, chanh.", "Dọn cơm cùng gà và nước mắm gừng."]}', N'/Uploads/Posts/seed_com-lua_3.jpg', 11),
    (N'com-lua', 0, N'Xôi xéo', N'Xôi nếp dẻo, đậu xanh nhuyễn, hành phi giòn.', N'{"cookTime": "1 giờ 30 phút", "servings": "4", "difficulty": "Trung bình", "ingredients": ["500 g gạo nếp", "200 g đậu xanh", "Nghệ bột", "Hành khô phi", "Muối, dầu ăn"], "steps": ["Ngâm nếp, đậu xanh qua đêm.", "Đồ nếp với nghệ, muối 30 phút.", "Hấp đậu, nghiền nhuyễn, nắn viên.", "Xới xôi, rắc đậu xanh, hành phi."]}', N'/Uploads/Posts/seed_com-lua_4.jpg', 12),
    (N'hai-san', 4, N'Tôm rang me', N'Tôm sốt me chua ngọt, óng ánh, đưa cơm.', N'{"cookTime": "25 phút", "servings": "3", "difficulty": "Dễ", "ingredients": ["400 g tôm sú", "3 muỗng nước cốt me", "Tỏi, đường, nước mắm", "Hành lá"], "steps": ["Rửa tôm, cắt râu.", "Phi tỏi, cho tôm vào chiên sơ.", "Thêm nước me, đường, nước mắm, rim đến sệt.", "Rắc hành, dọn nóng."]}', N'/Uploads/Posts/seed_hai-san_1.jpg', 13),
    (N'hai-san', 4, N'Mực xào chua ngọt', N'Mực giòn, sốt cà chua, thơm dứa.', N'{"cookTime": "20 phút", "servings": "3", "difficulty": "Dễ", "ingredients": ["300 g mực ống", "1/4 quả dứa", "2 quả cà chua", "Hành tây, ớt chuông", "Tương cà, đường"], "steps": ["Cắt mực khía, chần sơ.", "Xào hành tây, cà chua, dứa.", "Cho mực và tương cà, đường.", "Xào lửa lớn 2 phút, tắt bếp."]}', N'/Uploads/Posts/seed_hai-san_2.jpg', 14),
    (N'hai-san', 2, N'Canh chua cá lóc', N'Canh chua miền Tây với bạc hà, thơm, cà chua.', N'{"cookTime": "40 phút", "servings": "4", "difficulty": "Trung bình", "ingredients": ["500 g cá lóc", "Me chua, thơm, cà chua", "Bạc hà, đậu bắp", "Giá, rau ngò om", "Ớt, nước mắm"], "steps": ["Ướp cá với chút muối, tiêu.", "Nấu nước me, cho cà chua, thơm.", "Thả cá, nấu chín, thêm bạc hà, đậu bắp.", "Nêm vừa ăn, rắc ngò om."]}', N'/Uploads/Posts/seed_hai-san_3.jpg', 15),
    (N'hai-san', 1, N'Ngao hấp sả', N'Ngao ngọt thịt, nước hấp thơm sả gừng.', N'{"cookTime": "15 phút", "servings": "2", "difficulty": "Dễ", "ingredients": ["500 g ngao", "3 cây sả đập dập", "Vài lát gừng", "Ớt, lá chanh"], "steps": ["Ngâm ngao nhả cát 1 giờ.", "Cho sả, gừng, ớt vào nồi.", "Xếp ngao lên, hấp đến khi mở miệng.", "Rắc lá chanh, chấm muối tiêu chanh."]}', N'/Uploads/Posts/seed_hai-san_4.jpg', 16),
    (N'trang-mieng', 5, N'Chè khúc bạch', N'Khúc bạch mềm mịn, vị sữa béo, trái cây tươi.', N'{"cookTime": "3 giờ 30 phút", "servings": "6", "difficulty": "Trung bình", "ingredients": ["10 g bột gelatin", "200 ml kem tươi", "300 ml sữa tươi", "Đường, vani", "Vải, nhãn, hạnh nhân"], "steps": ["Hòa gelatin với sữa ấm.", "Trộn kem tươi, đường, vani.", "Đổ khuôn, để đông trong tủ lạnh 3 giờ.", "Cắt miếng, ăn với trái cây."]}', N'/Uploads/Posts/seed_trang-mieng_1.jpg', 17),
    (N'trang-mieng', 5, N'Bánh flan caramel', N'Flan mềm mịn không rỗ, caramel đắng nhẹ.', N'{"cookTime": "1 giờ 30 phút", "servings": "6", "difficulty": "Trung bình", "ingredients": ["5 quả trứng", "500 ml sữa tươi", "100 g đường", "Vani", "Đường làm caramel"], "steps": ["Nấu caramel, đổ đáy khuôn.", "Đánh trứng với sữa ấm và đường, lọc.", "Hấp cách thủy lửa nhỏ 30 phút.", "Để nguội, ướp lạnh trước khi dùng."]}', N'/Uploads/Posts/seed_trang-mieng_2.jpg', 18),
    (N'trang-mieng', 3, N'Chè đậu xanh nước cốt dừa', N'Chè đậu xanh bùi, nước cốt dừa béo.', N'{"cookTime": "1 giờ", "servings": "4", "difficulty": "Dễ", "ingredients": ["200 g đậu xanh cà", "100 g đường phèn", "200 ml nước cốt dừa", "Muối, bột năng"], "steps": ["Ngâm và hấp đậu mềm.", "Nấu đậu với nước, đường phèn.", "Pha nước cốt dừa với bột năng, muối.", "Múc chè, chan nước cốt dừa."]}', N'/Uploads/Posts/seed_trang-mieng_3.jpg', 19),
    (N'trang-mieng', 5, N'Bánh chuối nướng', N'Bánh chuối nướng thơm, thơm mùi nước cốt dừa.', N'{"cookTime": "1 giờ 15 phút", "servings": "6", "difficulty": "Dễ", "ingredients": ["5 quả chuối chín", "100 g bột năng", "100 ml nước cốt dừa", "100 g đường", "Bánh mì cắt nhỏ"], "steps": ["Nghiền chuối, trộn bột năng, đường, nước cốt dừa.", "Thêm bánh mì, đổ khuôn.", "Nướng 180°C 45 phút.", "Để nguội cắt miếng."]}', N'/Uploads/Posts/seed_trang-mieng_4.jpg', 20),
    (N'do-uong', 1, N'Trà đào cam sả', N'Trà thanh mát, đào giòn, hương sả cam.', N'{"cookTime": "30 phút", "servings": "4", "difficulty": "Dễ", "ingredients": ["3 túi trà đen", "2 quả đào ngâm", "1 quả cam", "2 cây sả đập", "Đường, đá"], "steps": ["Pha trà với sả, để nguội.", "Ngâm đào với chút đường.", "Xếp đào, cam lát vào ly.", "Rót trà, thêm đá."]}', N'/Uploads/Posts/seed_do-uong_1.jpg', 21),
    (N'do-uong', 2, N'Cà phê muối', N'Vị mặn béo nhẹ lớp kem muối trên cà phê.', N'{"cookTime": "10 phút", "servings": "1", "difficulty": "Dễ", "ingredients": ["30 ml cà phê phin", "1 muỗng sữa đặc", "50 ml kem tươi", "1 nhúm muối", "Đá"], "steps": ["Pha cà phê, trộn sữa đặc.", "Đánh kem tươi với muối.", "Đổ cà phê vào ly đá.", "Phủ lớp kem muối."]}', N'/Uploads/Posts/seed_do-uong_2.jpg', 22),
    (N'do-uong', 5, N'Sinh tố bơ sữa chua', N'Sinh tố bơ béo mịn kèm sữa chua nhẹ.', N'{"cookTime": "5 phút", "servings": "2", "difficulty": "Dễ", "ingredients": ["1 quả bơ chín", "150 g sữa chua", "Sữa đặc", "Đá viên"], "steps": ["Lấy thịt bơ.", "Cho bơ, sữa chua, sữa đặc, đá vào máy.", "Xay mịn.", "Rót ra ly, dùng ngay."]}', N'/Uploads/Posts/seed_do-uong_3.jpg', 23),
    (N'do-uong', 0, N'Nước sâm mía lau', N'Nước sâm giải nhiệt từ mía lau, la hán quả.', N'{"cookTime": "1 giờ", "servings": "6", "difficulty": "Dễ", "ingredients": ["500 g mía lau", "3 trái la hán", "Rễ tranh, râu bắp", "Đường phèn"], "steps": ["Rửa sạch nguyên liệu.", "Nấu với 2 lít nước 45 phút.", "Nêm đường phèn.", "Để nguội, dùng với đá."]}', N'/Uploads/Posts/seed_do-uong_4.jpg', 24);

DECLARE @Map TABLE (UserIdx INT, Username NVARCHAR(50));
INSERT INTO @Map VALUES (0, N'seed_bepmeo'), (1, N'seed_linhnauan'), (2, N'seed_minhtu'), (3, N'seed_chaykhongkhoi'), (4, N'seed_anhbep'), (5, N'seed_hoalaubanh');

INSERT INTO dbo.Posts (UserId, PostType, Title, Content, RecipeData, Category, LikesCount, CommentsCount, SavesCount, ViewsCount, CreatedAt, UpdatedAt, RepostsCount)
SELECT us.UserId, N'recipe', s.Title, s.Content, s.RecipeData, s.Cat, 0, 0, 0, 0,
       DATEADD(HOUR, -(24 * 8 + s.N * 29), SYSUTCDATETIME()), SYSUTCDATETIME(), 0
FROM @Seed s
JOIN @Map m ON m.UserIdx = s.UserIdx
JOIN dbo.Users us ON us.Username = m.Username
WHERE NOT EXISTS (SELECT 1 FROM dbo.Posts p WHERE p.UserId = us.UserId AND p.Title = s.Title AND p.PostType = N'recipe');

INSERT INTO dbo.PostImages (PostId, ImageUrl, DisplayOrder)
SELECT p.PostId, s.ImageUrl, 0
FROM @Seed s
JOIN @Map m ON m.UserIdx = s.UserIdx
JOIN dbo.Users us ON us.Username = m.Username
JOIN dbo.Posts p ON p.UserId = us.UserId AND p.Title = s.Title AND p.PostType = N'recipe'
WHERE NOT EXISTS (SELECT 1 FROM dbo.PostImages i WHERE i.PostId = p.PostId);

/* Tương tác mẫu: mỗi tài khoản mẫu like/lưu/bình luận một phần bài của người khác, thời điểm rải trong ~6 ngày
   (một phần nằm trong 24h gần nhất để thấy trang "Hôm nay"). Chỉ thêm cho bài chưa có tương tác từ tài khoản seed. */
DECLARE @SeedPosts TABLE (PostId INT PRIMARY KEY, OwnerId INT);
INSERT INTO @SeedPosts SELECT p.PostId, p.UserId FROM dbo.Posts p JOIN dbo.Users u ON u.UserId = p.UserId WHERE u.Username LIKE N'seed[_]%' AND p.PostType = N'recipe';
DECLARE @SeedUsers TABLE (UserId INT PRIMARY KEY);
INSERT INTO @SeedUsers SELECT UserId FROM dbo.Users WHERE Username LIKE N'seed[_]%';

INSERT INTO dbo.Likes (UserId, PostId, CreatedAt)
SELECT su.UserId, sp.PostId, DATEADD(MINUTE, -((sp.PostId * 37 + su.UserId * 53) % 8600 + 5), SYSUTCDATETIME())
FROM @SeedPosts sp CROSS JOIN @SeedUsers su
WHERE su.UserId <> sp.OwnerId AND (sp.PostId * 7 + su.UserId * 13) % 5 < 3
  AND NOT EXISTS (SELECT 1 FROM dbo.Likes l WHERE l.UserId = su.UserId AND l.PostId = sp.PostId);

INSERT INTO dbo.Saves (UserId, PostId, CollectionName, CreatedAt)
SELECT su.UserId, sp.PostId, N'Mặc định', DATEADD(MINUTE, -((sp.PostId * 41 + su.UserId * 29) % 8600 + 5), SYSUTCDATETIME())
FROM @SeedPosts sp CROSS JOIN @SeedUsers su
WHERE su.UserId <> sp.OwnerId AND (sp.PostId * 11 + su.UserId * 3) % 5 < 2
  AND NOT EXISTS (SELECT 1 FROM dbo.Saves s WHERE s.UserId = su.UserId AND s.PostId = sp.PostId);

INSERT INTO dbo.Comments (PostId, UserId, ParentId, Content, CreatedAt)
SELECT sp.PostId, su.UserId, NULL,
       CHOOSE((sp.PostId + su.UserId) % 4 + 1, N'Làm theo thử rồi, ngon lắm!', N'Công thức dễ làm, cảm ơn bạn đã chia sẻ.', N'Mình sẽ nấu món này cuối tuần.', N'Nhìn hấp dẫn quá!'),
       DATEADD(MINUTE, -((sp.PostId * 19 + su.UserId * 61) % 7000 + 5), SYSUTCDATETIME())
FROM @SeedPosts sp CROSS JOIN @SeedUsers su
WHERE su.UserId <> sp.OwnerId AND (sp.PostId * 5 + su.UserId * 17) % 7 < 2
  AND NOT EXISTS (SELECT 1 FROM dbo.Comments c WHERE c.PostId = sp.PostId AND c.UserId = su.UserId);

/* Đồng bộ bộ đếm theo dữ liệu thật để số like/lưu/bình luận hiển thị khớp bảng chi tiết */
UPDATE p SET LikesCount = (SELECT COUNT(1) FROM dbo.Likes l WHERE l.PostId = p.PostId),
             SavesCount = (SELECT COUNT(1) FROM dbo.Saves s WHERE s.PostId = p.PostId),
             CommentsCount = (SELECT COUNT(1) FROM dbo.Comments c WHERE c.PostId = p.PostId)
FROM dbo.Posts p JOIN @SeedPosts sp ON sp.PostId = p.PostId;

UPDATE u SET PostsCount = (SELECT COUNT(1) FROM dbo.Posts p WHERE p.UserId = u.UserId)
FROM dbo.Users u WHERE u.Username LIKE N'seed[_]%';

COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO

SELECT c.Slug, COUNT(p.PostId) AS RecipeCount
FROM dbo.Categories c LEFT JOIN dbo.Posts p ON p.Category = c.Slug AND p.PostType = N'recipe'
GROUP BY c.Slug, c.SortOrder ORDER BY c.SortOrder;
GO
