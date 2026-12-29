<%@ Page Language="C#" AutoEventWireup="true" CodeBehind="Default.aspx.cs" Inherits="FoodieProject.Default" %>
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Foodie – Chia sẻ ẩm thực</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Scripts/vendor/leaflet/leaflet.css") %>" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/01-base.css") %>" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/02-layout.css") %>" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/03-post.css") %>?v=20261029-layoutfix1" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/04-explore.css") %>" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/05-map.css") %>?v=20261031-map1" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/06-pages.css") %>?v=20261125-avatar2" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/07-modal.css") %>?v=20261029-layoutfix1" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/08-write.css") %>" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/09-effects.css") %>" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/10-auth.css") %>" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/11-components.css") %>" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/12-admin.css") %>" />
    <link rel="stylesheet" href="<%= ResolveUrl("~/Content/foodie/13-typography.css") %>?v=20261031-font1" />
    <script defer src="<%= ResolveUrl("~/Scripts/vendor/leaflet/leaflet.js") %>"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/config.js") %>"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/utils.js") %>?v=20261125-avatar2"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/auth.js") %>?v=20261125-avatar1"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/api.js") %>?v=20261031-saved1"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/feed.js") %>?v=20261031-profile1"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/post-modal.js") %>?v=20261029-explore1"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/explore.js") %>?v=20261029-explore1"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/write.js") %>?v=20261029-explore1"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/profile.js") %>?v=20261125-avatar3"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/foodmap.js") %>?v=20261031-map1"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/map.js") %>?v=20261029-restaurantbackend2"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/admin.js") %>?v=20261029-restaurantbackend2"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/restaurants.js") %>?v=20261029-layoutfix1"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/image-crop.js") %>?v=20261125-avatar2"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/profile-card.js") %>?v=20261125-avatar2"></script>
    <script defer src="<%= ResolveUrl("~/Scripts/app/main.js") %>?v=20261125-avatar2"></script>
</head>
<body>

    <div class="app">

        <!-- ===== LEFT SIDEBAR ===== -->
        <aside class="sidebar">
            <div class="logo" onclick="showPage('home')"><span class="logo-dot"></span>foodie</div>
            <nav class="nav">
                <button class="nav-item active" onclick="showPage('home')" id="nav-home">
                    <svg viewBox="0 0 20 20" fill="currentColor"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7A1 1 0 003 11h1v6a1 1 0 001 1h4v-4h2v4h4a1 1 0 001-1v-6h1a1 1 0 00.707-1.707l-7-7z" /></svg>
                    Trang chủ
                </button>
                <button class="nav-item" onclick="showPage('explore')" id="nav-explore">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="9" r="6" /><path d="M15 15l3 3" /></svg>
                    Khám phá
                </button>
                <button class="nav-item" onclick="showPage('recipes')" id="nav-recipes">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                    Công thức
                </button>
                <button class="nav-item" onclick="showPage('map')" id="nav-map">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 11 7 11s7-5.75 7-11c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" /></svg>
                    Bản đồ quán ăn
                </button>
                <button class="nav-item" onclick="showPage('reviews')" id="nav-reviews">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>
                    Review quán
                </button>
                <div class="nav-divider"></div>
                <button class="nav-item" onclick="requireLogin('saved')" id="nav-saved">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 5a2 2 0 012-2h6a2 2 0 012 2v14l-5-3-5 3V5z" /></svg>
                    Đã lưu
                </button>
                <button class="nav-item" onclick="requireLogin('profile')" id="nav-profile">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    Hồ sơ của tôi
                </button>
                <div id="nav-admin-wrap" style="display:none;">
                    <div class="nav-divider"></div>
                    <button class="nav-item" onclick="requireLogin('admin')" id="nav-admin"
                            style="color:var(--red);">
                        <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z" clip-rule="evenodd"/></svg>
                        Quản trị
                    </button>
                </div>
                <button class="nav-item" onclick="requireLogin('write')" id="nav-write" style="margin-top:8px;background:var(--orange-pale);color:var(--orange);border:1px solid #F4C4A0;">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 5v10M5 10h10" /></svg>
                    Đăng bài mới
                </button>
                <!-- Admin sidebar panel (chỉ hiện khi ở trang admin) -->
            <div id="admin-nav-panel" style="display:none;margin-top:8px;">
                <div class="nav-divider"></div>
                <div style="font-size:11px;font-weight:600;color:var(--ink4);text-transform:uppercase;letter-spacing:.08em;padding:4px 12px 8px;">Quản trị hệ thống</div>
                <button class="nav-item" onclick="adminSwitchTab('stats')"       id="anav-stats">📊 Thống kê</button>
                <button class="nav-item" onclick="adminSwitchTab('users')"       id="anav-users">👥 Người dùng</button>
                <button class="nav-item" onclick="adminSwitchTab('posts')"       id="anav-posts">📝 Bài viết</button>
                <button class="nav-item" onclick="adminSwitchTab('restaurants')" id="anav-restaurants">🏪 Nhà hàng</button>
                    <button class="nav-item" onclick="adminSwitchTab('comments')"    id="anav-comments">💬 Bình luận</button>
                <div class="nav-divider"></div>
                <button class="nav-item" onclick="showPage('home')" style="color:var(--ink3);font-size:13px;">← Quay lại</button>
            </div>
            </nav>
            <div class="sidebar-bottom">
                <!-- Khách chưa đăng nhập -->
                <div id="sidebar-guest">
                    <button class="btn-login-sidebar" onclick="openAuthModal('login')">Đăng nhập</button>
                </div>
                <!-- Đã đăng nhập -->
                <div id="sidebar-user" style="display:none;">
                    <div class="user-chip" onclick="requireLogin('profile')" style="cursor:pointer;">
                        <div class="user-avatar-dyn" id="sidebar-avatar">?</div>
                        <div>
                            <div class="user-name" id="sidebar-name">...</div>
                            <div class="user-handle" id="sidebar-handle">@...</div>
                        </div>
                    </div>
                    <button class="btn-logout-sidebar" onclick="doLogout()">Đăng xuất</button>
                </div>
            </div>
        </aside>

        <!-- ===== MAIN CONTENT ===== -->
        <main style="border-right:1px solid var(--border);min-height:100vh;overflow-y:auto;">
            <!-- PAGE: HOME -->
            <div class="page active" id="page-home">
                <div class="feed-header">
    <div class="feed-tabs">
    <div class="feed-tab active" data-type="foryou">Dành cho bạn</div>
    <div class="feed-tab" data-type="following">Đang theo dõi</div>
    <div class="feed-tab" data-type="recipe">Công thức mới</div>
    <div class="feed-tab" data-type="review">Review nổi bật</div>
