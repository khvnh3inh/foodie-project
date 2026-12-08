// FoodThread – Scripts/app/utils.js
// Tiện ích dùng chung + điều hướng trang (showPage/closeModal).
// Phụ thuộc lúc gọi: Auth (auth.js), loadFeed (feed.js), fetchAndRenderProfile/loadProfilePosts/loadSavedPosts (profile.js), selectType (write.js), adminSwitchTab (admin.js).

        

        function showPage(id) {
            // Trang Quản trị chỉ dành cho admin: người khác bị đưa về trang chủ.
            if (id === 'admin' && !Auth.isAdmin()) {
                showAuthPopup('Bạn không có quyền truy cập trang Quản trị.');
                id = 'home';
            }
            // Trang write là overlay — xử lý riêng
            if (id === 'write') {
                if (!Auth.isLoggedIn()) { openAuthModal('login'); return; }
                document.getElementById('page-write').style.display = 'block';
                document.body.style.overflow = 'hidden';
                // Reset về loại đầu tiên
                selectType(document.querySelector('.write-type-btn'), 'recipe');
                return;
            }

            // Đóng write nếu đang mở
            const writeEl = document.getElementById('page-write');
            if (writeEl) { writeEl.style.display = 'none'; document.body.style.overflow = ''; }

            // Ẩn tất cả page, hiện page đúng
            document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
            const target = document.getElementById('page-' + id);
            if (target) target.classList.add('active');

            // Highlight nav
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            const navEl = document.getElementById('nav-' + id);
            if (navEl) navEl.classList.add('active');
            // Load admin khi vào trang admin
            const adminPanel = document.getElementById('admin-nav-panel');
            const mainNav = document.querySelector('.nav');
            if (id === 'admin') {
                if (adminPanel) adminPanel.style.display = 'block';
                setTimeout(() => { if (typeof adminSwitchTab === 'function') adminSwitchTab('stats'); }, 80);
            } else {
                if (adminPanel) adminPanel.style.display = 'none';
            }
            // Load data khi vào trang
            if (id === 'home') loadFeed(_currentFeedType);
            if (id === 'profile') {
                // Hồ sơ của mình cần đăng nhập; hồ sơ người khác (showProfile) xem công khai được.
                if (Auth.isLoggedIn() || _pendingProfileId != null) enterProfilePage();
            }
            if (id === 'saved' && Auth.isLoggedIn()) loadSavedPosts();
            // Khám phá / Công thức: luôn lấy số liệu mới từ API mỗi lần vào trang (explore.js)
            if (id === 'explore' && typeof loadExplore === 'function') loadExplore();
            if (id === 'recipes' && typeof loadRecipesPage === 'function') loadRecipesPage();
            // Bản đồ Leaflet phải khởi tạo/invalidateSize sau khi trang đã hiển thị (container có kích thước)
            if (id === 'map' && window.FoodMap) setTimeout(function () { FoodMap.onShow(); }, 50);
        }


        function closeModal(e) {
            if (!e || e.target === document.getElementById('modal')) {
                document.getElementById('modal').classList.remove('open');
                var box = document.querySelector('#modal .modal');
                if (box) box.classList.remove('modal-wide');
                document.body.style.overflow = '';
            }
        }

        function setStar(n) {
            const stars = document.querySelectorAll('#star-picker span');
            stars.forEach((s, i) => { s.textContent = i < n ? '★' : '☆'; s.style.color = i < n ? '#F4A96A' : ''; });
        }

        // Escape mọi dữ liệu đưa vào HTML/text attribute để tránh HTML injection.
        function escapeHtml(value) {
            return String(value == null ? '' : value).replace(/[&<>"'`]/g, ch => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;'
            })[ch]);
        }

        function safeImageUrl(value) {
            const url = String(value == null ? '' : value).trim();
            // Chỉ cho phép URL HTTP(S) hoặc đường dẫn tương đối an toàn.
            return /^(https?:\/\/|\/(?!\/)|\.\.?\/)/i.test(url) ? url : '';
        }

        // Helper: avatar initials hoặc ảnh thật. Tất cả giá trị động được escape.
        function renderAvatarHtml(author, size = 40, fontSize = 14) {
            author = author || {};
            const label = author.name || author.username || 'Người dùng';
            const letters = escapeHtml(initials(label));
            const px = Math.max(16, Math.min(160, Number(size) || 40));
            const fontPx = Math.max(8, Math.min(48, Number(fontSize) || 14));
            const colors = ['av1', 'av2', 'av3', 'av4', 'av5', 'av6'];
            const userId = Number(author.userId) || 0;
            const colorClass = colors[Math.abs(userId) % colors.length];
            const imageUrl = safeImageUrl(author.avatarUrl);
            // Có userId → avatar bấm được (profile-card.js hiện popup thông tin ngay trên avatar).
            const clickCls = userId > 0 ? ' avatar-clickable' : '';
            const uidAttr = userId > 0 ? ` data-avatar-uid="${userId}"` : '';
            const fallback = `<span class="post-avatar ${colorClass}${clickCls}"${uidAttr} style="width:${px}px;height:${px}px;font-size:${fontPx}px;display:${imageUrl ? 'none' : 'flex'};">${letters}</span>`;
            if (!imageUrl) return fallback;
            return `<span class="comment-avatar-wrap${clickCls}"${uidAttr} style="width:${px}px;height:${px}px;position:relative;display:inline-flex;flex-shrink:0;">
                <img src="${escapeHtml(imageUrl)}" alt="" style="width:${px}px;height:${px}px;border-radius:50%;object-fit:cover;flex-shrink:0;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
                <span class="post-avatar ${colorClass}" style="width:${px}px;height:${px}px;font-size:${fontPx}px;display:none;">${letters}</span>
            </span>`;
        }

        // Gán ảnh đại diện làm nền cho một phần tử tròn (sidebar, ô soạn bài, hồ sơ...).
        // Không có ảnh hoặc ảnh lỗi → hiện chữ cái đầu. Giữ nguyên ảnh cũ trong lúc ảnh mới đang tải.
        function applyAvatarToElement(el, imageUrl, letters) {
            if (!el) return;
            const safe = safeImageUrl(imageUrl);
            if (!safe) {
                el.dataset.avatarWant = '';
                el.dataset.avatarApplied = '';
                el.style.backgroundImage = '';
                el.textContent = letters;
                return;
            }
            if (el.dataset.avatarApplied === safe) return;   // đã hiển thị đúng ảnh này
            el.dataset.avatarWant = safe;
            if (!el.dataset.avatarApplied) el.textContent = letters;   // chữ cái hiện tạm khi ảnh đang tải
            const probe = new Image();
            probe.onload = function () {
                if (el.dataset.avatarWant !== safe) return;   // đã có yêu cầu ảnh khác sau đó
                el.style.backgroundImage = 'url("' + safe.replace(/["\\\r\n]/g, '') + '")';
                el.style.backgroundSize = 'cover';
                el.style.backgroundPosition = 'center';
                el.dataset.avatarApplied = safe;
                el.textContent = '';
            };
            probe.onerror = function () {
                if (el.dataset.avatarWant !== safe) return;
                el.dataset.avatarApplied = '';
                el.style.backgroundImage = '';
                el.textContent = letters;
            };
            probe.src = safe;
        }

        // Helper: badge loại bài
        function badgeHtml(type) {
            const map = {
                recipe: ['badge-recipe', '🍳 Công thức'],
                review: ['badge-review', '⭐ Review quán'],
                photo: ['badge-recipe', '📸 Ảnh'],
                video: ['badge-video', '🎥 Video'],
                location: ['badge-location', '📍 Địa điểm'],
            };
            const [cls, label] = map[type] || ['badge-recipe', escapeHtml(type || 'bài viết')];
            return `<span class="post-badge ${cls}">${label}</span>`;
        }

        // Helper: thời gian tương đối
        function timeAgo(isoStr) {
            if (!isoStr) return '';
            const diff = Date.now() - new Date(isoStr).getTime();
            const m = Math.floor(diff / 60000);
            if (m < 1) return 'vừa xong';
            if (m < 60) return m + ' phút trước';
            const h = Math.floor(m / 60);
            if (h < 24) return h + ' giờ trước';
            const d = Math.floor(h / 24);
            if (d < 7) return d + ' ngày trước';
            return new Date(isoStr).toLocaleDateString('vi-VN');
        }

        function initials(str) {
            const text = String(str == null ? '' : str).trim();
            if (!text) return 'U';
            const words = text.split(/\s+/).filter(Boolean);
            // Một từ (ví dụ username realadmin) dùng đúng một chữ cái đầu.
            if (words.length === 1) return words[0].charAt(0).toLocaleUpperCase('vi-VN') || 'U';
            return words.slice(0, 2).map(w => w.charAt(0)).join('').toLocaleUpperCase('vi-VN') || 'U';
        }

        // ── Định dạng số: 1200 → 1.2k ────────────────────────────────
        function fmtNum(n) {
            if (n === undefined || n === null) return '0';
            if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.0', '') + 'M';
            if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'k';
            return String(n);
        }

        // ── Định dạng ngày tham gia ───────────────────────────────────
        function fmtJoinDate(iso) {
            if (!iso) return '';
            const d = new Date(iso);
            const months = ['tháng 1', 'tháng 2', 'tháng 3', 'tháng 4', 'tháng 5', 'tháng 6',
                'tháng 7', 'tháng 8', 'tháng 9', 'tháng 10', 'tháng 11', 'tháng 12'];
            return 'Tham gia ' + months[d.getMonth()] + '/' + d.getFullYear();
        }


        // ── ĐĂNG BÀI (recipe / photo / location) ─────────────────────
        function readFileAsBase64(input) {
            const file = input?.files?.[0];
            if (!file) return Promise.resolve(null);
            return new Promise(resolve => {
                const r = new FileReader();
                r.onload = e => resolve({ base64: e.target.result.split(',')[1], type: file.type, name: file.name });
                r.readAsDataURL(file);
            });
        }
