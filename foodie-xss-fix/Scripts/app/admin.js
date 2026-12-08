// FoodThread – Scripts/app/admin.js
// Admin: kiểm tra quyền, thống kê, quản lý bài viết / người dùng / nhà hàng.
// Gồm bản chạy thật: các hàm adminLoad*/adminDelete*/adminSwitchTab trước đây nằm ở khối <script> thứ hai (ghi đè bản ở khối thứ nhất).
// Phụ thuộc: API_BASE, Auth, fmtNum (utils.js).

        // ═══════════════════════════════════════════════════════════
        //  ADMIN PANEL
        // ═══════════════════════════════════════════════════════════

        // Kiểm tra và hiện nút Admin sau khi đăng nhập
        function checkAdminAccess() {
            if (!Auth.isLoggedIn()) return;
            fetch(API_BASE + '/api/admin/stats', { headers: Auth.authHeaders() })
                .then(r => {
                    if (r.ok) {
                        const wrap = document.getElementById('nav-admin-wrap');
                        if (wrap) wrap.style.display = 'block';
                    }
                }).catch(() => { });
        }

        function adminStatCard(icon, num, label) {
            return html`<div class="admin-stat-card"><div style="font-size:22px;">${icon}</div>
                <div class="admin-stat-num">${num || 0}</div>
                <div class="admin-stat-label">${label}</div></div>`;
        }

        async function adminBanUser(userId, username) {
            if (!confirm('Xóa vĩnh viễn tài khoản @' + username + '? Toàn bộ bài viết sẽ bị xóa!')) return;
            try {
                const res = await fetch(API_BASE + '/api/admin/users/' + userId, {
                    method: 'DELETE', headers: Auth.authHeaders()
                });
                if (res.ok) { alert('Đã xóa tài khoản @' + username); adminLoadUsers(); }
                else { const j = await res.json(); alert(j.message || 'Lỗi xóa tài khoản'); }
            } catch (err) { alert('Lỗi: ' + err.message); }
        }

        // ── NHÀ HÀNG ─────────────────────────────────────────────
        async function adminLoadRestaurants() {
            const content = document.getElementById('admin-main-content');
            try {
                const res = await fetch(API_BASE + '/api/restaurants', { headers: Auth.authHeaders() });
                const json = await res.json();
                const list = Array.isArray(json) ? json : (json.data || []);
                const rows = list.map(function (r) {
                    const rawRating = r.avgRating || r.AvgRating || 0;
                    const rating = (typeof rawRating.toFixed === 'function') ? rawRating.toFixed(1) : '0.0';
                    return html`<tr>
                        <td><b>${r.name || r.Name}</b></td>
                        <td>${r.address || r.Address || '—'}</td>
                        <td>${r.openingHours || r.OpeningHours || '—'}</td>
                        <td>${r.priceRange || r.PriceRange || '—'}</td>
                        <td>${rating}</td>
                        <td><button class="admin-btn-danger" data-action="admin-delete-restaurant" data-id="${toId(r.restaurantId || r.RestaurantId)}">🗑️</button></td>
                        </tr>`;
                });
                setHtml(content, html`<div style="margin-bottom:16px;">
                    <button class="admin-btn-primary" data-action="admin-toggle-restaurant-form">+ Thêm nhà hàng</button></div>
                    <div id="admin-restaurant-form" style="display:none;background:white;border:1px solid var(--border);border-radius:14px;padding:20px;margin-bottom:16px;">
                    <div style="font-weight:500;margin-bottom:12px;">➕ Thêm nhà hàng mới</div>
                    <input id="ar-name" class="write-input" placeholder="Tên nhà hàng *" style="margin-bottom:8px;" />
                    <input id="ar-address" class="write-input" placeholder="Địa chỉ" style="margin-bottom:8px;" />
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
                    <input id="ar-city" class="write-input" placeholder="Thành phố" />
                    <input id="ar-phone" class="write-input" placeholder="Số điện thoại" /></div>
                    <input id="ar-hours" class="write-input" placeholder="Giờ mở cửa (vd: 7:00–22:00)" style="margin-bottom:8px;" />
                    <select id="ar-price" class="write-input" style="margin-bottom:12px;">
                    <option value="">-- Khoảng giá --</option>
                    <option value="&lt;50k">Dưới 50k</option><option value="50k-100k">50k–100k</option>
                    <option value="100k-200k">100k–200k</option><option value="200k+">Trên 200k</option></select>
                    <div style="display:flex;gap:8px;">
                    <button class="admin-btn-primary" data-action="admin-save-restaurant">Lưu</button>
                    <button data-action="admin-toggle-restaurant-form" style="padding:8px 16px;border:1px solid var(--border);border-radius:10px;background:none;cursor:pointer;font-family:var(--sans);font-size:13px;">Huỷ</button>
                    </div></div>
                    <table class="admin-table"><thead><tr>
                    <th>Tên</th><th>Địa chỉ</th><th>Giờ mở cửa</th><th>Giá</th><th>⭐</th><th>Xóa</th>
                    </tr></thead><tbody>${rows}</tbody></table>`);
            } catch (err) {
                setHtml(content, html`<div style="color:#DC2626;padding:20px;">Lỗi: ${err.message}</div>`);
            }
        }

        function adminShowAddRestaurant() {
            const form = document.getElementById('admin-restaurant-form');
            if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
        }

        async function adminSaveRestaurant() {
            const name = document.getElementById('ar-name')?.value.trim();
            if (!name) { alert('Vui lòng nhập tên nhà hàng.'); return; }
            try {
                const res = await fetch(API_BASE + '/api/admin/restaurants', {
                    method: 'POST', headers: Auth.authHeaders(),
                    body: JSON.stringify({
                        Name: name,
                        Address: document.getElementById('ar-address')?.value.trim(),
                        City: document.getElementById('ar-city')?.value.trim(),
                        Phone: document.getElementById('ar-phone')?.value.trim(),
                        OpeningHours: document.getElementById('ar-hours')?.value.trim(),
                        PriceRange: document.getElementById('ar-price')?.value
                    })
                });
                if (res.ok) { alert('Đã thêm nhà hàng!'); adminLoadRestaurants(); }
                else { const j = await res.json(); alert(j.message || 'Lỗi thêm nhà hàng'); }
            } catch (err) { alert('Lỗi: ' + err.message); }
        }

        async function adminDeleteRestaurant(id) {
            if (!confirm('Xóa nhà hàng này?')) return;
            try {
                const res = await fetch(API_BASE + '/api/admin/restaurants/' + id, {
                    method: 'DELETE', headers: Auth.authHeaders()
                });
                if (res.ok) { alert('Đã xóa nhà hàng.'); adminLoadRestaurants(); }
            } catch (err) { alert('Lỗi: ' + err.message); }
        }
 