</div>
                </div>
                <div class="compose-box" id="compose-box" style="display:none;">
                    <div class="compose-avatar" id="compose-avatar-initials">NT</div>
                    <div class="compose-input">
                        <input placeholder="Chia sẻ công thức, review quán ăn hoặc địa điểm…" />
                        <div class="compose-divider"></div>
                        <div class="compose-actions">
                            <button class="compose-btn-icon" onclick="showPage('write')">
                                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="12" height="10" rx="2" /><circle cx="5.5" cy="6" r="1.5" /><path d="M2 10l3-3 3 3 2-2 4 4" /></svg>
                                Ảnh / Video
                            </button>
                            <button class="compose-btn-icon" onclick="showPage('write')">
                                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 4h8M4 8h6M4 12h4" /></svg>
                                Công thức
                            </button>
                            <button class="compose-btn-icon" onclick="showPage('write')">
                                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 1.5a5 5 0 00-5 5c0 3.75 5 8 5 8s5-4.25 5-8a5 5 0 00-5-5zm0 6.5a1.5 1.5 0 110-3 1.5 1.5 0 010 3z" /></svg>
                                Địa điểm
                            </button>
                            <button class="compose-post" onclick="showPage('write')">Đăng</button>
                        </div>
                    </div>
                </div>

               <!-- Feed container – JS sẽ inject bài thật vào đây -->
<div id="feed-container">
    <div id="feed-loading" style="padding:40px;text-align:center;color:var(--ink3);font-size:14px;">
        Đang tải bài viết…
    </div>
