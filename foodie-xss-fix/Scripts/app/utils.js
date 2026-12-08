// FoodThread – Scripts/app/utils.js
// Tiện ích dùng chung + điều hướng trang (showPage/closeModal).
// Phụ thuộc lúc gọi: Auth (auth.js), loadFeed (feed.js), fetchAndRenderProfile/loadProfilePosts/loadSavedPosts (profile.js), selectType (write.js), adminSwitchTab (admin.js).

        

        // ═══════════════════════════════════════════════════════════
        //  AN TOÀN HTML (chống XSS)
        //  Quy tắc bắt buộc cho mọi dữ liệu từ API / người dùng:
        //   1) Chỉ là chữ            → element.textContent
        //   2) Cần markup            → template tag html`...` (tự escape mọi ${...})
        //   3) Gán vào DOM           → setHtml(el, html`...`)  (KHÔNG gán chuỗi thô vào innerHTML)
        //   4) Luôn đặt giá trị trong dấu nháy kép:  attr="${x}"   (không bao giờ attr=${x})
        //   5) KHÔNG nội suy dữ liệu vào: <script>, <style>, thuộc tính on*, style="...",
        //      và href/src (src ảnh phải qua safeImageUrl(); href dựng từ hằng + encodeURIComponent)
        //   6) Hành động bấm nút → data-action + data-id (id ép số bằng toId) + registerActions()
        // ═══════════════════════════════════════════════════════════

        const _ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };

        // Escape & < > " ' ` — dùng cho cả nội dung phần tử lẫn giá trị thuộc tính có nháy kép/nháy đơn.
        function escapeHtml(value) {
            if (value === null || value === undefined) return '';
            return String(value).replace(/[&<>"'`]/g, ch => _ESC_MAP[ch]);
        }

        // Kết quả của html`...` / raw(): chuỗi HTML đã được coi là an toàn.
        class SafeHtml {
            constructor(s) { this.value = s; }
            toString() { return this.value; }
        }

        // Đánh dấu một chuỗi HTML TĨNH (do lập trình viên viết) là đã an toàn.
        // TUYỆT ĐỐI không đưa dữ liệu từ API/người dùng vào raw().
        function raw(s) { return new SafeHtml(String(s)); }

        function _htmlPart(v) {
            if (v instanceof SafeHtml) return v.value;          // html`` lồng nhau / raw()
            if (Array.isArray(v)) return v.map(_htmlPart).join('');
            if (v === null || v === undefined || v === false) return '';
            return escapeHtml(v);                               // mọi thứ còn lại → escape
        }

        // Tagged template: html`<b>${userInput}</b>` — phần chữ cố định giữ nguyên, mọi ${...} bị escape.
        function html(strings, ...values) {
            let out = strings[0];
            for (let i = 0; i < values.length; i++) out += _htmlPart(values[i]) + strings[i + 1];
            return new SafeHtml(out);
        }

        // Gán HTML vào phần tử. Nếu truyền chuỗi thô (không qua html``) thì nó bị escape → hiện ra như chữ, không thực thi.
        function setHtml(el, content) {
            el.innerHTML = (content instanceof SafeHtml) ? content.value : escapeHtml(content);
        }

        // Ép về id số nguyên dương; không hợp lệ → 0.
        function toId(v) {
            if (typeof v === 'string' && !/^\s*\d+\s*$/.test(v)) return 0;
            const n = Number(v);
            return Number.isSafeInteger(n) && n > 0 ? n : 0;
        }

        // Ép về số nguyên (dùng cho số đếm, kích thước); không hợp lệ → 0.
        function toInt(v) {
            const n = Number(v);
            return Number.isFinite(n) ? Math.trunc(n) : 0;
        }

        // URL ảnh: chỉ nhận đường dẫn /Uploads/... (cùng origin) hoặc https://...
        // Trả '' nếu không hợp lệ. Cấm khoảng trắng, ký tự điều khiển, nháy, ngoặc, <>, \ để không thoát khỏi
        // thuộc tính HTML hoặc url("...") của CSS.
        function safeImageUrl(url) {
            if (typeof url !== 'string') return '';
            const u = url.trim();
            if (!u || u.length > 2048) return '';
            if (/[\u0000-\u0020\u007f"'`()<>\\]/.test(u)) return '';
            try {
                if (u.startsWith('/Uploads/')) {
                    const p = new URL(u, location.origin);          // chuẩn hoá ../ và %2e%2e
                    return (p.origin === location.origin && p.pathname.startsWith('/Uploads/')) ? u : '';
                }
                if (u.startsWith('https://')) {
                    const p = new URL(u);
                    return (p.protocol === 'https:' && p.hostname) ? u : '';
                }
            } catch { /* URL sai định dạng */ }
            return '';
        }

        // Đặt ảnh nền bằng CSSOM (element.style), không ghép chuỗi vào thuộc tính style. Trả true nếu URL hợp lệ.
        function setBackgroundImage(el, url) {
            const safe = safeImageUrl(url);
            el.style.backgroundImage = safe ? 'url("' + safe + '")' : '';
            return !!safe;
        }

        // ── Event delegation: thay cho onclick="fn('...')" trong HTML sinh ra từ JS ──
        // Dùng:  <button data-action="like" data-id="${id}">   +   registerActions({ like: (el, e) => ... })
        const _actionHandlers = Object.create(null);
        function registerActions(map) { Object.assign(_actionHandlers, map); }
        document.addEventListener('click', function (e) {
            const el = (e.target instanceof Element) ? e.target.closest('[data-action]') : null;
            if (!el) return;
            const fn = _actionHandlers[el.dataset.action];
            if (typeof fn === 'function') fn(el, e);
        });

        // Ảnh avatar lỗi tải → thay bằng chữ cái đầu (thay cho onerror="..." inline). Sự kiện error không nổi bọt nên bắt ở capture.
        document.addEventListener('error', function (e) {
            const img = e.target;
            if (!(img instanceof HTMLImageElement) || !img.classList.contains('js-avatar-img')) return;
            const box = document.createElement('div');
            box.className = 'post-avatar av1';
            box.style.width = (toInt(img.dataset.size) || 40) + 'px';
            box.style.height = (toInt(img.dataset.size) || 40) + 'px';
            box.style.fontSize = (toInt(img.dataset.font) || 14) + 'px';
            box.textContent = img.dataset.initials || '?';
            img.replaceWith(box);
        }, true);

        function showPage(id) {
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
            if (id === 'profile' && Auth.isLoggedIn()) {
                fetchAndRenderProfile();
                loadProfilePosts('all');
            }
            if (id === 'saved' && Auth.isLoggedIn()) loadSavedPosts();
        }


        function closeModal(e) {
            if (!e || e.target === document.getElementById('modal')) {
                document.getElementById('modal').classList.remove('open');
                document.body.style.overflow = '';
            }
        }

        function setStar(n) {
            const stars = document.querySelectorAll('#star-picker span');
            stars.forEach((s, i) => { s.textContent = i < n ? '★' : '☆'; s.style.color = i < n ? '#F4A96A' : ''; });
        }

        // Helper: avatar initials hoặc ảnh thật. Trả về SafeHtml (dùng trong html`...` hoặc setHtml).
        function renderAvatarHtml(author, size = 40, fontSize = 14) {
            author = author || {};
            const px = toInt(size) || 40;
            const fpx = toInt(fontSize) || 14;
            const init = initials(author.name);
            const src = safeImageUrl(author.avatarUrl);
            if (src) {
                return html`<img class="js-avatar-img" src="${src}" data-size="${px}" data-font="${fpx}" data-initials="${init}" style="width:${px}px;height:${px}px;border-radius:50%;object-fit:cover;flex-shrink:0;" />`;
            }
            const colors = ['av1', 'av2', 'av3', 'av4', 'av5', 'av6'];
            const idx = toId(author.userId) % colors.length;
            return html`<div class="post-avatar ${colors[idx]}" style="width:${px}px;height:${px}px;font-size:${fpx}px;">${init}</div>`;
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
            const [cls, label] = Object.prototype.hasOwnProperty.call(map, type) ? map[type] : ['badge-recipe', type];
            return html`<span class="post-badge ${cls}">${label}</span>`;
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
            if (!str) return '?';
            return String(str).trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2);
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