// ── Admin tab switch ──────────────────────────────────────────
    function adminSwitchTab(tab) {
        document.querySelectorAll('.admin-tab').forEach(b =>
            b.classList.toggle('active', b.dataset.tab === tab)
        );
        document.querySelectorAll('[id^="anav-"]').forEach(b => b.classList.remove('active'));
        const anavEl = document.getElementById('anav-' + tab);
        if (anavEl) anavEl.classList.add('active');
    const content = document.getElementById('admin-main-content');
    if (content) content.innerHTML =
        '<div style="padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>';

    if (tab === 'stats')       adminLoadStats();
    else if (tab === 'posts')  adminLoadPosts();
    else if (tab === 'users')  adminLoadUsers();
}

// ── Thống kê (UC17) ──────────────────────────────────────────
async function adminLoadStats() {
    const el = document.getElementById('admin-main-content');
    try {
        const res = await fetch(API_BASE + '/api/admin/stats', { headers: Auth.authHeaders() });
        if (!res.ok) throw new Error('HTTP ' + res.status + ' – bạn có quyền admin không?');
        const json = await res.json();
        const s = json.data || {};
        setHtml(el, html`
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:14px;margin-bottom:24px;">
            <div class="admin-stat-card">
              <div class="admin-stat-num">${fmtNum(s.totalUsers||0)}</div>
              <div class="admin-stat-label">👤 Người dùng</div>
            </div>
            <div class="admin-stat-card">
              <div class="admin-stat-num">${fmtNum(s.totalPosts||0)}</div>
              <div class="admin-stat-label">📝 Bài viết</div>
            </div>
            <div class="admin-stat-card">
              <div class="admin-stat-num">${fmtNum(s.totalLikes||0)}</div>
              <div class="admin-stat-label">❤️ Lượt thích</div>
            </div>
            <div class="admin-stat-card">
              <div class="admin-stat-num">${fmtNum(s.totalComments||0)}</div>
              <div class="admin-stat-label">💬 Bình luận</div>
            </div>
            <div class="admin-stat-card">
              <div class="admin-stat-num">${fmtNum(s.postsToday||0)}</div>
              <div class="admin-stat-label">📅 Bài hôm nay</div>
            </div>
            <div class="admin-stat-card">
              <div class="admin-stat-num">${fmtNum(s.newUsersThisWeek||0)}</div>
              <div class="admin-stat-label">🆕 User tuần này</div>
            </div>
          </div>
          <div style="background:white;border:1px solid var(--border);border-radius:12px;padding:14px 16px;font-size:13px;color:var(--ink3);">
            📊 Cập nhật lúc ${new Date().toLocaleTimeString('vi-VN')}
          </div>`);
    } catch (err) {
        setHtml(el, html`<p style="color:var(--red);padding:20px;">⚠️ Lỗi: ${err.message}</p>`);
    }
}