</div>
            </div><!-- đóng #page-home -->

            <!-- PAGE: EXPLORE (danh mục, thịnh hành: render bởi Scripts/app/explore.js từ API) -->
            <div class="page" id="page-explore">
                <div class="page-header">
                    <div class="page-title">Khám phá</div>
                    <div class="page-subtitle">Tìm kiếm món ăn, công thức, quán ăn yêu thích</div>
                </div>
               <div class="big-search">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="9" r="6" /><path d="M15 15l3 3" /></svg>
                    <input id="explore-search-input" placeholder="Tìm kiếm món ăn, quán, nguyên liệu, địa điểm…" aria-label="Tìm kiếm"
                           onkeydown="if(event.key==='Enter') doSearch(this.value)"
                           oninput="onSearchInput(this.value)" />
                </div>
                <div id="search-results-container" style="display:none;padding:0 0 20px;"></div>
                <div id="explore-browse">
                    <div class="explore-head">
                        <div class="explore-head-title">Danh mục <span class="explore-head-sub" id="explore-total"></span></div>
                        <button type="button" class="explore-link" data-action="open-category" data-slug="">Xem tất cả công thức →</button>
                    </div>
                    <div class="category-grid" id="explore-categories" aria-live="polite"></div>
                    <div class="explore-head">
                        <div class="explore-head-title" id="trend-title">Đang thịnh hành hôm nay</div>
                        <div class="trend-range" id="trend-range">
                            <button type="button" class="pill active" data-action="trend-range" data-range="day" aria-pressed="true">Hôm nay</button>
                            <button type="button" class="pill" data-action="trend-range" data-range="week" aria-pressed="false">Tuần này</button>
                        </div>
                    </div>
                    <div class="explore-grid" id="explore-trending" aria-live="polite"></div>
                    <div class="explore-head"><div class="explore-head-title">Quán ăn nổi bật</div></div>
                    <div class="explore-grid">
                        <div class="explore-card" id="explore-featured-restaurant"><div class="explore-card-img img-green">Đang tải nhà hàng…</div><div class="explore-card-body"><div class="explore-card-title">Đang tải dữ liệu thật</div><div class="explore-card-meta">Kết nối danh sách nhà hàng</div></div></div>
                    </div>
                </div>
            </div>

            <!-- PAGE: RECIPES (render bởi Scripts/app/explore.js từ /api/posts/feed?type=recipe) -->
            <div class="page" id="page-recipes">
                <div class="page-header"><div class="page-title">Công thức nấu ăn</div><div class="page-subtitle" id="recipes-subtitle">Công thức từ cộng đồng</div></div>
                <div class="recipe-toolbar">
                    <div class="recipe-filters" id="recipe-filters" role="group" aria-label="Lọc theo danh mục"></div>
                    <label class="recipe-sort"><span>Sắp xếp</span>
                        <select id="recipe-sort" aria-label="Sắp xếp công thức">
                            <option value="latest">Mới nhất</option>
                            <option value="likes">Nhiều lượt thích</option>
                        </select>
                    </label>
                </div>
                <div class="recipe-grid" id="recipe-grid" aria-live="polite"></div>
                <div id="recipe-more"></div>
            </div>

            <!-- PAGE: MAP -->
            <div class="page" id="page-map">
                <div class="map-page" style="height:100vh;">
                    <div class="map-search-bar">
                        <input id="map-search-input" placeholder="Tìm quán ăn, địa chỉ, loại ẩm thực…" onkeydown="if(event.key==='Enter') loadMapRestaurants()" />
                        <button class="map-filter-btn" data-map-filter="nearby">Gần tôi</button>
                        <button class="map-filter-btn" data-map-filter="openNow">Đang mở</button>
                        <button class="map-filter-btn" data-map-filter="minRating">★ 4.5+</button>
                        <button class="map-filter-btn" data-map-filter="maxPrice">Giá rẻ</button>
                    </div>
                    <div class="map-content" style="height:calc(100vh - 57px);">
                        <div class="map-list">
                            <div class="map-list-header" id="map-list-header">Nhà hàng công khai</div>
                            <div id="map-restaurant-list">
                                <div style="padding:16px;color:var(--ink3);">Đang tải nhà hàng…</div>
                            </div>
                        </div>
                        <!-- Map view -->
                        <div class="map-view">
                            <div id="map-canvas" aria-label="Bản đồ quán ăn"></div>
                            <div id="map-marker-empty" style="position:absolute;top:16px;left:16px;padding:8px 10px;background:rgba(255,255,255,.86);border-radius:8px;font-size:12px;color:var(--ink2);pointer-events:none;">Đang tải vị trí nhà hàng…</div>
                            <div class="map-popup">
                                <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
                                    <div style="width:40px;height:40px;border-radius:10px;background:linear-gradient(135deg,#FDEBD0,#F4A96A);display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">🍜</div>
                                    <div>
                                        <div class="map-popup-name" id="map-popup-name">Chưa chọn nhà hàng</div>
                                        <div class="map-popup-addr" id="map-popup-addr">Chọn một nhà hàng trong danh sách.</div>
                                    </div>
                                </div>
                                <div class="map-popup-actions">
                                    <a class="map-popup-btn secondary" id="map-popup-maps-link" href="#" target="_blank" rel="noopener noreferrer" style="display:none;">Xem trên Maps</a>
                                    <a class="map-popup-btn primary" id="map-popup-directions-link" href="#" target="_blank" rel="noopener noreferrer" style="display:none;">Chỉ đường ↗</a>
                                    <button class="map-popup-btn secondary" onclick="showSelectedRestaurantReview()" style="flex:0.7;">Review</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- PAGE: REVIEWS -->
            <div class="page" id="page-reviews">
                <div class="review-hero">
                    <div class="page-title">Review quán ăn</div>
                    <div class="page-subtitle" style="margin-top:4px;">Đánh giá thực từ cộng đồng Foodie</div>
                    <div class="review-search">
                        <input id="restaurant-search-input" placeholder="Tên quán, món ăn, địa điểm, khu vực…" onkeydown="if(event.key==='Enter') loadRestaurantDirectory()" />
                        <button onclick="loadRestaurantDirectory()">Tìm kiếm</button>
                    </div>
                </div>
                <div class="review-filters-bar">
                    <span class="pill active" data-review-filter="all" role="button" tabindex="0" onclick="setReviewFilter(this)">Tất cả</span>
                    <span class="pill" data-review-filter="five" role="button" tabindex="0" onclick="setReviewFilter(this)">★★★★★ 5 sao</span>
                    <span class="pill" data-review-filter="nearby" role="button" tabindex="0" onclick="setReviewFilter(this)">Gần tôi</span>
                    <span class="pill" data-review-filter="open" role="button" tabindex="0" onclick="setReviewFilter(this)">Đang mở</span>
                    <span class="pill" data-review-filter="cheap" role="button" tabindex="0" onclick="setReviewFilter(this)">Giá rẻ &lt; 50k</span>
                    <span class="pill" data-review-filter="restaurant" role="button" tabindex="0" onclick="setReviewFilter(this)">Nhà hàng</span>
                    <span class="pill" data-review-filter="street" role="button" tabindex="0" onclick="setReviewFilter(this)">Quán vỉa hè</span>
                </div>
                <div class="review-list" id="restaurant-review-list">
                    <div style="padding:24px;text-align:center;color:var(--ink3);">Đang tải nhà hàng…</div>
                </div>
            </div>

            <!-- PAGE: SAVED -->
            <div class="page" id="page-saved">
                <div class="page-header"><div class="page-title">Đã lưu</div><div class="page-subtitle">Bộ sưu tập công thức và quán ăn của bạn</div></div>
                <div class="saved-tabs">
                    <div class="saved-tab active" data-saved-filter="all" onclick="setSavedFilter(this,'all')">Tất cả (0)</div>
                    <div class="saved-tab" data-saved-filter="recipe" onclick="setSavedFilter(this,'recipe')">Công thức (0)</div>
                    <div class="saved-tab" data-saved-filter="place" onclick="setSavedFilter(this,'place')">Quán ăn (0)</div>
                    <div class="saved-tab" data-saved-filter="article" onclick="setSavedFilter(this,'article')">Bài viết (0)</div>
                </div>
               <div class="saved-grid" id="saved-grid-real">
                    <div style="padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>
                </div>
            </div>

            <!-- PAGE: PROFILE -->
            <div class="page" id="page-profile">
                <div class="profile-cover" id="profile-cover-bg"></div>
                <div class="profile-info">
                    <div class="profile-avatar-wrap">
                        <div class="profile-big-avatar" id="profile-big-avatar">?</div>
                        <button class="profile-edit-btn" onclick="openEditProfileModal()">Chỉnh sửa hồ sơ</button>
                        <button class="follow-btn profile-follow-btn" id="profile-follow-btn" style="display:none;" onclick="profileFollowToggle(this,event)">+ Theo dõi</button>
                    </div>
                    <div class="profile-name" id="profile-name">—</div>
                    <div class="profile-handle" id="profile-handle">@— · —</div>
                    <div class="profile-bio" id="profile-bio" style="color:var(--ink3);font-style:italic;">Chưa có giới thiệu.</div>
                    <div class="profile-stats">
                        <div class="profile-stat"><div class="profile-stat-num" id="stat-posts">0</div><div class="profile-stat-label">Bài đăng</div></div>
                        <div class="profile-stat clickable" role="button" tabindex="0" onclick="openFollowList('followers')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openFollowList('followers');}"><div class="profile-stat-num" id="stat-followers">0</div><div class="profile-stat-label">Người theo dõi</div></div>
                        <div class="profile-stat clickable" role="button" tabindex="0" onclick="openFollowList('following')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openFollowList('following');}"><div class="profile-stat-num" id="stat-following">0</div><div class="profile-stat-label">Đang theo dõi</div></div>
                    </div>
                </div>
                <div class="profile-tabs">
                    <div class="profile-tab active" onclick="switchProfileTab(this,'all')">Bài đăng</div>
                    <div class="profile-tab" onclick="switchProfileTab(this,'recipe')">Công thức</div>
                    <div class="profile-tab" onclick="switchProfileTab(this,'review')">Review</div>
                    <div class="profile-tab" onclick="switchProfileTab(this,'location')">Địa điểm</div>
                    <div class="profile-tab" onclick="switchProfileTab(this,'repost')">🔁 Đăng lại</div>
                </div>
                <div class="profile-posts-grid" id="profile-posts-grid">
                    <div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);font-size:14px;">Đang tải bài viết…</div>
                </div>
            </div>

            <!-- MODAL: EDIT PROFILE -->
            <div class="modal-overlay" id="edit-profile-modal" onclick="closeEditProfileModal(event)">
                <div class="modal" style="max-width:480px;" onclick="event.stopPropagation()">
                    <div class="modal-close" onclick="closeEditProfileModal()">✕</div>
                    <div class="modal-content" style="padding:24px;">
                        <div style="font-family:var(--serif);font-size:20px;font-weight:700;color:var(--ink);margin-bottom:18px;">Chỉnh sửa hồ sơ</div>
                        <div id="edit-msg" class="auth-msg" style="margin-bottom:12px;"></div>
                        <div class="edit-media">
                            <div class="write-label">Ảnh bìa</div>
                            <div class="edit-cover" id="edit-cover-preview"></div>
                            <div class="edit-media-actions">
                                <button type="button" class="btn-media" id="edit-cover-pick" onclick="document.getElementById('edit-cover-file').click()">📷 Đổi ảnh bìa</button>
                                <button type="button" class="btn-media btn-media-ghost" id="edit-cover-remove" onclick="removeProfileImage('cover')">Gỡ ảnh bìa</button>
                            </div>
                            <div class="write-label" style="margin-top:14px;">Ảnh đại diện</div>
                            <div class="edit-avatar-row">
                                <div class="edit-avatar" id="edit-avatar-preview">?</div>
                                <div class="edit-media-actions" style="margin-top:0;">
                                    <button type="button" class="btn-media" id="edit-avatar-pick" onclick="document.getElementById('edit-avatar-file').click()">📷 Đổi ảnh đại diện</button>
                                    <button type="button" class="btn-media btn-media-ghost" id="edit-avatar-remove" onclick="removeProfileImage('avatar')">Gỡ ảnh</button>
                                </div>
                            </div>
                            <div class="edit-media-hint">JPG, PNG, WEBP hoặc GIF · ảnh thường mở khung cắt để bạn canh vị trí; GIF được giữ nguyên để còn chuyển động (tự căn giữa, tối đa 3MB cho ảnh đại diện, 5MB cho ảnh bìa).</div>
                            <input type="file" id="edit-cover-file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onchange="onProfileImagePicked('cover', this)" />
                            <input type="file" id="edit-avatar-file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onchange="onProfileImagePicked('avatar', this)" />
                        </div>
                        <div class="write-form">
                            <div>
                                <div class="write-label">Họ và tên</div>
                                <input class="write-input" id="edit-fullname" placeholder="Tên hiển thị của bạn" />
                            </div>
                            <div>
                                <div class="write-label">Giới thiệu bản thân</div>
                                <textarea class="write-textarea" id="edit-bio" placeholder="Mô tả ngắn về bạn, sở thích ẩm thực…" style="min-height:80px;"></textarea>
                            </div>
                            <div style="display:flex;gap:10px;margin-top:8px;">
                                <button class="btn-cancel" onclick="closeEditProfileModal()" style="flex:1;">Huỷ</button>
                                <button class="btn-submit" onclick="saveEditProfile()" style="flex:2;">Lưu thay đổi</button>
                            </div>
                        </div>
                </div>
            </div>
        </div><!-- đóng #page-profile -->

            <!-- PAGE: ADMIN -->
            <div class="page" id="page-admin">
                <div style="padding:24px;">
                    <!-- Tabs -->
                    <div style="display:flex;gap:8px;margin-bottom:20px;border-bottom:1px solid var(--border);padding-bottom:0;">
                        <button class="admin-tab active" data-tab="stats"       onclick="adminSwitchTab('stats')"       id="atab-stats">📊 Thống kê</button>
                        <button class="admin-tab"        data-tab="users"       onclick="adminSwitchTab('users')"       id="atab-users">👥 Người dùng</button>
                        <button class="admin-tab"        data-tab="posts"       onclick="adminSwitchTab('posts')"       id="atab-posts">📝 Bài viết</button>
                        <button class="admin-tab"        data-tab="restaurants" onclick="adminSwitchTab('restaurants')" id="atab-restaurants">🏪 Nhà hàng</button>
                        <button class="admin-tab"        data-tab="comments"    onclick="adminSwitchTab('comments')"    id="atab-comments">💬 Bình luận</button>
                    </div>
                    <!-- Content -->
                    <div id="admin-main-content">
                        <div style="padding:40px;text-align:center;color:var(--ink3);">Đang tải…</div>
                    </div>
                </div>
            </div><!-- đóng #page-admin -->

        </main><!-- đóng <main> -->

        <!-- PAGE: WRITE (nằm ngoài main, như 1 overlay page) -->
      <div id="page-write" style="display:none;position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.5);overflow-y:auto;">
    <div class="write-page" style="max-width:660px;margin:40px auto;padding:28px;background:#faf8f4;border-radius:20px;position:relative;">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
    <div class="write-header" style="margin:0;">Đăng bài mới</div>
    <button onclick="showPage('home')" style="background:none;border:none;font-size:22px;cursor:pointer;color:var(--ink3);padding:4px 8px;">✕</button>
