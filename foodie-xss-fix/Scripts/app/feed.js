// FoodThread – Scripts/app/feed.js
// Bảng tin: render thẻ bài, tải feed, tab feed, bộ lọc pill, tìm kiếm.
// Phụ thuộc: API_BASE, Auth, utils.js (timeAgo, renderAvatarHtml, badgeHtml...), openPostModal (post-modal.js).

        // Feed tab switching
        // ═══════════════════════════════════════════════════════════
        //  FEED ENGINE – kết nối API thực, xóa data giả
        // ═══════════════════════════════════════════════════════════

        let _currentFeedType = 'foryou';

        // Render 1 bài viết thành HTML card (trả về SafeHtml).
        // Mọi dữ liệu từ API đi qua html`...` (tự escape); id ép số bằng toId(); URL ảnh qua safeImageUrl();
        // hành động bấm dùng data-action (xem registerActions ở cuối file) thay cho onclick inline.
        function renderPostCard(post) {
            const author = post.author || {};
            const postId = toId(post.id);
            const isLiked = post.isLiked;
            const isSaved = post.isSaved;

            // --- Ảnh ---
            let imagesHtml = '';
            if (post.images && post.images.length > 0) {
                const cls = post.images.length === 1 ? 'single' : post.images.length === 2 ? 'double' : 'triple';
                const imgs = post.images.map(img => {
                    const src = safeImageUrl(img && img.url);
                    return src
                        ? html`<div class="post-img" style="background:#1a1a1a;"><img src="${src}" style="width:100%;max-height:500px;object-fit:contain;display:block;" /></div>`
                        : html`<div class="post-img img-warm" style="font-size:56px;">🍽️</div>`;
                });
                imagesHtml = html`<div class="post-images ${cls}">${imgs}</div>`;
            }

            // --- Recipe steps ---
            let recipeHtml = '';
            if (post.type === 'recipe' && post.recipe && post.recipe.steps && post.recipe.steps.length > 0) {
                const steps = post.recipe.steps.slice(0, 3).map((s, i) =>
                    html`<div class="step"><div class="step-n">${i + 1}</div><div class="step-t">${s}</div></div>`);
                recipeHtml = html`<div class="recipe-steps"><div class="recipe-steps-title">Các bước nấu</div>${steps}</div>`;
            }

            // --- Location pill ---
            let locationHtml = '';
            if (post.location && post.location.name) {
                const mapsUrl = `https://maps.google.com/?q=${encodeURIComponent(post.location.name + ' ' + (post.location.address || ''))}`;
                locationHtml = html`
            <a class="location-pill" href="${mapsUrl}" target="_blank" rel="noopener noreferrer" data-action="stop">
                <div class="location-icon"><svg viewBox="0 0 16 16" fill="#C85A1E"><path d="M8 1a5.5 5.5 0 00-5.5 5.5c0 4 5.5 8.5 5.5 8.5S13.5 10.5 13.5 6.5A5.5 5.5 0 008 1zm0 7.5a2 2 0 110-4 2 2 0 010 4z"/></svg></div>
                <div><div class="location-name">${post.location.name}</div><div class="location-addr">${post.location.address || ''}</div></div>
                <span class="location-map-badge">Chỉ đường ↗</span>
            </a>`;
            }

            const likedFill = isLiked ? 'currentColor' : 'none';
            const savedFill = isSaved ? 'currentColor' : 'none';
            const currentUser = Auth.getUser();
            const currentUserId = currentUser && (currentUser.userId || currentUser.UserId || 0);
            const isOwn = currentUserId > 0 && currentUserId === author.userId;

            return html`
    <article class="post" data-action="open-post" data-id="${postId}">
        <div class="post-header">
            ${renderAvatarHtml(author)}
            <div class="post-meta">
                <div class="post-top">
                    <span class="post-name">${author.name || 'Người dùng'}</span>
                    <span class="post-handle">@${author.username || ''}</span>
                    <span class="post-time">· ${timeAgo(post.createdAt)}</span>
                    ${badgeHtml(post.type)}
                    ${!isOwn
                    ? html`<button class="follow-btn ${post._isFollowing ? 'following' : ''}" data-uid="${toId(author.userId)}" data-action="follow">${post._isFollowing ? '✓ Đang theo dõi' : '+ Theo dõi'}</button>`
                    : html`<button class="post-menu-btn" data-action="post-menu" data-id="${postId}" title="Tuỳ chọn">⋯</button>`
                    }
                </div>
            </div>
        </div>
        ${post.title ? html`<p class="post-text"><strong>${post.title}</strong>${post.content ? ' — ' + post.content : ''}</p>` : html`<p class="post-text">${post.content || ''}</p>`}
        ${imagesHtml}
        ${recipeHtml}
        ${locationHtml}
        <div class="post-actions">
            <button class="action ${isLiked ? 'liked' : ''}" data-pid="${postId}" data-count="${toInt(post.likesCount)}" data-action="like">
                <svg viewBox="0 0 20 20" fill="${likedFill}" stroke="currentColor" stroke-width="1.5"><path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z"/></svg>
               <span class="like-count">${fmtNum(post.likesCount)}</span>
            </button>
            <button class="action" data-action="open-post" data-id="${postId}">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z"/></svg>
                ${fmtNum(post.commentsCount)}
            </button>
            <button class="action ${post.isReposted ? 'reposted' : ''}" 
                    data-pid="${postId}" data-action="repost"
                    title="${post.isReposted ? 'Bỏ đăng lại' : 'Đăng lại bài này'}">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M4 4l4-4 4 4M8 0v13M16 16l-4 4-4-4M12 20V7"/>
                </svg>
                ${post.isReposted ? 'Đã đăng lại' : 'Đăng lại'}
            </button>
            <div class="action-spacer"></div>
            <button class="action ${isSaved ? 'saved' : ''}" data-pid="${postId}" data-action="save">
                <svg viewBox="0 0 20 20" fill="${savedFill}" stroke="${isSaved ? 'none' : 'currentColor'}" stroke-width="1.5"><path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-3-5 3V4z"/></svg>
                Lưu
            </button>
        </div>
    </article>`;
        }

        // Load feed từ API
        async function loadFeed(type = 'foryou') {
            _currentFeedType = type;
            const container = document.getElementById('feed-container');
            container.innerHTML = `<div id="feed-loading" style="padding:40px;text-align:center;color:var(--ink3);font-size:14px;">Đang tải bài viết…</div>`;

            // Tab "Đang theo dõi" yêu cầu đăng nhập
            if (type === 'following' && !Auth.isLoggedIn()) {
                container.innerHTML = `
            <div style="padding:60px 26px;text-align:center;">
                <div style="font-size:40px;margin-bottom:12px;">🔒</div>
                <div style="font-size:16px;font-weight:500;color:var(--ink);margin-bottom:6px;">Đăng nhập để xem bài từ người theo dõi</div>
                <button data-action="auth-login" style="margin-top:14px;padding:10px 24px;background:var(--orange);color:white;border:none;border-radius:20px;font-family:var(--sans);font-size:14px;cursor:pointer;">Đăng nhập</button>
            </div>`;
                return;
            }

            try {
                const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
                const res = await fetch(`${API_BASE}/api/posts/feed?type=${type}&limit=20`, { headers });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const json = await res.json();
                const posts = json.data || [];

                if (posts.length === 0) {
                    container.innerHTML = `
                <div style="padding:80px 26px;text-align:center;">
                    <div style="font-size:48px;margin-bottom:14px;">🍽️</div>
                    <div style="font-family:var(--serif);font-size:20px;color:var(--ink);margin-bottom:8px;">Chưa có bài viết nào</div>
                    <div style="font-size:14px;color:var(--ink3);margin-bottom:20px;">Hãy là người đầu tiên chia sẻ!</div>
                    <button data-action="require-write" style="padding:10px 24px;background:var(--orange);color:white;border:none;border-radius:20px;font-family:var(--sans);font-size:14px;cursor:pointer;">✏️ Đăng bài đầu tiên</button>
                </div>`;
                    return;
                }

                setHtml(container, html`${posts.map(renderPostCard)}`);

            } catch (err) {
                console.error('Feed error:', err);
                setHtml(container, html`
            <div style="padding:60px 26px;text-align:center;">
                <div style="font-size:36px;margin-bottom:12px;">⚠️</div>
                <div style="font-size:14px;color:var(--ink3);">Không thể tải bài viết. Kiểm tra kết nối API.<br><small style="opacity:.7;">${err.message}</small></div>
                <button data-action="reload-feed" data-type="${type}" style="margin-top:14px;padding:8px 20px;background:var(--orange);color:white;border:none;border-radius:20px;font-family:var(--sans);font-size:13px;cursor:pointer;">Thử lại</button>
            </div>`);
            }
        }

        // Feed tabs click
        document.querySelectorAll('.feed-tab').forEach(tab => {
            tab.addEventListener('click', function () {
                document.querySelectorAll('.feed-tab').forEach(t => t.classList.remove('active'));
                this.classList.add('active');
                loadFeed(this.dataset.type || 'foryou');
            });
        });

        // Filter pills
        document.querySelectorAll('.filter-pills .pill, .recipe-filters .pill, .review-filters-bar .pill, .saved-tabs .saved-tab, .profile-tabs .profile-tab').forEach(pill => {
            pill.addEventListener('click', function () {
                const parent = this.closest('.filter-pills, .recipe-filters, .review-filters-bar, .saved-tabs, .profile-tabs');
                parent.querySelectorAll('.pill, .saved-tab, .profile-tab').forEach(p => p.classList.remove('active'));
                this.classList.add('active');
            });
        });
        // ═══════════════════════════════════════════════════════════
        //  TÌM KIẾM
        // ═══════════════════════════════════════════════════════════
        let _searchTimer = null;

        function onSearchInput(val) {
            // Đồng bộ 2 ô search
            const s1 = document.getElementById('sidebar-search-input');
            const s2 = document.getElementById('explore-search-input');
            if (s1 && s1 !== document.activeElement) s1.value = val;
            if (s2 && s2 !== document.activeElement) s2.value = val;

            clearTimeout(_searchTimer);
            if (!val.trim()) {
                hideSearchResults(); return;
            }
            // Debounce 400ms
            _searchTimer = setTimeout(() => doSearch(val), 400);
        }

        async function doSearch(q) {
            q = (q || '').trim();
            if (!q) { hideSearchResults(); return; }

            // Chuyển sang trang Khám phá nếu chưa ở đó
            if (!document.getElementById('page-explore').classList.contains('active')) {
                showPage('explore');
            }

            // Đồng bộ input
            const s1 = document.getElementById('sidebar-search-input');
            const s2 = document.getElementById('explore-search-input');
            if (s1) s1.value = q;
            if (s2) s2.value = q;

            const container = document.getElementById('search-results-container');
            if (!container) return;
            container.style.display = 'block';
            container.innerHTML = '<div style="padding:24px;text-align:center;color:var(--ink3);">Đang tìm kiếm…</div>';

            // Ẩn các section mặc định khi đang search
            const defaultSections = document.querySelector('.category-grid')?.parentElement;

            try {
                const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
                const res = await fetch(API_BASE + '/api/posts/search?q=' + encodeURIComponent(q) + '&limit=30', { headers });
                const json = await res.json();
                const posts = json.data || [];

                if (posts.length === 0) {
                    container.innerHTML = '<div style="padding:60px 24px;text-align:center;">' +
                        '<div style="font-size:40px;margin-bottom:12px;">🔍</div>' +
                        '<div style="font-family:var(--serif);font-size:18px;color:var(--ink);margin-bottom:6px;">Không tìm thấy kết quả</div>' +
                        '<div style="font-size:13px;color:var(--ink3);">Thử tìm với từ khóa khác.</div>' +
                        '</div>';
                    return;
                }

                setHtml(container, html`<div style="padding:16px 24px 10px;font-family:var(--serif);font-size:16px;font-weight:500;color:var(--ink);">🔍 ${posts.length} kết quả cho "${q}"</div>${posts.map(function (p) { return renderPostCard(p); })}`);

            } catch (err) {
                setHtml(container, html`<div style="padding:24px;text-align:center;color:var(--ink3);">Lỗi tìm kiếm: ${err.message}</div>`);
            }
        }

        function hideSearchResults() {
            const container = document.getElementById('search-results-container');
            if (container) container.style.display = 'none';
            const s1 = document.getElementById('sidebar-search-input');
            const s2 = document.getElementById('explore-search-input');
            if (s1) s1.value = '';
            if (s2) s2.value = '';
        }

        // Các pill filter trong sidebar gọi search
        document.querySelectorAll('.filter-pills .pill:not(.active)').forEach(function (pill) {
            pill.addEventListener('click', function () {
                doSearch(this.textContent.trim());
            });
        });


        // ═══════════════════════════════════════════════════════════
        //  ACTIONS (event delegation cho HTML sinh ra bởi renderPostCard / loadFeed)
        //  Id đọc từ data-* luôn qua toId() trước khi dùng.
        // ═══════════════════════════════════════════════════════════
        const _FEED_TYPES = ['foryou', 'following', 'recipe', 'review'];
        registerActions({
            'open-post': el => { const id = toId(el.dataset.id); if (id) openPostModal(id); },
            'follow': (el, e) => followAction(el, e),
            'like': (el, e) => likeAction(el, e),
            'save': (el, e) => saveAction(el, e),
            'repost': (el, e) => repostAction(el, e),
            'post-menu': (el, e) => togglePostMenu(el, e, toId(el.dataset.id)),
            'stop': () => { /* chặn article phía trên mở modal; liên kết vẫn mở bình thường */ },
            'auth-login': () => openAuthModal('login'),
            'require-write': () => requireLogin('write'),
            'reload-feed': el => loadFeed(_FEED_TYPES.includes(el.dataset.type) ? el.dataset.type : 'foryou')
        });
