// Foodie – Scripts/app/admin.js
// Admin: kiểm tra quyền, thống kê, quản lý bài viết / người dùng / nhà hàng.
// Gồm bản chạy thật: các hàm adminLoad*/adminDelete*/adminSwitchTab 
// Phụ thuộc: API_BASE, Auth, fmtNum (utils.js).

        // ═══════════════════════════════════════════════════════════
        //  ADMIN PANEL
        // ═══════════════════════════════════════════════════════════

        // Kiểm tra và hiện nút Admin sau khi đăng nhập
        function checkAdminAccess() {
            const wrap = document.getElementById('nav-admin-wrap');
            const hideAdminLink = () => { if (wrap) wrap.style.display = 'none'; };

            // Luôn ẩn trước khi xác minh từ server; localStorage chỉ điều khiển giao diện,
            // không bao giờ là bằng chứng cấp quyền.
            hideAdminLink();
            if (!Auth.isLoggedIn()) return;

            fetch(API_BASE + '/api/admin/stats', { headers: Auth.authHeaders() })
                .then(r => {
                    if (wrap) wrap.style.display = r.ok ? 'block' : 'none';
                })
                .catch(hideAdminLink);
        }

        function adminStatCard(icon, num, label) {
            return '<div class="admin-stat-card"><div style="font-size:22px;">' + icon + '</div>' +
                '<div class="admin-stat-num">' + (num || 0) + '</div>' +
                '<div class="admin-stat-label">' + label + '</div></div>';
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
        window.adminRestaurantsCache = window.adminRestaurantsCache || [];
        window.adminRestaurantEditId = null;

        async function adminLoadRestaurants() {
            const content = document.getElementById('admin-main-content');
            try {
                const res = await fetch(API_BASE + '/api/admin/restaurants', { headers: Auth.authHeaders() });
                const json = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(json.message || json.error || `HTTP ${res.status}`);
                const list = Array.isArray(json.data) ? json.data : [];
                window.adminRestaurantsCache = list;
                let html = '<div style="margin-bottom:16px;">' +
                    '<button class="admin-btn-primary" onclick="adminShowAddRestaurant()">+ Thêm nhà hàng</button></div>' +
                    '<div id="admin-restaurant-form" style="display:none;background:white;border:1px solid var(--border);border-radius:14px;padding:20px;margin-bottom:16px;">' +
                    '<div id="ar-form-title" style="font-weight:500;margin-bottom:12px;">➕ Thêm nhà hàng mới</div>' +
                    '<input id="ar-id" type="hidden" />' +
                    '<input id="ar-name" maxlength="200" class="write-input" placeholder="Tên nhà hàng *" style="margin-bottom:8px;" />' +
                    '<input id="ar-address" maxlength="500" class="write-input" placeholder="Địa chỉ" style="margin-bottom:8px;" />' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
                    '<input id="ar-city" maxlength="100" class="write-input" placeholder="Thành phố" />' +
                    '<input id="ar-district" maxlength="100" class="write-input" placeholder="Quận / huyện" /></div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
                    '<input id="ar-phone" maxlength="20" class="write-input" placeholder="Số điện thoại" />' +
                    '<input id="ar-cuisine" maxlength="50" class="write-input" placeholder="Loại ẩm thực" /></div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
                    '<input id="ar-lat" type="number" step="any" min="-90" max="90" class="write-input" placeholder="Latitude *" />' +
                    '<input id="ar-lng" type="number" step="any" min="-180" max="180" class="write-input" placeholder="Longitude *" /></div>' +
                    '<input id="ar-cover" maxlength="300" class="write-input" placeholder="URL ảnh bìa (https://…)" style="margin-bottom:8px;" />' +
                    '<input id="ar-hours" maxlength="200" class="write-input" placeholder="Mô tả giờ mở cửa (ví dụ: 7:00–22:00)" style="margin-bottom:8px;" />' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
                    '<label style="font-size:12px;color:var(--ink3);">Giờ mở cửa<input id="ar-open-time" type="time" class="write-input" style="display:block;width:100%;margin-top:4px;" /></label>' +
                    '<label style="font-size:12px;color:var(--ink3);">Giờ đóng cửa<input id="ar-close-time" type="time" class="write-input" style="display:block;width:100%;margin-top:4px;" /></label></div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
                    '<select id="ar-price" class="write-input">' +
                    '<option value="">-- Khoảng giá --</option><option value="&lt;50k">Dưới 50k</option><option value="50k-100k">50k–100k</option>' +
                    '<option value="100k-200k">100k–200k</option><option value="200k+">Trên 200k</option></select>' +
                    '<input id="ar-tags" maxlength="1000" class="write-input" placeholder="Tags, cách nhau bằng dấu phẩy" /></div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">' +
                    '<input id="ar-price-min" type="number" min="0" max="100000000" step="1000" class="write-input" placeholder="Giá tối thiểu (đ)" />' +
                    '<input id="ar-price-max" type="number" min="0" max="100000000" step="1000" class="write-input" placeholder="Giá tối đa (đ)" /></div>' +
                    '<label style="display:flex;align-items:center;gap:8px;font-size:13px;margin-bottom:12px;"><input id="ar-active" type="checkbox" checked /> Đang hoạt động</label>' +
                    '<div style="display:flex;gap:8px;">' +
                    '<button id="ar-save-btn" class="admin-btn-primary" onclick="adminSaveRestaurant()">Lưu nhà hàng</button>' +
                    '<button onclick="adminShowAddRestaurant()" style="padding:8px 16px;border:1px solid var(--border);border-radius:10px;background:none;cursor:pointer;font-family:var(--sans);font-size:13px;">Huỷ</button>' +
                    '</div></div>' +
                    '<table class="admin-table"><thead><tr>' +
                    '<th>Tên</th><th>Địa chỉ</th><th>Giờ mở cửa</th><th>Giá</th><th>⭐</th><th>Trạng thái</th><th>Hành động</th>' +
                    '</tr></thead><tbody>';
                if (!list.length) {
                    html += '<tr><td colspan="7" style="padding:18px;color:var(--ink3);">Chưa có nhà hàng trong database.</td></tr>';
                }
                list.forEach(function (r) {
                    const id = Number(r.restaurantId);
                    const status = String(r.approvalStatus || 'approved');
                    const isPending = status === 'pending';
                    const action = '<button class="admin-btn-primary" onclick="adminEditRestaurant(' + id + ')">Sửa</button> ' +
                        (isPending ? '<button class="admin-btn-primary" onclick="adminSetRestaurantApproval(' + id + ',&quot;approve&quot;)">Duyệt</button> ' +
                        '<button class="admin-btn-danger" onclick="adminSetRestaurantApproval(' + id + ',&quot;reject&quot;)">Từ chối</button> ' : '') +
                        '<button class="admin-btn-danger" onclick="adminDeleteRestaurant(' + id + ')">🗑️</button>';
                    html += '<tr>' +
                        '<td><b>' + escapeHtml(r.name || '') + '</b></td>' +
                        '<td>' + escapeHtml(r.address || '—') + '</td>' +
                        '<td>' + escapeHtml(r.openingHours || ((r.openTime && r.closeTime) ? String(r.openTime).substring(0, 5) + '–' + String(r.closeTime).substring(0, 5) : '—')) + '</td>' +
                        '<td>' + escapeHtml(r.priceRange || (r.priceMin != null && r.priceMax != null ? Number(r.priceMin).toLocaleString('vi-VN') + '–' + Number(r.priceMax).toLocaleString('vi-VN') + 'đ' : '—')) + '</td>' +
                        '<td>' + Number(r.avgRating || 0).toFixed(1) + ' (' + Number(r.reviewCount || 0) + ')</td>' +
                        '<td>' + escapeHtml(status) + (r.isActive ? '' : ' · không hoạt động') + '</td>' +
                        '<td>' + action + '</td>' +
                        '</tr>';
                });
                html += '</tbody></table>';
                content.innerHTML = html;
            } catch (err) {
                content.innerHTML = '<div style="color:#DC2626;padding:20px;">Lỗi: ' + escapeHtml(err.message) +
                    ' <button class="admin-btn-primary" onclick="adminLoadRestaurants()">Thử lại</button></div>';
            }
        }

        function adminResetRestaurantForm() {
            window.adminRestaurantEditId = null;
            const ids = ['ar-id','ar-name','ar-address','ar-city','ar-district','ar-phone','ar-cuisine','ar-lat','ar-lng',
                'ar-cover','ar-hours','ar-open-time','ar-close-time','ar-price','ar-tags','ar-price-min','ar-price-max'];
            ids.forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
            const active = document.getElementById('ar-active'); if (active) active.checked = true;
            const title = document.getElementById('ar-form-title'); if (title) title.textContent = '➕ Thêm nhà hàng mới';
            const save = document.getElementById('ar-save-btn'); if (save) save.textContent = 'Lưu nhà hàng';
        }

        function adminShowAddRestaurant() {
            const form = document.getElementById('admin-restaurant-form');
            if (!form) return;
            if (form.style.display === 'none' || !form.style.display) {
                adminResetRestaurantForm();
                form.style.display = 'block';
            } else {
                form.style.display = 'none';
            }
        }

        function adminEditRestaurant(id) {
            const r = window.adminRestaurantsCache.find(item => Number(item.restaurantId) === Number(id));
            if (!r) { alert('Không tìm thấy nhà hàng để chỉnh sửa.'); return; }
            const form = document.getElementById('admin-restaurant-form');
            if (!form) return;
            window.adminRestaurantEditId = Number(id);
            const values = {
                'ar-id': r.restaurantId, 'ar-name': r.name, 'ar-address': r.address, 'ar-city': r.city,
                'ar-district': r.district, 'ar-phone': r.phone, 'ar-cuisine': r.cuisine,
                'ar-lat': r.latitude, 'ar-lng': r.longitude, 'ar-cover': r.coverImageUrl,
                'ar-hours': r.openingHours, 'ar-open-time': r.openTime ? String(r.openTime).substring(0, 5) : '',
                'ar-close-time': r.closeTime ? String(r.closeTime).substring(0, 5) : '',
                'ar-price': r.priceRange, 'ar-tags': Array.isArray(r.tags) ? r.tags.join(', ') : '',
                'ar-price-min': r.priceMin, 'ar-price-max': r.priceMax
            };
            Object.keys(values).forEach(key => { const el = document.getElementById(key); if (el) el.value = values[key] == null ? '' : values[key]; });
            const active = document.getElementById('ar-active'); if (active) active.checked = r.isActive !== false;
            const title = document.getElementById('ar-form-title'); if (title) title.textContent = '✏️ Chỉnh sửa nhà hàng';
            const save = document.getElementById('ar-save-btn'); if (save) save.textContent = 'Lưu thay đổi';
            form.style.display = 'block';
            form.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        async function adminSaveRestaurant() {
            const getText = id => (document.getElementById(id)?.value || '').trim();
            const name = getText('ar-name');
            const latText = getText('ar-lat');
            const lngText = getText('ar-lng');
            const latitude = Number(latText), longitude = Number(lngText);
            if (!name) { alert('Vui lòng nhập tên nhà hàng.'); return; }
            if (latText === '' || lngText === '' || !Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
                alert('Vui lòng nhập đúng Latitude (-90 đến 90) và Longitude (-180 đến 180).'); return;
            }
            const openTime = getText('ar-open-time') || null;
            const closeTime = getText('ar-close-time') || null;
            if (!!openTime !== !!closeTime) { alert('Hãy nhập cả giờ mở cửa và giờ đóng cửa, hoặc để trống cả hai.'); return; }
            const priceMinText = getText('ar-price-min');
            const priceMaxText = getText('ar-price-max');
            const priceMin = priceMinText === '' ? null : Number(priceMinText);
            const priceMax = priceMaxText === '' ? null : Number(priceMaxText);
            if ((priceMin !== null && (!Number.isInteger(priceMin) || priceMin < 0 || priceMin > 100000000)) ||
                (priceMax !== null && (!Number.isInteger(priceMax) || priceMax < 0 || priceMax > 100000000)) ||
                (priceMin !== null && priceMax !== null && priceMin > priceMax)) {
                alert('Khoảng giá phải hợp lệ trong giới hạn 0–100.000.000đ.'); return;
            }
            const payload = {
                name: name, address: getText('ar-address') || null,
                city: getText('ar-city') || null, district: getText('ar-district') || null,
                phone: getText('ar-phone') || null, openingHours: getText('ar-hours') || null,
                cuisine: getText('ar-cuisine') || null, coverImageUrl: getText('ar-cover') || null,
                latitude: latitude, longitude: longitude, openTime: openTime, closeTime: closeTime,
                priceRange: getText('ar-price') || null, priceMin: priceMin, priceMax: priceMax,
                isActive: !!document.getElementById('ar-active')?.checked,
                tags: getText('ar-tags').split(',').map(tag => tag.trim()).filter(Boolean)
            };
            const editingId = window.adminRestaurantEditId;
            try {
                const res = await fetch(API_BASE + '/api/admin/restaurants' + (editingId ? '/' + editingId : ''), {
                    method: editingId ? 'PUT' : 'POST', headers: Auth.authHeaders(), body: JSON.stringify(payload)
                });
                const json = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(json.message || json.error || `HTTP ${res.status}`);
                alert(editingId ? 'Đã cập nhật nhà hàng.' : 'Đã thêm nhà hàng.');
                adminLoadRestaurants();
            } catch (err) { alert('Không thể lưu nhà hàng: ' + err.message); }
        }

        async function adminSetRestaurantApproval(id, action) {
            const label = action === 'approve' ? 'duyệt' : 'từ chối';
            if (!confirm('Bạn có chắc muốn ' + label + ' nhà hàng này?')) return;
            try {
                const res = await fetch(API_BASE + '/api/admin/restaurants/' + id + '/' + action, {
                    method: 'POST', headers: Auth.authHeaders()
                });
                const json = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(json.message || json.error || `HTTP ${res.status}`);
                adminLoadRestaurants();
            } catch (err) { alert('Không thể ' + label + ' nhà hàng: ' + err.message); }
        }

        async function adminDeleteRestaurant(id) {
            if (!confirm('Xóa nhà hàng này? Các review của nhà hàng cũng sẽ bị xóa.')) return;
            try {
                const res = await fetch(API_BASE + '/api/admin/restaurants/' + id, {
                    method: 'DELETE', headers: Auth.authHeaders()
                });
                const json = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(json.message || json.error || `HTTP ${res.status}`);
                alert('Đã xóa nhà hàng.');
                adminLoadRestaurants();
            } catch (err) { alert('Không thể xóa nhà hàng: ' + err.message); }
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
    else if (tab === 'restaurants') adminLoadRestaurants();
    else if (tab === 'comments') adminLoadComments(1, '');
}

// ── Kiểm duyệt bình luận ─────────────────────────────────────
window.adminCommentState = { page: 1, q: '', limit: 20 };

async function adminLoadComments(page, q) {
    const el = document.getElementById('admin-main-content');
    if (!el) return;
    const st = window.adminCommentState;
    st.page = Math.max(1, Number(page) || 1);
    if (typeof q === 'string') st.q = q.trim();
    try {
        const url = API_BASE + '/api/admin/comments?page=' + st.page + '&limit=' + st.limit +
            (st.q ? '&q=' + encodeURIComponent(st.q) : '');
        const res = await fetch(url, { headers: Auth.authHeaders(), cache: 'no-store' });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.message || json.Message || json.error || ('HTTP ' + res.status));
        const items = Array.isArray(json.data) ? json.data : [];
        const total = Number(json.total) || 0;
        const pages = Math.max(1, Math.ceil(total / st.limit));
        if (st.page > pages && total > 0) { adminLoadComments(pages); return; }

        let html = '<div style="display:flex;gap:8px;margin-bottom:14px;align-items:center;">' +
            '<input id="ac-search" class="write-input" style="max-width:320px;" maxlength="100" placeholder="Tìm theo nội dung hoặc @username" value="' + escapeHtml(st.q) + '" ' +
            'onkeydown="if(event.key===\'Enter\') adminLoadComments(1, this.value)" />' +
            '<button class="admin-btn-primary" onclick="adminLoadComments(1, document.getElementById(\'ac-search\').value)">Tìm</button>' +
            (st.q ? '<button class="admin-btn-primary" onclick="adminLoadComments(1, \'\')">Xóa lọc</button>' : '') +
            '<span style="margin-left:auto;font-size:12px;color:var(--ink3);">' + total.toLocaleString('vi-VN') + ' bình luận</span></div>';

        if (!items.length) {
            html += '<p style="padding:24px;color:var(--ink3);">' + (st.q ? 'Không có bình luận nào khớp "' + escapeHtml(st.q) + '".' : 'Chưa có bình luận nào.') + '</p>';
        } else {
            html += '<table class="admin-table"><thead><tr><th>Nội dung</th><th>Người viết</th><th>Bài viết</th><th>Thời gian</th><th>Thao tác</th></tr></thead><tbody>';
            items.forEach(function (c) {
                const id = Number(c.commentId);
                const date = c.createdAt ? new Date(c.createdAt + (/[zZ]|[+-]\d\d:?\d\d$/.test(c.createdAt) ? '' : 'Z')).toLocaleString('vi-VN') : '';
                html += '<tr>' +
                    '<td style="max-width:360px;word-break:break-word;">' + (c.parentId ? '<span style="color:var(--ink4);font-size:11px;">↳ trả lời · </span>' : '') + escapeHtml(c.content || '') + '</td>' +
                    '<td><b>' + escapeHtml(c.fullName || '') + '</b><br><span style="color:var(--ink3);font-size:12px;">@' + escapeHtml(c.username || '') + '</span></td>' +
                    '<td style="max-width:200px;">' + escapeHtml(c.postTitle || '(không tiêu đề)') + '</td>' +
                    '<td style="white-space:nowrap;">' + escapeHtml(date) + '</td>' +
                    '<td><button class="admin-btn-danger" onclick="adminDeleteComment(' + id + ')">🗑 Xóa</button></td></tr>';
            });
            html += '</tbody></table>';
            html += '<div style="display:flex;gap:10px;justify-content:center;align-items:center;margin-top:14px;font-size:13px;color:var(--ink3);">' +
                '<button class="admin-btn-primary" ' + (st.page <= 1 ? 'disabled' : '') + ' onclick="adminLoadComments(' + (st.page - 1) + ')">← Trước</button>' +
                '<span>Trang ' + st.page + ' / ' + pages + '</span>' +
                '<button class="admin-btn-primary" ' + (st.page >= pages ? 'disabled' : '') + ' onclick="adminLoadComments(' + (st.page + 1) + ')">Sau →</button></div>';
        }
        el.innerHTML = html;
    } catch (err) {
        el.innerHTML = '<div style="color:var(--red);padding:20px;">⚠️ Lỗi: ' + escapeHtml(err.message) +
            ' <button class="admin-btn-primary" onclick="adminLoadComments(' + st.page + ')">Thử lại</button></div>';
    }
}

async function adminDeleteComment(commentId) {
    if (!confirm('Xóa bình luận này? Các trả lời của nó cũng sẽ bị xóa.')) return;
    try {
        const res = await fetch(API_BASE + '/api/admin/comments/' + Number(commentId), { method: 'DELETE', headers: Auth.authHeaders() });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(j.message || j.Message || j.error || ('HTTP ' + res.status));
        adminLoadComments(window.adminCommentState.page);
    } catch (err) { alert('Không thể xóa bình luận: ' + err.message); }
}

// ── Thống kê (UC17) ──────────────────────────────────────────
async function adminLoadStats() {
    const el = document.getElementById('admin-main-content');
    try {
        const res = await fetch(API_BASE + '/api/admin/stats', { headers: Auth.authHeaders() });
        if (!res.ok) throw new Error('HTTP ' + res.status + ' – bạn có quyền admin không?');
        const json = await res.json();
        const s = json.data || {};
        el.innerHTML = `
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
          </div>`;
    } catch (err) {
        el.innerHTML = `<p style="color:var(--red);padding:20px;">⚠️ Lỗi: ${err.message}</p>`;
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
        let html = `<table class="admin-table">
          <tr>
            <th>Tiêu đề / Nội dung</th>
            <th>Tác giả</th>
            <th>Loại</th>
            <th>❤️</th>
            <th>Ngày đăng</th>
            <th>Thao tác</th>
          </tr>`;
        posts.forEach(p => {
            const rawTitle = String(p.title || p.content || '');
            const title = escapeHtml(rawTitle.substring(0, 55) + (rawTitle.length > 55 ? '…' : '') || '(Không có tiêu đề)');
            const author = escapeHtml((p.author && p.author.username) ? p.author.username : '?');
            const date   = p.createdAt ? new Date(p.createdAt).toLocaleDateString('vi-VN') : '';
            html += `<tr>
              <td title="${escapeHtml(p.title||'')}">${title}</td>
              <td>@${author}</td>
              <td><span style="background:var(--orange-pale);color:var(--orange);padding:2px 8px;border-radius:6px;font-size:11px;">${escapeHtml(p.type||'photo')}</span></td>
              <td>${p.likesCount||0}</td>
              <td>${date}</td>
              <td><button class="admin-btn-danger" onclick="adminDeletePost(${Number(p.id)})">🗑 Xóa</button></td>
            </tr>`;
        });
        html += '</table>';
        el.innerHTML = html;
    } catch (err) {
        el.innerHTML = `<p style="color:var(--red);padding:20px;">⚠️ Lỗi: ${err.message}</p>`;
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
        let html = `<table class="admin-table">
          <tr>
            <th>Họ tên</th>
            <th>Username</th>
            <th>Email</th>
            <th>Bài viết</th>
            <th>Vai trò</th>
            <th>Ngày tạo</th>
            <th>Thao tác</th>
          </tr>`;
        const me = Auth.getUser();
        const myId = me ? me.userId : -1;
        users.forEach(u => {
            const uid  = u.userId;
            const date = u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : '';
            const roleBadge = (u.role||'user') === 'admin'
                ? `<span style="background:#FEF9C3;color:#92400E;padding:2px 8px;border-radius:6px;font-size:11px;">👑 admin</span>`
                : `<span style="background:var(--cream2);color:var(--ink3);padding:2px 8px;border-radius:6px;font-size:11px;">user</span>`;
            const canDelete = uid !== myId && (u.role||'user') !== 'admin';
            const action = canDelete
                ? `<button class="admin-btn-danger" onclick="adminDeleteUser(${uid})">🚫 Xóa</button>`
                : `<span style="color:var(--ink4);font-size:12px;">—</span>`;
            html += `<tr>
              <td><b>${escapeHtml(u.fullName||'')}</b></td>
              <td>@${escapeHtml(u.username||'')}</td>
              <td>${escapeHtml(u.email||'')}</td>
              <td>${u.postsCount||0}</td>
              <td>${roleBadge}</td>
              <td>${date}</td>
              <td>${action}</td>
            </tr>`;
        });
        html += '</table>';
        el.innerHTML = html;
    } catch (err) {
        el.innerHTML = `<p style="color:var(--red);padding:20px;">⚠️ Lỗi: ${err.message}</p>`;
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