</div>
                <div class="write-sub">Chia sẻ công thức, review quán hoặc đánh dấu địa điểm yêu thích</div>
                <div class="write-type-grid">
                    <div class="write-type-btn active" onclick="selectType(this,'recipe')"><div class="write-type-icon">📋</div><div class="write-type-label">Công thức</div></div>
                    <div class="write-type-btn" onclick="selectType(this,'photo')"><div class="write-type-icon">📸</div><div class="write-type-label">Ảnh/Bài viết</div></div>
                    <div class="write-type-btn" onclick="selectType(this,'review')"><div class="write-type-icon">⭐</div><div class="write-type-label">Review quán</div></div>
                    <div class="write-type-btn" onclick="selectType(this,'location')"><div class="write-type-icon">📍</div><div class="write-type-label">Địa điểm</div></div>
                </div>

                <!-- FORM: Công thức / Ảnh / Địa điểm -->
                <div class="write-form" id="write-form-recipe">
                    <div><div class="write-label">Tiêu đề *</div><input id="wr-title" class="write-input" placeholder="Ví dụ: Bún bò Huế chuẩn vị mẹ nấu" /></div>
                    <div><div class="write-label">Mô tả / Nội dung</div><textarea id="wr-content" class="write-textarea" placeholder="Chia sẻ đôi điều về món ăn hay địa điểm này…"></textarea></div>
                    <div id="wr-recipe-extra">
                        <div>
                            <div class="write-label">Danh mục *</div>
                            <select id="wr-category" class="write-input" aria-describedby="wr-category-hint">
                                <option value="">-- Chọn danh mục --</option>
                            </select>
                            <div id="wr-category-hint" style="font-size:11px;color:var(--ink4);margin-top:4px;"></div>
                        </div>
                        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
                            <div><div class="write-label">Thời gian nấu</div><input id="wr-cook-time" class="write-input" placeholder="Ví dụ: 1 giờ" /></div>
                            <div><div class="write-label">Khẩu phần</div><input id="wr-servings" class="write-input" placeholder="Số người" /></div>
                            <div><div class="write-label">Độ khó</div>
                                <select id="wr-difficulty" class="write-input">
                                    <option value="Dễ">Dễ</option>
                                    <option value="Trung bình">Trung bình</option>
                                    <option value="Khó">Khó</option>
                                </select>
                            </div>
                        </div>
                        <div><div class="write-label">Nguyên liệu <span style="font-size:11px;color:var(--ink4);">(mỗi dòng 1 nguyên liệu)</span></div><textarea id="wr-ingredients" class="write-textarea" placeholder="500g thịt bò&#10;2 cây sả…" style="min-height:80px;"></textarea></div>
                        <div><div class="write-label">Các bước thực hiện <span style="font-size:11px;color:var(--ink4);">(mỗi dòng 1 bước)</span></div><textarea id="wr-steps" class="write-textarea" placeholder="Hầm xương 3 tiếng…&#10;Ướp thịt 30 phút…" style="min-height:120px;"></textarea></div>
                    </div>
                    <div id="wr-location-extra" style="display:none;">
                        <div><div class="write-label">Tên địa điểm *</div><input id="wr-loc-name" class="write-input" placeholder="Tên quán, địa điểm…" /></div>
                        <div style="margin-top:10px;"><div class="write-label">Địa chỉ</div><input id="wr-loc-addr" class="write-input" placeholder="Số nhà, đường, quận, thành phố…" /></div>
                    </div>
                    <div>
                        <div class="write-label">Ảnh <span style="font-size:11px;color:var(--ink4);">(tùy chọn)</span></div>
                        <input type="file" id="wr-image-file" accept="image/*" style="display:none;" onchange="previewWriteImage(this,'wr-preview')" />
                        <div onclick="document.getElementById('wr-image-file').click()"
                             style="border:2px dashed #d4b8a0;border-radius:12px;padding:24px;text-align:center;cursor:pointer;color:#a07850;font-size:13px;background:#fdf6f0;">
                            📸 Nhấn để chọn ảnh từ máy
                        </div>
                        <img id="wr-preview" style="display:none;width:100%;border-radius:10px;margin-top:8px;max-height:260px;object-fit:cover;" />
                    </div>
                    <div id="wr-submit-status" style="display:none;padding:10px 14px;border-radius:10px;font-size:13px;"></div>
                    <div class="write-submit-row">
                        <button class="btn-cancel" onclick="showPage('home')">Huỷ</button>
                        <button class="btn-submit" id="wr-submit-btn" onclick="submitPost()">Đăng bài ✓</button>
                    </div>
                </div>

                <!-- FORM: Review quán -->
                <div class="write-form" id="write-form-review" style="display:none;">
                    <div><div class="write-label">Tên quán *</div><input id="rv-name" class="write-input" placeholder="Tên quán ăn, nhà hàng…" /></div>
                    <div><div class="write-label">Địa chỉ quán *</div><input id="rv-address" class="write-input" placeholder="Số nhà, đường, quận, thành phố…" /></div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                        <div><div class="write-label">Thành phố</div><input id="rv-city" class="write-input" placeholder="TP.HCM, Hà Nội…" /></div>
                        <div><div class="write-label">Khoảng giá</div>
                            <select id="rv-price" class="write-input">
                                <option value="">-- Chọn --</option>
                                <option value="&lt;50k">Dưới 50k</option>
                                <option value="50k-100k">50k – 100k</option>
                                <option value="100k-200k">100k – 200k</option>
                                <option value="200k+">Trên 200k</option>
                            </select>
                        </div>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                        <div><div class="write-label">Quận / Huyện</div><input id="rv-district" class="write-input" maxlength="100" placeholder="Hải Châu, Cẩm Lệ…" /></div>
                        <div><div class="write-label">Loại ẩm thực</div><input id="rv-cuisine" class="write-input" maxlength="50" placeholder="Lẩu, Bún phở, Hải sản…" /></div>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
                        <div><div class="write-label">Số điện thoại</div><input id="rv-phone" class="write-input" maxlength="20" inputmode="tel" placeholder="0905 123 456" /></div>
                        <div><div class="write-label">Giờ mở cửa</div><input id="rv-open-time" type="time" class="write-input" /></div>
                        <div><div class="write-label">Giờ đóng cửa</div><input id="rv-close-time" type="time" class="write-input" /></div>
                    </div>
                    <div>
                        <div class="write-label">Tọa độ quán <span style="font-size:11px;color:var(--ink4);">(để hiển thị trên bản đồ — tùy chọn, nhập cả hai hoặc bỏ trống)</span></div>
                        <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:center;">
                            <input id="rv-lat" class="write-input" inputmode="decimal" placeholder="Vĩ độ, ví dụ 16.047079" onpaste="handleCoordinatePaste(event)" />
                            <input id="rv-lng" class="write-input" inputmode="decimal" placeholder="Kinh độ, ví dụ 108.206230" />
                            <button type="button" class="btn-cancel" id="rv-geo-btn" onclick="useCurrentLocationForReview()" style="white-space:nowrap;">📍 Vị trí của tôi</button>
                        </div>
                        <div style="font-size:11px;color:var(--ink4);margin-top:4px;">Mẹo: trên Google Maps bấm chuột phải vào quán rồi bấm dòng tọa độ để sao chép, sau đó dán cả “vĩ độ, kinh độ” vào ô Vĩ độ.</div>
                    </div>
                    <div class="write-label" style="margin-bottom:6px;">Đánh giá chi tiết</div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <div><div style="font-size:12px;color:var(--ink3);margin-bottom:4px;">Hương vị</div><div class="star-picker" id="sp-taste" data-val="5"><span onclick="setStarGroup('sp-taste',1)">★</span><span onclick="setStarGroup('sp-taste',2)">★</span><span onclick="setStarGroup('sp-taste',3)">★</span><span onclick="setStarGroup('sp-taste',4)">★</span><span onclick="setStarGroup('sp-taste',5)">★</span></div></div>
                        <div><div style="font-size:12px;color:var(--ink3);margin-bottom:4px;">Giá cả</div><div class="star-picker" id="sp-price" data-val="5"><span onclick="setStarGroup('sp-price',1)">★</span><span onclick="setStarGroup('sp-price',2)">★</span><span onclick="setStarGroup('sp-price',3)">★</span><span onclick="setStarGroup('sp-price',4)">★</span><span onclick="setStarGroup('sp-price',5)">★</span></div></div>
                        <div><div style="font-size:12px;color:var(--ink3);margin-bottom:4px;">Không gian</div><div class="star-picker" id="sp-space" data-val="5"><span onclick="setStarGroup('sp-space',1)">★</span><span onclick="setStarGroup('sp-space',2)">★</span><span onclick="setStarGroup('sp-space',3)">★</span><span onclick="setStarGroup('sp-space',4)">★</span><span onclick="setStarGroup('sp-space',5)">★</span></div></div>
                        <div><div style="font-size:12px;color:var(--ink3);margin-bottom:4px;">Phục vụ</div><div class="star-picker" id="sp-service" data-val="5"><span onclick="setStarGroup('sp-service',1)">★</span><span onclick="setStarGroup('sp-service',2)">★</span><span onclick="setStarGroup('sp-service',3)">★</span><span onclick="setStarGroup('sp-service',4)">★</span><span onclick="setStarGroup('sp-service',5)">★</span></div></div>
                    </div>
                    <div><div class="write-label">Tiêu đề review <span style="font-size:11px;color:var(--ink4);">(tùy chọn)</span></div><input id="rv-title" class="write-input" maxlength="300" placeholder="Ví dụ: Lẩu ngon, nước dùng đậm đà" /></div>
                    <div><div class="write-label">Nhận xét của bạn</div><textarea id="rv-content" class="write-textarea" placeholder="Chia sẻ trải nghiệm của bạn về quán này…"></textarea></div>
                    <div>
                        <div class="write-label">Ảnh quán / món ăn <span style="font-size:11px;color:var(--ink4);">(tùy chọn, tối đa 6 ảnh, mỗi ảnh ≤ 5MB)</span></div>
                        <input type="file" id="rv-image-file" accept="image/*" multiple style="display:none;" onchange="addReviewImages(this)" />
                        <div onclick="document.getElementById('rv-image-file').click()"
                             style="border:2px dashed #d4b8a0;border-radius:12px;padding:24px;text-align:center;cursor:pointer;color:#a07850;font-size:13px;background:#fdf6f0;">
                            🏪 Nhấn để chọn một hoặc nhiều ảnh
                        </div>
                        <div id="rv-previews" class="rv-previews"></div>
                    </div>
                    <div id="rv-submit-status" style="display:none;padding:10px 14px;border-radius:10px;font-size:13px;"></div>
                    <div class="write-submit-row">
                        <button class="btn-cancel" onclick="showPage('home')">Huỷ</button>
                        <button class="btn-submit" id="rv-submit-btn" onclick="submitReview()">Đăng review ✓</button>
                    </div>
                </div>
            </div>
        </div><!-- đóng #page-write -->

        <!-- ===== RIGHT SIDEBAR ===== -->
        <aside class="right-sidebar">
            <div class="rs-section">
                <div class="search-box">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="7" r="5" /><path d="M11 11l3 3" /></svg>
                    <input id="sidebar-search-input" placeholder="Tìm món, quán, địa điểm…"
                           onkeydown="if(event.key==='Enter') doSearch(this.value)"
                           oninput="onSearchInput(this.value)" />
                </div>
                <div class="filter-pills">
                    <span class="pill active" onclick="showPage('map')">Gần tôi</span>
                    <span class="pill">Phở</span><span class="pill">Bún bò</span><span class="pill">Cơm tấm</span><span class="pill">Lẩu</span><span class="pill">Bánh mì</span>
                </div>
            </div>
            <div class="rs-section">
                <div class="rs-title">Bản đồ quán ăn</div>
                <div class="mini-map">
                    <svg style="position:absolute;top:0;left:0;width:100%;height:100%;opacity:.25" viewBox="0 0 260 150" preserveAspectRatio="none">
                        <line x1="0" y1="38" x2="260" y2="38" stroke="#0F6E56" stroke-width="0.7" />
                        <line x1="0" y1="75" x2="260" y2="75" stroke="#0F6E56" stroke-width="0.7" />
                        <line x1="0" y1="113" x2="260" y2="113" stroke="#0F6E56" stroke-width="0.7" />
                        <line x1="65" y1="0" x2="65" y2="150" stroke="#0F6E56" stroke-width="0.7" />
                        <line x1="130" y1="0" x2="130" y2="150" stroke="#0F6E56" stroke-width="0.7" />
                        <line x1="195" y1="0" x2="195" y2="150" stroke="#0F6E56" stroke-width="0.7" />
                    </svg>
                    <svg style="position:absolute;top:0;left:0;width:100%;height:100%" viewBox="0 0 260 150">
                        <circle cx="100" cy="70" r="13" fill="#C85A1E" opacity=".9" />
                        <text x="100" y="75" text-anchor="middle" font-size="11">🍜</text>
                        <circle cx="165" cy="48" r="13" fill="#2D6A4F" opacity=".9" />
                        <text x="165" y="53" text-anchor="middle" font-size="11">🥗</text>
                        <circle cx="65" cy="105" r="13" fill="#457B9D" opacity=".9" />
                        <text x="65" y="110" text-anchor="middle" font-size="11">☕</text>
                        <circle cx="200" cy="98" r="13" fill="#E76F51" opacity=".9" />
                        <text x="200" y="103" text-anchor="middle" font-size="11">🦐</text>
                        <circle cx="130" cy="78" r="9" fill="#4361EE" opacity=".95" />
                        <circle cx="130" cy="78" r="18" fill="#4361EE" opacity=".15" />
                    </svg>
                    <button class="map-expand-btn" onclick="showPage('map')">Mở bản đồ →</button>
                </div>
            </div>
            <div class="rs-section">
                <div class="rs-title">Quán nổi bật gần bạn</div>
                <div id="featured-restaurants-list">
                    <div style="padding:12px;color:var(--ink3);font-size:12px;">Đang tải nhà hàng…</div>
                </div>
            </div>
            <div class="rs-section">
                <div class="rs-title">Đang thịnh hành</div>
                <div class="tag-item"><span class="tag-hash">#</span><div><div class="tag-name">#bunboHue</div><div class="tag-count">4.2k bài đăng hôm nay</div></div></div>
                <div class="tag-item"><span class="tag-hash">#</span><div><div class="tag-name">#amthucDaNang</div><div class="tag-count">2.8k bài đăng hôm nay</div></div></div>
                <div class="tag-item"><span class="tag-hash">#</span><div><div class="tag-name">#congthucnhanh</div><div class="tag-count">1.5k bài đăng hôm nay</div></div></div>
                <div class="tag-item"><span class="tag-hash">#</span><div><div class="tag-name">#reviewSaiGon</div><div class="tag-count">980 bài đăng hôm nay</div></div></div>
                <div class="tag-item"><span class="tag-hash">#</span><div><div class="tag-name">#monanmienTrung</div><div class="tag-count">710 bài đăng hôm nay</div></div></div>
            </div>
        </aside>

    </div>

    <!-- ===== POST DETAIL MODAL ===== -->
    <div class="modal-overlay" id="modal" onclick="closeModal(event)">
        <div class="modal" onclick="e=>e.stopPropagation()">
            <div class="modal-close" onclick="closeModal()">✕</div>
            <div class="modal-content" id="modal-body">
            </div>
        </div>
    </div>


    <!-- ===== AUTH MODAL ===== -->
    <div id="auth-modal" onclick="handleModalBgClick(event)">
        <div class="auth-box" style="position:relative;">
            <button class="auth-close" onclick="closeAuthModal()">×</button>
            <div class="auth-logo-wrap">
                <span style="width:9px;height:9px;border-radius:50%;background:var(--orange);display:inline-block;"></span>
                foodie
            </div>
            <div class="auth-sub">Chia sẻ ẩm thực · Khám phá vị ngon</div>

            <div class="auth-tabs">
                <button class="auth-tab-btn active" id="atab-login"    onclick="switchAuthTab('login')">Đăng nhập</button>
                <button class="auth-tab-btn"         id="atab-register" onclick="switchAuthTab('register')">Đăng ký</button>
            </div>

            <!-- Đăng nhập -->
            <div class="auth-form-panel active" id="apanel-login">
                <div id="login-msg" class="auth-msg"></div>
                <div class="auth-field">
                    <label>Tên đăng nhập</label>
                    <input class="auth-input" id="li-username" type="text" placeholder="username" autocomplete="username" />
                </div>
                <div class="auth-field">
                    <label>Mật khẩu</label>
                    <input class="auth-input" id="li-password" type="password" placeholder="••••••" autocomplete="current-password" />
                </div>
                <button class="auth-submit" id="li-btn" onclick="doLogin()">Đăng nhập</button>
            </div>

            <!-- Đăng ký -->
            <div class="auth-form-panel" id="apanel-register">
                <div id="reg-msg" class="auth-msg"></div>
                <div class="auth-field">
                    <label>Họ và tên</label>
                    <input class="auth-input" id="re-fullname" type="text" placeholder="Nguyễn Văn A" />
                </div>
                <div class="auth-field">
                    <label>Tên đăng nhập</label>
                    <input class="auth-input" id="re-username" type="text" placeholder="minhtucooks" />
                </div>
                <div class="auth-field">
                    <label>Email</label>
                    <input class="auth-input" id="re-email" type="email" placeholder="email@example.com" />
                </div>
                <div class="auth-field">
                    <label>Mật khẩu (tối thiểu 6 ký tự)</label>
                    <input class="auth-input" id="re-password" type="password" placeholder="••••••" autocomplete="new-password" />
                </div>
                <div class="auth-field">
                    <label>Nhập lại mật khẩu</label>
                    <input class="auth-input" id="re-confirm" type="password" placeholder="••••••" autocomplete="new-password" />
                </div>
                <button class="auth-submit" id="re-btn" onclick="doRegister()">Tạo tài khoản</button>
            </div>
        </div>
    </div>

    <!-- ===== AUTH REQUIRED POPUP ===== -->
    <div id="auth-required-popup">
        <span class="popup-msg" id="popup-msg-text">Bạn cần đăng nhập để tiếp tục</span>
        <button class="popup-login" onclick="hideAuthPopup();openAuthModal('login')">Đăng nhập</button>
        <button class="popup-register" onclick="hideAuthPopup();openAuthModal('register')">Đăng ký</button>
    </div>

</body>
</html>