// ── Quản lý bài viết (UC15) ───────────────────────────────────
async function adminLoadPosts() {
    const el = document.getElementById('admin-main-content');
    try {
        const res = await fetch(API_BASE + '/api/admin/posts?limit=40', { headers: Auth.authHeaders() });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        const posts = json.data || [];
        if (!posts.length) {
            el.innerHTML = '<p style="padding:24px;color:var(--ink3);">Chưa có bài viết nào.</p>';
            return;
        }
        const rows = posts.map(p => {
            const rawTitle = String(p.title || p.content || '');
            const title = rawTitle.substring(0, 55) + (rawTitle.length > 55 ? '…' : '') || '(Không có tiêu đề)';
            const author = (p.author && p.author.username) ? p.author.username : '?';
            const date   = p.createdAt ? new Date(p.createdAt).toLocaleDateString('vi-VN') : '';
            return html`<tr>
              <td title="${p.title || ''}">${title}</td>
              <td>@${author}</td>
              <td><span style="background:var(--orange-pale);color:var(--orange);padding:2px 8px;border-radius:6px;font-size:11px;">${p.type || 'photo'}</span></td>
              <td>${p.likesCount || 0}</td>
              <td>${date}</td>
              <td><button class="admin-btn-danger" data-action="admin-delete-post" data-id="${toId(p.id)}">🗑 Xóa</button></td>
            </tr>`;
        });
        setHtml(el, html`<table class="admin-table">
          <tr>
            <th>Tiêu đề / Nội dung</th>
            <th>Tác giả</th>
            <th>Loại</th>
            <th>❤️</th>
            <th>Ngày đăng</th>
            <th>Thao tác</th>
          </tr>${rows}</table>`);
    } catch (err) {
        setHtml(el, html`<p style="color:var(--red);padding:20px;">⚠️ Lỗi: ${err.message}</p>`);
    }
}

