// FoodThread – Scripts/app/feed.js
// Bảng tin: render thẻ bài, tải feed, tab feed, bộ lọc pill, tìm kiếm.
// Phụ thuộc: API_BASE, Auth, utils.js (timeAgo, renderAvatarHtml, badgeHtml...), openPostModal (post-modal.js).

        // Feed tab switching
        // ═══════════════════════════════════════════════════════════
        //  FEED ENGINE – kết nối API thực, xóa data giả
        // ═══════════════════════════════════════════════════════════

        let _currentFeedType = 'foryou';

        // Render 1 bài viết thành HTML card
        function renderPostCard(post) {
            const author = post.author || {};
            const isLiked = post.isLiked;
            const isSaved = post.isSaved;

            // --- Ảnh ---
            // Lưới ảnh có khung cố định (tối đa 4 ô, ô cuối hiện "+N") nên kích thước/tỉ lệ
            // của ảnh gốc không còn làm vỡ layout dù đăng 1 hay nhiều ảnh.
            let imagesHtml = '';
            if (post.images && post.images.length > 0) {
                const total = post.images.length;
                const shown = post.images.slice(0, 4);
                const extra = total - shown.length;
                const tiles = shown.map((img, idx) => {
                    const url = img && typeof safeImageUrl === 'function' ? safeImageUrl(img.url) : (img && img.url) || '';
                    const more = idx === shown.length - 1 && extra > 0 ? `<span class="pimg-more">+${extra}</span>` : '';
                    return url
                        ? `<div class="pimg">` +
                          `<img src="${escapeHtml(url)}" alt="" loading="lazy" onerror="this.style.display='none';" />${more}</div>`
                        : `<div class="pimg pimg-empty img-warm">🍽️${more}</div>`;
                }).join('');
                imagesHtml = `<div class="pimg-grid n${shown.length}">${tiles}</div>`;
            }

            // --- Recipe steps ---
            let recipeHtml = '';
            if (post.type === 'recipe' && post.recipe && post.recipe.steps && post.recipe.steps.length > 0) {
                const steps = post.recipe.steps.slice(0, 3).map((s, i) =>
                    `<div class="step"><div class="step-n">${i + 1}</div><div class="step-t">${escapeHtml(s)}</div></div>`
                ).join('');
                recipeHtml = `<div class="recipe-steps"><div class="recipe-steps-title">Các bước nấu</div>${steps}</div>`;
            }

            // --- Location pill ---
            let locationHtml = '';
            if (post.location && post.location.name) {
                const mapsUrl = `https://maps.google.com/?q=${encodeURIComponent(post.location.name + ' ' + (post.location.address || ''))}`;
                locationHtml = `
            <a class="location-pill" href="${mapsUrl}" target="_blank" onclick="event.stopPropagation()">
                <div class="location-icon"><svg viewBox="0 0 16 16" fill="#C85A1E"><path d="M8 1a5.5 5.5 0 00-5.5 5.5c0 4 5.5 8.5 5.5 8.5S13.5 10.5 13.5 6.5A5.5 5.5 0 008 1zm0 7.5a2 2 0 110-4 2 2 0 010 4z"/></svg></div>
                <div><div class="location-name">${escapeHtml(post.location.name)}</div><div class="location-addr">${escapeHtml(post.location.address || '')}</div></div>
                <span class="location-map-badge">Chỉ đường ↗</span>
            </a>`;
            }

            const likedFill = isLiked ? 'currentColor' : 'none';
            const savedFill = isSaved ? 'currentColor' : 'none';
            const currentUser = Auth.getUser();
            const currentUserId = currentUser ? (currentUser.userId || 0) : 0;
            const isOwn = currentUserId > 0 && currentUserId === author.userId;

            return `
    <article class="post" onclick="openPostModal(${post.id})">
        <div class="post-header">
            <span class="profile-link" ${author.userId > 0 ? `onclick="event.stopPropagation();showProfile(${Number(author.userId)})"` : ''}>${renderAvatarHtml(author)}</span>
            <div class="post-meta">
                <div class="post-top">
                    <span class="post-name profile-link" ${author.userId > 0 ? `onclick="event.stopPropagation();showProfile(${Number(author.userId)})"` : ''}>${escapeHtml(author.name || 'Người dùng')}</span>
                    <span class="post-handle">@${escapeHtml(author.username || '')}</span>
                    <span class="post-time">· ${timeAgo(post.createdAt)}</span>
                    ${badgeHtml(post.type)}
                    ${!isOwn
                    ? `<button class="follow-btn ${post._isFollowing ? 'following' : ''}" data-uid="${author.userId}" onclick="followAction(this,event)">${post._isFollowing ? '✓ Đang theo dõi' : '+ Theo dõi'}</button>`
                    : `<button class="post-menu-btn" onclick="togglePostMenu(event,'${post.id}','${(post.type || '').replace(/'/g, '')}')" title="Tuỳ chọn">⋯</button>`
                    }
                </div>
            </div>
        </div>
        ${post.title ? `<p class="post-text"><strong>${escapeHtml(post.title)}</strong>${post.content ? ' — ' + escapeHtml(post.content) : ''}</p>` : `<p class="post-text">${escapeHtml(post.content || '')}</p>`}
        ${imagesHtml}
        ${recipeHtml}
        ${locationHtml}
        <div class="post-actions">
            <button class="action ${isLiked ? 'liked' : ''}" data-pid="${post.id}" data-count="${post.likesCount || 0}" onclick="likeAction(this,event)">
                <svg viewBox="0 0 20 20" fill="${likedFill}" stroke="currentColor" stroke-width="1.5"><path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z"/></svg>
               <span class="like-count">${fmtNum(post.likesCount)}</span>
            </button>
            <button class="action" data-comment-count-post-id="${Number(post.id) || 0}" data-count="${Number(post.commentsCount) || 0}" onclick="event.stopPropagation();openPostModal(${Number(post.id) || 0})">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z"/></svg>
                <span class="comment-count-value">${fmtNum(post.commentsCount)}</span>
            </button>
            <button class="action ${post.isReposted ? 'reposted' : ''}" 
                    data-pid="${post.id}" onclick="repostAction(this,event)"
                    title="${post.isReposted ? 'Bỏ đăng lại' : 'Đăng lại bài này'}">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M4 4l4-4 4 4M8 0v13M16 16l-4 4-4-4M12 20V7"/>
                </svg>
                ${post.isReposted ? 'Đã đăng lại' : 'Đăng lại'}
            </button>
            <div class="action-spacer"></div>
            <button class="action ${isSaved ? 'saved' : ''}" data-pid="${post.id}" onclick="saveAction(this,event)">
                <svg viewBox="0 0 20 20" fill="${savedFill}" stroke="${isSaved ? 'none' : 'currentColor'}" stroke-width="1.5"><path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-3-5 3V4z"/></svg>
                Lưu
            </button>
        </div>
    </article>`;
        }

        // ── Phân trang feed bằng cursor ───────────────────────────
        // requestId: bỏ qua phản hồi cũ khi người dùng đổi tab / tải lại nhanh.
        // ids: các id bài đã hiển thị, để không bao giờ chèn trùng khi "Tải thêm".
        const _feedState = { cursor: null, hasMore: false, loading: false, requestId: 0, ids: new Set() };
        let _loadMoreObserver = null;

        // Tự động bấm "Tải thêm" khi nút cuộn tới gần màn hình (nút vẫn dùng được bằng tay).
        function watchLoadMore(el, loader) {
            if (_loadMoreObserver) { _loadMoreObserver.disconnect(); _loadMoreObserver = null; }
            if (!el || typeof window.IntersectionObserver !== 'function') return;
            _loadMoreObserver = new IntersectionObserver(entries => {
                if (entries.some(e => e.isIntersecting)) loader();
            }, { rootMargin: '300px 0px' });
            _loadMoreObserver.observe(el);
        }

        const _moreBtnStyle = 'padding:9px 26px;background:white;color:var(--orange);border:1px solid var(--orange);border-radius:20px;font-family:var(--sans);font-size:13px;cursor:pointer;';

        // Vẽ vùng "Tải thêm" cho feed hoặc kết quả tìm kiếm.
        // mode: idle | loading | end | error
        function renderMoreControl(wrapId, btnId, mode, onClickName, message) {
            const wrap = document.getElementById(wrapId);
            if (!wrap) return;
            if (mode === 'loading') {
                wrap.innerHTML = `<div style="padding:18px;text-align:center;color:var(--ink3);font-size:13px;">Đang tải thêm…</div>`;
            } else if (mode === 'end') {
                wrap.innerHTML = `<div style="padding:22px;text-align:center;color:var(--ink4);font-size:13px;">Bạn đã xem hết bài viết</div>`;
            } else if (mode === 'error') {
                wrap.innerHTML = `<div style="padding:18px;text-align:center;color:var(--ink3);font-size:13px;">Không thể tải thêm bài viết.<br><small style="opacity:.7;">${escapeHtml(message || '')}</small><br>` +
                    `<button type="button" onclick="${onClickName}()" style="margin-top:10px;${_moreBtnStyle}">Thử lại</button></div>`;
            } else {
                wrap.innerHTML = `<div style="padding:18px;text-align:center;"><button type="button" id="${btnId}" onclick="${onClickName}()" style="${_moreBtnStyle}">Tải thêm</button></div>`;
            }
        }

        async function fetchFeedPage(type, cursor) {
            const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
            let url = `${API_BASE}/api/posts/feed?type=${encodeURIComponent(type)}&limit=20`;
            if (cursor) url += '&cursor=' + encodeURIComponent(cursor);
            const res = await fetch(url, { headers });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const json = await res.json();
            const nextCursor = json.nextCursor || null;
            return { posts: json.data || [], nextCursor: nextCursor, hasMore: json.hasMore === true && !!nextCursor };
        }

        function updateFeedMore() {
            const st = _feedState;
            if (st.hasMore) {
                renderMoreControl('feed-more', 'feed-more-btn', 'idle', 'loadMoreFeed');
                watchLoadMore(document.getElementById('feed-more-btn'), loadMoreFeed);
            } else {
                if (_loadMoreObserver) { _loadMoreObserver.disconnect(); _loadMoreObserver = null; }
                renderMoreControl('feed-more', 'feed-more-btn', 'end', 'loadMoreFeed');
            }
        }

        // Load feed từ API (trang đầu)
        async function loadFeed(type = 'foryou') {
            _currentFeedType = type;
            const st = _feedState;
            const requestId = ++st.requestId;
            st.cursor = null; st.hasMore = false; st.loading = false; st.ids = new Set();
            if (_loadMoreObserver) { _loadMoreObserver.disconnect(); _loadMoreObserver = null; }

            const container = document.getElementById('feed-container');
            container.innerHTML = `<div id="feed-loading" style="padding:40px;text-align:center;color:var(--ink3);font-size:14px;">Đang tải bài viết…</div>`;

            // Tab "Đang theo dõi" yêu cầu đăng nhập
            if (type === 'following' && !Auth.isLoggedIn()) {
                container.innerHTML = `
            <div style="padding:60px 26px;text-align:center;">
                <div style="font-size:40px;margin-bottom:12px;">🔒</div>
                <div style="font-size:16px;font-weight:500;color:var(--ink);margin-bottom:6px;">Đăng nhập để xem bài từ người theo dõi</div>
                <button onclick="openAuthModal('login')" style="margin-top:14px;padding:10px 24px;background:var(--orange);color:white;border:none;border-radius:20px;font-family:var(--sans);font-size:14px;cursor:pointer;">Đăng nhập</button>
            </div>`;
                return;
            }

            try {
                const page = await fetchFeedPage(type, null);
                if (requestId !== st.requestId) return; // đã đổi tab / tải lại
                const posts = page.posts;

                if (posts.length === 0) {
                    container.innerHTML = `
                <div style="padding:80px 26px;text-align:center;">
                    <div style="font-size:48px;margin-bottom:14px;">🍽️</div>
                    <div style="font-family:var(--serif);font-size:20px;color:var(--ink);margin-bottom:8px;">Chưa có bài viết nào</div>
                    <div style="font-size:14px;color:var(--ink3);margin-bottom:20px;">Hãy là người đầu tiên chia sẻ!</div>
                    <button onclick="requireLogin('write')" style="padding:10px 24px;background:var(--orange);color:white;border:none;border-radius:20px;font-family:var(--sans);font-size:14px;cursor:pointer;">✏️ Đăng bài đầu tiên</button>
                </div>`;
                    return;
                }

                posts.forEach(p => st.ids.add(String(p.id)));
                st.cursor = page.nextCursor;
                st.hasMore = page.hasMore;
                container.innerHTML = posts.map(renderPostCard).join('') + `<div id="feed-more"></div>`;
                updateFeedMore();

            } catch (err) {
                if (requestId !== st.requestId) return;
                console.error('Feed error:', err);
                container.innerHTML = `
            <div style="padding:60px 26px;text-align:center;">
                <div style="font-size:36px;margin-bottom:12px;">⚠️</div>
                <div style="font-size:14px;color:var(--ink3);">Không thể tải bài viết. Kiểm tra kết nối API.<br><small style="opacity:.7;">${escapeHtml(err.message)}</small></div>
                <button onclick="loadFeed('${escapeHtml(type)}')" style="margin-top:14px;padding:8px 20px;background:var(--orange);color:white;border:none;border-radius:20px;font-family:var(--sans);font-size:13px;cursor:pointer;">Thử lại</button>
            </div>`;
            }
        }

        // Tải thêm bài (trang kế tiếp) bằng cursor
        async function loadMoreFeed() {
            const st = _feedState;
            if (st.loading || !st.hasMore || !st.cursor) return;
            st.loading = true;
            const requestId = st.requestId;
            if (_loadMoreObserver) { _loadMoreObserver.disconnect(); _loadMoreObserver = null; }
            renderMoreControl('feed-more', 'feed-more-btn', 'loading', 'loadMoreFeed');
            try {
                const page = await fetchFeedPage(_currentFeedType, st.cursor);
                if (requestId !== st.requestId) return; // feed đã bị thay (đổi tab) trong lúc chờ
                const fresh = page.posts.filter(p => !st.ids.has(String(p.id)));
                fresh.forEach(p => st.ids.add(String(p.id)));
                const more = document.getElementById('feed-more');
                if (more && fresh.length) more.insertAdjacentHTML('beforebegin', fresh.map(renderPostCard).join(''));
                st.cursor = page.nextCursor;
                st.hasMore = page.hasMore;
                st.loading = false;
                updateFeedMore();
            } catch (err) {
                if (requestId !== st.requestId) return;
                st.loading = false;
                renderMoreControl('feed-more', 'feed-more-btn', 'error', 'loadMoreFeed', err.message);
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

        // Trạng thái phân trang của kết quả tìm kiếm (cùng cơ chế cursor như feed)
        const _searchState = { q: '', cursor: null, hasMore: false, loading: false, requestId: 0, ids: new Set() };

        async function fetchSearchPage(q, cursor) {
            const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
            let url = API_BASE + '/api/posts/search?q=' + encodeURIComponent(q) + '&limit=30';
            if (cursor) url += '&cursor=' + encodeURIComponent(cursor);
            const res = await fetch(url, { headers });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const json = await res.json();
            const nextCursor = json.nextCursor || null;
            return { posts: json.data || [], nextCursor: nextCursor, hasMore: json.hasMore === true && !!nextCursor };
        }

        function updateSearchCount() {
            const st = _searchState;
            const countEl = document.getElementById('search-count');
            const plusEl = document.getElementById('search-plus');
            if (countEl) countEl.textContent = st.ids.size;
            if (plusEl) plusEl.textContent = st.hasMore ? '+' : '';
        }

        function updateSearchMore() {
            const st = _searchState;
            updateSearchCount();
            if (st.hasMore) {
                renderMoreControl('search-more', 'search-more-btn', 'idle', 'loadMoreSearch');
                watchLoadMore(document.getElementById('search-more-btn'), loadMoreSearch);
            } else {
                if (_loadMoreObserver) { _loadMoreObserver.disconnect(); _loadMoreObserver = null; }
                renderMoreControl('search-more', 'search-more-btn', 'end', 'loadMoreSearch');
            }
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

            const st = _searchState;
            const requestId = ++st.requestId;
            st.q = q; st.cursor = null; st.hasMore = false; st.loading = false; st.ids = new Set();
            if (_loadMoreObserver) { _loadMoreObserver.disconnect(); _loadMoreObserver = null; }

            container.style.display = 'block';
            if (typeof setExploreBrowseVisible === 'function') setExploreBrowseVisible(false);
            container.innerHTML = '<div style="padding:24px;text-align:center;color:var(--ink3);">Đang tìm kiếm…</div>';

            try {
                const page = await fetchSearchPage(q, null);
                if (requestId !== st.requestId) return; // đã có lần tìm khác / đã đóng kết quả
                const posts = page.posts;

                if (posts.length === 0) {
                    container.innerHTML = '<div style="padding:60px 24px;text-align:center;">' +
                        '<div style="font-size:40px;margin-bottom:12px;">🔍</div>' +
                        '<div style="font-family:var(--serif);font-size:18px;color:var(--ink);margin-bottom:6px;">Không tìm thấy kết quả</div>' +
                        '<div style="font-size:13px;color:var(--ink3);">Thử tìm với từ khóa khác.</div>' +
                        '</div>';
                    return;
                }

                posts.forEach(function (p) { st.ids.add(String(p.id)); });
                st.cursor = page.nextCursor;
                st.hasMore = page.hasMore;

                container.innerHTML =
                    '<div style="padding:16px 24px 10px;font-family:var(--serif);font-size:16px;font-weight:500;color:var(--ink);">' +
                    '🔍 <span id="search-count">' + st.ids.size + '</span><span id="search-plus"></span> kết quả cho "' + escapeHtml(q) + '"</div>' +
                    posts.map(function (p) { return renderPostCard(p); }).join('') +
                    '<div id="search-more"></div>';
                updateSearchMore();

            } catch (err) {
                if (requestId !== st.requestId) return;
                container.innerHTML = '<div style="padding:24px;text-align:center;color:var(--ink3);">Lỗi tìm kiếm: ' + escapeHtml(err.message) +
                    '<br><button type="button" onclick="doSearch(_searchState.q)" style="margin-top:10px;padding:8px 20px;background:var(--orange);color:white;border:none;border-radius:20px;font-family:var(--sans);font-size:13px;cursor:pointer;">Thử lại</button></div>';
            }
        }

        async function loadMoreSearch() {
            const st = _searchState;
            if (st.loading || !st.hasMore || !st.cursor) return;
            st.loading = true;
            const requestId = st.requestId;
            if (_loadMoreObserver) { _loadMoreObserver.disconnect(); _loadMoreObserver = null; }
            renderMoreControl('search-more', 'search-more-btn', 'loading', 'loadMoreSearch');
            try {
                const page = await fetchSearchPage(st.q, st.cursor);
                if (requestId !== st.requestId) return;
                const fresh = page.posts.filter(function (p) { return !st.ids.has(String(p.id)); });
                fresh.forEach(function (p) { st.ids.add(String(p.id)); });
                const more = document.getElementById('search-more');
                if (more && fresh.length) more.insertAdjacentHTML('beforebegin', fresh.map(function (p) { return renderPostCard(p); }).join(''));
                st.cursor = page.nextCursor;
                st.hasMore = page.hasMore;
                st.loading = false;
                updateSearchMore();
            } catch (err) {
                if (requestId !== st.requestId) return;
                st.loading = false;
                renderMoreControl('search-more', 'search-more-btn', 'error', 'loadMoreSearch', err.message);
            }
        }

        function hideSearchResults() {
            // Hủy yêu cầu đang chờ để kết quả cũ không hiện lại sau khi đã đóng
            _searchState.requestId++;
            _searchState.loading = false;
            if (_loadMoreObserver) { _loadMoreObserver.disconnect(); _loadMoreObserver = null; }
            const container = document.getElementById('search-results-container');
            if (container) container.style.display = 'none';
            if (typeof setExploreBrowseVisible === 'function') setExploreBrowseVisible(true);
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
