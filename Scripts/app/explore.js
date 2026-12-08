// Foodie – Scripts/app/explore.js
// Trang Khám phá (#page-explore) và Công thức (#page-recipes) chạy bằng dữ liệu thật:
//   GET /api/explore/categories            -> danh mục + số công thức thật
//   GET /api/posts/trending?range=&limit=  -> "Đang thịnh hành"
//   GET /api/posts/feed?type=recipe&category=&sort=&cursor=  -> danh sách công thức (Tải thêm bằng cursor)
//   POST /api/posts/{id}/like | /save      -> thích / lưu (cần đăng nhập)
// Phụ thuộc lúc gọi: API_BASE, Auth, escapeHtml/safeImageUrl/renderAvatarHtml/fmtNum (utils.js),
//                    openPostModal (post-modal.js), showAuthPopup (auth.js), showPage (utils.js), requireLogin (auth.js).
// Quy tắc an toàn: mọi chuỗi từ API đi qua escapeHtml(); URL ảnh qua safeImageUrl(); id ép số bằng toId();
// hành động bấm dùng data-action + event delegation (không nhúng dữ liệu vào onclick).

(function () {
    'use strict';

    // ── Tiện ích ────────────────────────────────────────────────
    const TONES = ['img-warm', 'img-green', 'img-blue', 'img-red', 'img-purple', 'img-yellow'];
    const TYPE_EMOJI = { recipe: '🍳', review: '⭐', video: '🎥', location: '📍', photo: '📸' };

    function toId(v) { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : 0; }
    function el(id) { return document.getElementById(id); }
    function fmtExact(n) { return (Number(n) || 0).toLocaleString('vi-VN'); }   // số đếm khớp DB, không rút gọn "2.4k"
    function snippet(s, max) {
        const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
        return t.length > max ? t.slice(0, max - 1) + '…' : t;
    }
    function firstImageUrl(post) {
        const imgs = post && Array.isArray(post.images) ? post.images : [];
        for (let i = 0; i < imgs.length; i++) {
            const u = safeImageUrl(imgs[i] && imgs[i].url);
            if (u) return u;
        }
        return '';
    }

    async function getJson(path) {
        let res;
        try {
            res = await fetch(API_BASE + path, {
                headers: Auth.isLoggedIn() ? Auth.authHeaders() : {},
                cache: 'no-store'
            });
        } catch (e) {
            throw new Error('Không kết nối được máy chủ. Kiểm tra mạng hoặc API.');
        }
        let body = null;
        try { body = await res.json(); } catch (e) { body = null; }
        if (!res.ok) {
            const msg = body && (body.message || body.error || body.Message);
            throw new Error(typeof msg === 'string' && msg ? msg : 'Lỗi máy chủ (HTTP ' + res.status + ').');
        }
        if (!body || typeof body !== 'object') throw new Error('Dữ liệu trả về không hợp lệ.');
        return body;
    }

    // Khối trạng thái dùng chung (đang tải / trống / lỗi). actions: [{label, action, slug?, primary?}]
    function stateHtml(icon, title, text, actions) {
        const btns = (actions || []).map(a =>
            '<button type="button" class="explore-state-btn' + (a.primary === false ? ' ghost' : '') + '" data-action="' + escapeHtml(a.action) + '"' +
            (a.slug != null ? ' data-slug="' + escapeHtml(a.slug) + '"' : '') + '>' + escapeHtml(a.label) + '</button>').join('');
        return '<div class="explore-state" role="status">' +
            '<div class="explore-state-icon">' + escapeHtml(icon) + '</div>' +
            '<div class="explore-state-title">' + escapeHtml(title) + '</div>' +
            (text ? '<div class="explore-state-text">' + escapeHtml(text) + '</div>' : '') +
            (btns ? '<div class="explore-state-actions">' + btns + '</div>' : '') + '</div>';
    }

    function loadingHtml(text) {
        return '<div class="explore-state" role="status"><div class="explore-spinner" aria-hidden="true"></div>' +
            '<div class="explore-state-text">' + escapeHtml(text) + '</div></div>';
    }

    let _toastTimer = null;
    function toast(msg) {
        let t = el('ft-toast');
        if (!t) {
            t = document.createElement('div');
            t.id = 'ft-toast';
            t.className = 'ft-toast';
            t.setAttribute('role', 'status');
            document.body.appendChild(t);
        }
        t.textContent = msg;               // textContent: không bao giờ diễn giải HTML
        t.classList.add('show');
        clearTimeout(_toastTimer);
        _toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
    }

    // Ảnh lỗi (404, bị chặn...) -> thay bằng emoji dự phòng. 'error' không nổi bọt nên bắt ở pha capture.
    function installImageFallback(container) {
        if (!container) return;
        container.addEventListener('error', function (e) {
            const img = e.target;
            if (!img || img.tagName !== 'IMG' || !img.hasAttribute('data-fallback')) return;
            const span = document.createElement('span');
            span.className = 'explore-emoji';
            span.textContent = img.getAttribute('data-fallback') || '🍽️';
            img.replaceWith(span);
        }, true);
    }

    // ── Danh mục (dùng chung: Khám phá, lọc Công thức, form Đăng bài, form Sửa bài) ──
    let _catData = null;          // {items, totalRecipes, uncategorized} lần tải gần nhất
    let _catInflight = null;

    function catMap() {
        const m = {};
        if (_catData) _catData.items.forEach(c => { m[c.slug] = c; });
        return m;
    }

    // Luôn hỏi server (số đếm phải mới); gộp các lời gọi đồng thời.
    function fetchCategories() {
        if (_catInflight) return _catInflight;
        _catInflight = getJson('/api/explore/categories').then(json => {
            const items = (Array.isArray(json.data) ? json.data : []).map(c => ({
                slug: String(c.slug || ''), name: String(c.name || c.slug || ''), emoji: String(c.emoji || '🍽️'),
                sortOrder: Number(c.sortOrder) || 0, postCount: Number(c.postCount) || 0
            })).filter(c => c.slug);
            _catData = { items: items, totalRecipes: Number(json.totalRecipes) || 0, uncategorized: Number(json.uncategorized) || 0 };
            return _catData;
        }).finally(() => { _catInflight = null; });
        return _catInflight;
    }

    // Cho form đăng/sửa bài: dùng bản đã có nếu đã tải, nếu chưa thì tải. Lỗi => ném để form hiện gợi ý.
    window.getCategoriesCached = function () {
        return _catData ? Promise.resolve(_catData) : fetchCategories();
    };

    // ═══════════════════════════════════════════════════════════
    //  KHÁM PHÁ
    // ═══════════════════════════════════════════════════════════
    const X = { catRequest: 0, trendRequest: 0, range: 'day' };

    function renderCategories(data) {
        const grid = el('explore-categories');
        if (!grid) return;
        if (!data.items.length) {
            grid.innerHTML = stateHtml('🗂️', 'Chưa có danh mục nào', 'Danh mục sẽ hiển thị khi quản trị viên thêm vào hệ thống.');
            return;
        }
        grid.innerHTML = data.items.map((c, i) => {
            const count = c.postCount > 0 ? fmtExact(c.postCount) + ' công thức' : 'Chưa có công thức';
            return '<button type="button" class="category-card cat' + ((i % 6) + 1) + '" data-action="open-category" data-slug="' + escapeHtml(c.slug) + '">' +
                '<span class="cat-emoji">' + escapeHtml(c.emoji) + '</span>' +
                '<span class="cat-name">' + escapeHtml(c.name) + '</span>' +
                '<span class="cat-count">' + escapeHtml(count) + '</span></button>';
        }).join('');
        const total = el('explore-total');
        if (total) total.textContent = fmtExact(data.totalRecipes) + ' công thức';
    }

    async function loadExploreCategories() {
        const grid = el('explore-categories');
        if (!grid) return;
        const req = ++X.catRequest;
        grid.innerHTML = '<div class="explore-skel-row">' + '<div class="category-card skel"></div>'.repeat(6) + '</div>';
        try {
            const data = await fetchCategories();
            if (req !== X.catRequest) return;
            renderCategories(data);
        } catch (e) {
            if (req !== X.catRequest) return;
            grid.innerHTML = stateHtml('⚠️', 'Không thể tải danh mục', e.message, [{ label: 'Thử lại', action: 'retry-categories' }]);
        }
    }

    function trendCardHtml(p) {
        const id = toId(p && p.id);
        if (!id) return '';
        const author = p.author || {};
        const cats = catMap();
        const emoji = (p.type === 'recipe' && p.category && cats[p.category]) ? cats[p.category].emoji : (TYPE_EMOJI[p.type] || '🍽️');
        const url = firstImageUrl(p);
        const title = p.title || snippet(p.content, 70) || 'Bài viết chưa có tiêu đề';
        const likes = fmtNum(Number(p.likesCount) || 0);
        const comments = fmtNum(Number(p.commentsCount) || 0);
        const media = url
            ? '<img src="' + escapeHtml(url) + '" alt="" loading="lazy" data-fallback="' + escapeHtml(emoji) + '" />'
            : '<span class="explore-emoji">' + escapeHtml(emoji) + '</span>';
        return '<div class="explore-card" role="button" tabindex="0" data-action="open-post" data-id="' + id + '">' +
            '<div class="explore-card-img ' + TONES[id % TONES.length] + '">' + media + '</div>' +
            '<div class="explore-card-body"><div class="explore-card-title">' + escapeHtml(title) + '</div>' +
            '<div class="explore-card-meta">@' + escapeHtml(author.username || '') + ' · ' + likes + ' ❤️ · ' + comments + ' 💬</div></div></div>';
    }

    function setRangeUi(range) {
        document.querySelectorAll('#trend-range [data-range]').forEach(b => {
            const on = b.getAttribute('data-range') === range;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        const title = el('trend-title');
        if (title) title.textContent = range === 'week' ? 'Đang thịnh hành tuần này' : 'Đang thịnh hành hôm nay';
    }

    async function loadTrending() {
        const box = el('explore-trending');
        if (!box) return;
        const range = X.range;
        const req = ++X.trendRequest;
        setRangeUi(range);
        box.innerHTML = loadingHtml('Đang tải bài thịnh hành…');
        try {
            const json = await getJson('/api/posts/trending?range=' + encodeURIComponent(range) + '&limit=8');
            if (req !== X.trendRequest) return;
            const items = Array.isArray(json.data) ? json.data : [];
            const html = items.map(trendCardHtml).join('');
            if (!html) {
                const actions = range === 'day' ? [{ label: 'Xem tuần này', action: 'trend-week', primary: false }] : [];
                box.innerHTML = stateHtml('🔥', range === 'week' ? 'Tuần này chưa có bài nào thịnh hành' : 'Hôm nay chưa có bài nào thịnh hành',
                    'Bài sẽ xuất hiện khi có lượt thích, lưu hoặc bình luận trong khoảng thời gian này.', actions);
                return;
            }
            box.innerHTML = html;
        } catch (e) {
            if (req !== X.trendRequest) return;
            box.innerHTML = stateHtml('⚠️', 'Không thể tải bài thịnh hành', e.message, [{ label: 'Thử lại', action: 'retry-trending' }]);
        }
    }

    // Gọi mỗi lần vào trang Khám phá (từ showPage): luôn lấy số liệu mới.
    window.loadExplore = function () {
        loadExploreCategories();
        loadTrending();
    };

    // Khi đang hiện kết quả tìm kiếm thì ẩn phần duyệt (danh mục/thịnh hành) và ngược lại (feed.js gọi).
    window.setExploreBrowseVisible = function (visible) {
        const b = el('explore-browse');
        if (b) b.style.display = visible ? '' : 'none';
    };

    // ═══════════════════════════════════════════════════════════
    //  CÔNG THỨC
    // ═══════════════════════════════════════════════════════════
    const PAGE_SIZE = 12;
    const R = { category: '', sort: 'latest', cursor: null, hasMore: false, loading: false, requestId: 0, ids: new Set(), pendingCategory: null, count: 0 };

    // Mở trang Công thức đã lọc theo danh mục (slug rỗng = tất cả). Dùng bởi card danh mục ở Khám phá.
    window.openRecipesWithCategory = function (slug) {
        R.pendingCategory = typeof slug === 'string' ? slug : '';
        showPage('recipes');
    };

    function updateSubtitle() {
        const sub = el('recipes-subtitle');
        if (!sub) return;
        if (!_catData) { sub.textContent = 'Công thức từ cộng đồng'; return; }
        const c = R.category ? catMap()[R.category] : null;
        sub.textContent = c
            ? c.emoji + ' ' + c.name + ': ' + fmtExact(c.postCount) + ' công thức'
            : fmtExact(_catData.totalRecipes) + ' công thức từ cộng đồng';
    }

    function renderPills() {
        const box = el('recipe-filters');
        if (!box) return;
        const items = _catData ? _catData.items : [];
        const pill = (slug, label, count) =>
            '<button type="button" class="pill' + (R.category === slug ? ' active' : '') + '" data-action="filter" data-slug="' + escapeHtml(slug) +
            '" aria-pressed="' + (R.category === slug ? 'true' : 'false') + '">' + escapeHtml(label) +
            (count == null ? '' : ' <span class="pill-count">' + escapeHtml(fmtExact(count)) + '</span>') + '</button>';
        box.innerHTML = pill('', 'Tất cả', _catData ? _catData.totalRecipes : null) +
            items.map(c => pill(c.slug, c.emoji + ' ' + c.name, c.postCount)).join('');
    }

    function setPillActive() {
        document.querySelectorAll('#recipe-filters [data-action="filter"]').forEach(b => {
            const on = b.getAttribute('data-slug') === R.category;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    }

    function recipeMeta(post) {
        const r = post.recipe || {};
        const parts = [];
        if (r.cookTime) parts.push('<span>⏱ ' + escapeHtml(r.cookTime) + '</span>');
        if (r.servings) parts.push('<span>👤 ' + escapeHtml(/^\d+$/.test(String(r.servings).trim()) ? r.servings + ' người' : r.servings) + '</span>');
        if (r.difficulty) parts.push('<span>🔥 ' + escapeHtml(r.difficulty) + '</span>');
        return parts.length ? '<div class="recipe-card-meta">' + parts.join('') + '</div>' : '';
    }

    const HEART = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14s-6-3.6-6-7.5A3.5 3.5 0 018 4.6 3.5 3.5 0 0114 6.5C14 10.4 8 14 8 14z"/></svg>';
    const BOOKMARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 4a2 2 0 012-2h4a2 2 0 012 2v12l-4-2.4L5 16V4z"/></svg>';

    function actionBtn(kind, id, on, count) {
        const label = kind === 'like' ? (on ? 'Bỏ thích' : 'Thích') : (on ? 'Bỏ lưu' : 'Lưu');
        return '<button type="button" class="recipe-stat recipe-act ' + kind + (on ? ' on' : '') + '" data-action="' + kind + '" data-id="' + id +
            '" data-count="' + (Number(count) || 0) + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + label + '" title="' + label + '">' +
            (kind === 'like' ? HEART : BOOKMARK) + '<span class="rs-count">' + escapeHtml(fmtNum(Number(count) || 0)) + '</span></button>';
    }

    function recipeCardHtml(post) {
        const id = toId(post && post.id);
        if (!id) return '';
        const author = post.author || {};
        const cat = post.category ? catMap()[post.category] : null;
        const emoji = cat ? cat.emoji : TYPE_EMOJI.recipe;
        const url = firstImageUrl(post);
        const title = post.title || snippet(post.content, 60) || 'Công thức chưa có tên';
        const media = url
            ? '<img src="' + escapeHtml(url) + '" alt="" loading="lazy" data-fallback="' + escapeHtml(emoji) + '" />'
            : '<span class="explore-emoji">' + escapeHtml(emoji) + '</span>';
        const tag = post.category
            ? '<span class="recipe-tag">' + escapeHtml(cat ? cat.emoji + ' ' + cat.name : post.category) + '</span>' : '';
        return '<article class="recipe-card" role="button" tabindex="0" data-action="open-post" data-id="' + id + '">' +
            '<div class="recipe-card-img ' + TONES[id % TONES.length] + '">' + media + '</div>' +
            '<div class="recipe-card-body">' +
            '<div class="recipe-card-title">' + escapeHtml(title) + '</div>' +
            recipeMeta(post) +
            '<div class="recipe-card-author">' + renderAvatarHtml(author, 22, 10) +
            '<span class="recipe-author-name">' + escapeHtml(author.name || author.username || 'Người dùng') + '</span>' +
            (author.username ? '<span class="recipe-author-handle">@' + escapeHtml(author.username) + '</span>' : '') + '</div>' +
            '<div class="recipe-stats">' + actionBtn('like', id, !!post.isLiked, post.likesCount) + actionBtn('save', id, !!post.isSaved, post.savesCount) + '</div>' +
            tag + '</div></article>';
    }

    function renderMore(mode, message) {
        const box = el('recipe-more');
        if (!box) return;
        if (mode === 'idle') box.innerHTML = '<div class="explore-more"><button type="button" class="explore-state-btn ghost" data-action="more-recipes">Tải thêm</button></div>';
        else if (mode === 'loading') box.innerHTML = '<div class="explore-more muted">Đang tải thêm…</div>';
        else if (mode === 'end') box.innerHTML = R.count > 0 ? '<div class="explore-more muted">Bạn đã xem hết công thức</div>' : '';
        else if (mode === 'error') box.innerHTML = '<div class="explore-more muted">Không thể tải thêm công thức.<br><small>' + escapeHtml(message || '') +
            '</small><br><button type="button" class="explore-state-btn ghost" data-action="more-recipes">Thử lại</button></div>';
        else box.innerHTML = '';
    }

    async function fetchRecipePage(cursor) {
        let path = '/api/posts/feed?type=recipe&limit=' + PAGE_SIZE + '&sort=' + encodeURIComponent(R.sort);
        if (R.category) path += '&category=' + encodeURIComponent(R.category);
        if (cursor) path += '&cursor=' + encodeURIComponent(cursor);
        const json = await getJson(path);
        const next = json.nextCursor || null;
        return { posts: Array.isArray(json.data) ? json.data : [], nextCursor: next, hasMore: json.hasMore === true && !!next };
    }

    async function loadRecipeFirstPage() {
        const grid = el('recipe-grid');
        if (!grid) return;
        const req = ++R.requestId;
        R.cursor = null; R.hasMore = false; R.loading = false; R.ids = new Set(); R.count = 0;
        renderMore('none');
        grid.innerHTML = '<div class="recipe-card skel"></div>'.repeat(4);
        try {
            const page = await fetchRecipePage(null);
            if (req !== R.requestId) return;
            page.posts.forEach(p => R.ids.add(String(p.id)));
            const html = page.posts.map(recipeCardHtml).join('');
            R.count = R.ids.size;
            if (!html) {
                if (R.category) {
                    const c = catMap()[R.category];
                    grid.innerHTML = stateHtml('🍳', 'Chưa có công thức trong danh mục này',
                        c ? 'Hãy là người đầu tiên chia sẻ công thức ' + c.name.toLowerCase() + '!' : 'Hãy là người đầu tiên chia sẻ!',
                        [{ label: '✏️ Đăng công thức', action: 'write' }, { label: 'Xem tất cả công thức', action: 'filter', slug: '', primary: false }]);
                } else {
                    grid.innerHTML = stateHtml('🍳', 'Chưa có công thức nào', 'Hãy là người đầu tiên chia sẻ công thức của bạn!',
                        [{ label: '✏️ Đăng công thức', action: 'write' }]);
                }
                return;
            }
            R.cursor = page.nextCursor; R.hasMore = page.hasMore;
            grid.innerHTML = html;
            renderMore(R.hasMore ? 'idle' : 'end');
        } catch (e) {
            if (req !== R.requestId) return;
            const actions = [{ label: 'Thử lại', action: 'retry-recipes' }];
            if (R.category) actions.push({ label: 'Xem tất cả công thức', action: 'filter', slug: '', primary: false });
            grid.innerHTML = stateHtml('⚠️', 'Không thể tải công thức', e.message, actions);
        }
    }

    async function loadMoreRecipes() {
        if (R.loading || !R.hasMore || !R.cursor) return;
        R.loading = true;
        const req = R.requestId;
        renderMore('loading');
        try {
            const page = await fetchRecipePage(R.cursor);
            if (req !== R.requestId) return;                    // đã đổi bộ lọc/sắp xếp trong lúc chờ
            const fresh = page.posts.filter(p => !R.ids.has(String(p.id)));
            fresh.forEach(p => R.ids.add(String(p.id)));
            R.count = R.ids.size;
            const grid = el('recipe-grid');
            if (grid && fresh.length) grid.insertAdjacentHTML('beforeend', fresh.map(recipeCardHtml).join(''));
            R.cursor = page.nextCursor; R.hasMore = page.hasMore; R.loading = false;
            renderMore(R.hasMore ? 'idle' : 'end');
        } catch (e) {
            if (req !== R.requestId) return;
            R.loading = false;
            renderMore('error', e.message);
        }
    }

    async function loadRecipeCategories() {
        try {
            await fetchCategories();
        } catch (e) {
            const box = el('recipe-filters');
            if (box && !_catData) {
                renderPills();
                box.insertAdjacentHTML('beforeend', '<button type="button" class="explore-link" data-action="retry-recipe-cats">Không tải được danh mục · Thử lại</button>');
            }
            return;
        }
        renderPills();
        updateSubtitle();
    }

    // Gọi mỗi lần vào trang Công thức (từ showPage). Danh mục lọc chỉ giữ khi đến từ openRecipesWithCategory.
    window.loadRecipesPage = function () {
        if (R.pendingCategory !== null) { R.category = R.pendingCategory; R.pendingCategory = null; }
        else R.category = '';
        const sortSel = el('recipe-sort');
        if (sortSel) sortSel.value = R.sort;
        renderPills();            // dùng bản danh mục đã có (nếu có) cho đỡ nháy, rồi làm mới bên dưới
        updateSubtitle();
        loadRecipeCategories();
        loadRecipeFirstPage();
    };

    function applyFilter(slug) {
        R.category = slug || '';
        setPillActive();
        updateSubtitle();
        loadRecipeFirstPage();
    }

    // ── Thích / Lưu (cần đăng nhập, cập nhật ngay, hoàn tác khi lỗi) ──
    function setActionState(btn, on, count) {
        const kind = btn.getAttribute('data-action');
        btn.classList.toggle('on', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        const label = kind === 'like' ? (on ? 'Bỏ thích' : 'Thích') : (on ? 'Bỏ lưu' : 'Lưu');
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
        btn.setAttribute('data-count', String(count));
        const span = btn.querySelector('.rs-count');
        if (span) span.textContent = fmtNum(count);
    }

    async function toggleInteraction(btn, kind) {
        if (!Auth.isLoggedIn()) {
            showAuthPopup(kind === 'like' ? 'Đăng nhập để thích công thức này' : 'Đăng nhập để lưu công thức này');
            return;
        }
        if (btn.getAttribute('data-busy') === '1') return;
        const id = toId(btn.getAttribute('data-id'));
        if (!id) return;
        const wasOn = btn.classList.contains('on');
        const prevCount = Number(btn.getAttribute('data-count')) || 0;
        const optimistic = Math.max(0, prevCount + (wasOn ? -1 : 1));
        setActionState(btn, !wasOn, optimistic);
        btn.setAttribute('data-busy', '1');
        try {
            const res = await fetch(API_BASE + '/api/posts/' + id + '/' + kind, { method: 'POST', headers: Auth.authHeaders() });
            if (res.status === 401) {
                setActionState(btn, wasOn, prevCount);
                showAuthPopup('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
                return;
            }
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const j = await res.json();
            const on = kind === 'like' ? j.isLiked : j.isSaved;
            const cnt = Number(kind === 'like' ? j.likesCount : j.savesCount);
            setActionState(btn, typeof on === 'boolean' ? on : !wasOn, Number.isFinite(cnt) ? cnt : optimistic);
        } catch (e) {
            setActionState(btn, wasOn, prevCount);
            toast(kind === 'like' ? 'Không thể cập nhật lượt thích. Thử lại sau.' : 'Không thể cập nhật mục đã lưu. Thử lại sau.');
        } finally {
            btn.removeAttribute('data-busy');
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  Gắn sự kiện (event delegation) – chạy một lần
    // ═══════════════════════════════════════════════════════════
    function dispatchAction(target, e) {
        const act = target.closest('[data-action]');
        if (!act) return false;
        const action = act.getAttribute('data-action');
        switch (action) {
            case 'open-category': openRecipesWithCategory(act.getAttribute('data-slug') || ''); return true;
            case 'retry-categories': loadExploreCategories(); return true;
            case 'retry-trending': loadTrending(); return true;
            case 'trend-week': X.range = 'week'; loadTrending(); return true;
            case 'trend-range': X.range = act.getAttribute('data-range') === 'week' ? 'week' : 'day'; loadTrending(); return true;
            case 'open-post': { const id = toId(act.getAttribute('data-id')); if (id) openPostModal(id); return true; }
            case 'like': case 'save': if (e) e.stopPropagation(); toggleInteraction(act, action); return true;
            case 'filter': applyFilter(act.getAttribute('data-slug') || ''); return true;
            case 'more-recipes': loadMoreRecipes(); return true;
            case 'retry-recipes': loadRecipeFirstPage(); return true;
            case 'retry-recipe-cats': loadRecipeCategories(); return true;
            case 'write': requireLogin('write'); return true;
        }
        return false;
    }

    function bind(pageId) {
        const page = el(pageId);
        if (!page) return;
        page.addEventListener('click', e => { if (dispatchAction(e.target, e)) e.preventDefault(); });
        page.addEventListener('keydown', e => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            // Nút <button> tự kích hoạt bằng Enter/Space; ở đây chỉ xử lý thẻ card (div/article role=button).
            const t = e.target;
            if (t && t.getAttribute && t.getAttribute('role') === 'button' && t.tagName !== 'BUTTON') {
                e.preventDefault();
                dispatchAction(t, e);
            }
        });
        installImageFallback(page);
    }

    function init() {
        bind('page-explore');
        bind('page-recipes');
        const sort = el('recipe-sort');
        if (sort) sort.addEventListener('change', function () {
            R.sort = this.value === 'likes' ? 'likes' : 'latest';
            loadRecipeFirstPage();
        });
        // Đăng nhập/đăng xuất khi đang xem Công thức: tải lại để trạng thái thích/lưu đúng với tài khoản.
        if (typeof applyAuthState === 'function') {
            const orig = applyAuthState;
            applyAuthState = function () {
                const r = orig.apply(this, arguments);
                const page = el('page-recipes');
                if (page && page.classList.contains('active')) loadRecipeFirstPage();
                return r;
            };
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