// ── Quản lý người dùng (UC16) ─────────────────────────────────
async function adminLoadUsers() {
    const el = document.getElementById('admin-main-content');
    try {
        const res = await fetch(API_BASE + '/api/admin/users', { headers: Auth.authHeaders() });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        const users = json.data || [];
        const me = Auth.getUser();
        const myId = me ? (me.userId || me.UserId) : -1;
        const rows = users.map(u => {
            const uid  = u.userId || u.UserId;
            const date = u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : '';
            const roleBadge = (u.role||'user') === 'admin'
                ? html`<span style="background:#FEF9C3;color:#92400E;padding:2px 8px;border-radius:6px;font-size:11px;">👑 admin</span>`
                : html`<span style="background:var(--cream2);color:var(--ink3);padding:2px 8px;border-radius:6px;font-size:11px;">user</span>`;
            const canDelete = uid !== myId && (u.role||'user') !== 'admin';
            const action = canDelete
                ? html`<button class="admin-btn-danger" data-action="admin-delete-user" data-id="${toId(uid)}">🚫 Xóa</button>`
                : html`<span style="color:var(--ink4);font-size:12px;">—</span>`;
            return html`<tr>
              <td><b>${u.fullName||u.FullName||''}</b></td>
              <td>@${u.username||u.Username||''}</td>
              <td>${u.email||u.Email||''}</td>
              <td>${u.postsCount||0}</td>
              <td>${roleBadge}</td>
              <td>${date}</td>
              <td>${action}</td>
            </tr>`;
        });
        setHtml(el, html`<table class="admin-table">
          <tr>
            <th>Họ tên</th>
            <th>Username</th>
            <th>Email</th>
            <th>Bài viết</th>
            <th>Vai trò</th>
            <th>Ngày tạo</th>
            <th>Thao tác</th>
          </tr>${rows}</table>`);
    } catch (err) {
        setHtml(el, html`<p style="color:var(--red);padding:20px;">⚠️ Lỗi: ${err.message}</p>`);
    }
}

// ── Xóa bài viết ─────────────────────────────────────────────
async function adminDeletePost(postId) {
    if (!confirm('Xóa bài viết này khỏi hệ thống?')) return;
    try {
        const res = await fetch(API_BASE + '/api/admin/posts/' + postId, {
            method: 'DELETE', headers: Auth.authHeaders()
        });
        if (res.ok) { alert('✅ Đã xóa bài viết.'); adminLoadPosts(); }
        else { const j = await res.json().catch(()=>({})); alert('Lỗi: ' + (j.message||j.error||res.status)); }
    } catch (err) { alert('Lỗi: ' + err.message); }
}

// ── Xóa người dùng ───────────────────────────────────────────
async function adminDeleteUser(userId) {
    if (!confirm('Xóa tài khoản này? Toàn bộ bài viết sẽ bị xóa. Không thể hoàn tác!')) return;
    try {
        const res = await fetch(API_BASE + '/api/admin/users/' + userId, {
            method: 'DELETE', headers: Auth.authHeaders()
        });
        if (res.ok) { alert('✅ Đã xóa tài khoản.'); adminLoadUsers(); }
        else { const j = await res.json().catch(()=>({})); alert('Lỗi: ' + (j.message||j.error||res.status)); }
    } catch (err) { alert('Lỗi: ' + err.message); }
}

// ── Hàm cũ switchAdminTab (alias để không lỗi nếu còn tham chiếu) ──
    function switchAdminTab(tab) { adminSwitchTab(tab); }


// ═══════════════════════════════════════════════════════════
//  ACTIONS (event delegation cho bảng/ form admin)
// ═══════════════════════════════════════════════════════════
registerActions({
    'admin-toggle-restaurant-form': () => adminShowAddRestaurant(),
    'admin-save-restaurant': () => adminSaveRestaurant(),
    'admin-delete-restaurant': el => { const id = toId(el.dataset.id); if (id) adminDeleteRestaurant(id); },
    'admin-delete-post': el => { const id = toId(el.dataset.id); if (id) adminDeletePost(id); },
    'admin-delete-user': el => { const id = toId(el.dataset.id); if (id) adminDeleteUser(id); }
});
