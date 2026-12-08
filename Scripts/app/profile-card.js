// Foodie – Scripts/app/profile-card.js
// 1) Bấm vào vòng tròn avatar (bảng tin, bài viết, bình luận...) → popup ngay trên avatar:
//    ảnh bìa, ảnh đại diện, tên, ghi chú (giới thiệu), số theo dõi, nút Theo dõi / Xem trang cá nhân.
// 2) Bấm ảnh đại diện / ảnh bìa (trên trang cá nhân hoặc trong popup) → xem ảnh lớn.
// Phụ thuộc: API_BASE, Auth, safeImageUrl/applyAvatarToElement/initials/fmtNum (utils.js),
//            followAction (api.js), showProfile (profile.js), openImageViewer (restaurants.js).
// Mọi avatar do renderAvatarHtml() tạo ra có thuộc tính data-avatar-uid.

(function () {
    'use strict';

    const CARD_W = 300;
    const CACHE_MS = 60 * 1000;
    const cache = new Map();      // userId → { at, data }
    let card = null;              // phần tử popup đang mở
    let anchor = null;            // avatar được bấm
    let openUid = 0;
    let reqId = 0;                // bỏ qua phản hồi cũ khi popup đã đóng / đổi người

    function div(cls, text) {
        const el = document.createElement('div');
        if (cls) el.className = cls;
        if (text != null) el.textContent = text;
        return el;
    }

    function cssUrl(url) {
        return 'url("' + String(url).replace(/["\\\r\n]/g, '') + '")';
    }

    function viewImage(url) {
        if (url && typeof window.openImageViewer === 'function') window.openImageViewer([url], 0);
    }

    // ── Đóng / vị trí ────────────────────────────────────────────
    function closeProfileCard() {
        if (card) card.remove();
        card = null;
        anchor = null;
        openUid = 0;
        reqId++;
    }

    // Đặt popup ngay phía trên avatar; thiếu chỗ thì đặt phía dưới. Mũi tên luôn chỉ vào avatar.
    function position() {
        if (!card || !anchor || !document.body.contains(anchor)) { closeProfileCard(); return; }
        const r = anchor.getBoundingClientRect();
        const vw = document.documentElement.clientWidth;
        const vh = window.innerHeight;
        if (r.bottom < 0 || r.top > vh) { closeProfileCard(); return; }   // avatar đã cuộn khỏi màn hình

        const w = Math.min(CARD_W, vw - 16);
        card.style.width = w + 'px';
        const h = card.offsetHeight;

        let left = r.left + r.width / 2 - w / 2;
        left = Math.max(8, Math.min(left, vw - w - 8));
        let top = r.top - h - 10;
        let below = false;
        if (top < 8) {
            below = true;
            top = r.bottom + 10;
            if (top + h > vh - 8) top = Math.max(8, vh - h - 8);
        }
        card.style.left = left + 'px';
        card.style.top = top + 'px';
        card.style.setProperty('--pc-arrow-x', Math.max(18, Math.min(w - 18, r.left + r.width / 2 - left)) + 'px');
        card.classList.toggle('pc-below', below);
    }

    // ── Hiển thị nội dung ────────────────────────────────────────
    function renderError(msg) {
        if (!card) return;
        card.innerHTML = '';
        const inner = div('pc-inner');
        inner.appendChild(div('pc-msg', msg));
        card.appendChild(inner);
        position();
    }

    function render(p) {
        if (!card) return;
        const me = Auth.getUser();
        const isMe = !!me && Number(me.userId) === Number(p.userId);
        const name = p.fullName || p.username || 'Người dùng';
        const avatarUrl = safeImageUrl(p.avatarUrl);
        const coverUrl = safeImageUrl(p.coverUrl);
        const bio = String(p.bio || '').trim();
        const uid = Number(p.userId) || openUid;

        const inner = div('pc-inner');

        const cover = div('pc-cover');
        if (coverUrl) {
            cover.style.backgroundImage = cssUrl(coverUrl);
            cover.classList.add('pc-viewable');
            cover.dataset.viewUrl = coverUrl;
            cover.title = 'Xem ảnh bìa';
        }
        inner.appendChild(cover);

        const body = div('pc-body');
        const avatar = div('pc-avatar');
        applyAvatarToElement(avatar, avatarUrl, initials(name));
        if (avatarUrl) {
            avatar.classList.add('pc-viewable');
            avatar.dataset.viewUrl = avatarUrl;
            avatar.title = 'Xem ảnh đại diện';
        }
        body.appendChild(avatar);

        body.appendChild(div('pc-name', name));
        body.appendChild(div('pc-handle', '@' + (p.username || '')));
        body.appendChild(div('pc-bio' + (bio ? '' : ' empty'), bio || 'Chưa có giới thiệu.'));

        const stats = div('pc-stats');
        [['Bài đăng', p.postsCount], ['Người theo dõi', p.followersCount], ['Đang theo dõi', p.followingCount]]
            .forEach(function (item) {
                const stat = div('pc-stat');
                const num = document.createElement('b');
                num.textContent = fmtNum(Number(item[1]) || 0);
                stat.appendChild(num);
                stat.appendChild(document.createTextNode(' ' + item[0]));
                stats.appendChild(stat);
            });
        body.appendChild(stats);

        const actions = div('pc-actions');
        if (!isMe) {
            const followBtn = document.createElement('button');
            followBtn.type = 'button';
            followBtn.className = 'follow-btn pc-follow' + (p.isFollowing ? ' following' : '');
            followBtn.dataset.uid = String(uid);
            followBtn.textContent = p.isFollowing ? '✓ Đang theo dõi' : '+ Theo dõi';
            followBtn.addEventListener('click', async function (ev) {
                await followAction(followBtn, ev);      // gọi API (hoặc nhắc đăng nhập)
                if (Auth.isLoggedIn()) { cache.delete(uid); load(uid); }   // cập nhật lại số người theo dõi
            });
            actions.appendChild(followBtn);
        }
        const viewBtn = document.createElement('button');
        viewBtn.type = 'button';
        viewBtn.className = 'pc-view-btn';
        viewBtn.textContent = isMe ? 'Trang cá nhân của bạn' : 'Xem trang cá nhân';
        viewBtn.addEventListener('click', function () {
            closeProfileCard();
            if (typeof showProfile === 'function') showProfile(uid);
        });
        actions.appendChild(viewBtn);
        body.appendChild(actions);

        inner.appendChild(body);
        card.innerHTML = '';
        card.appendChild(inner);
        position();
    }

    // ── Tải dữ liệu (cache 60 giây) ──────────────────────────────
    async function load(uid) {
        const my = ++reqId;
        const hit = cache.get(uid);
        if (hit && Date.now() - hit.at < CACHE_MS) { render(hit.data); return; }
        try {
            const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
            const res = await fetch(API_BASE + '/api/users/profile/' + uid, { headers: headers });
            if (my !== reqId || !card) return;
            if (!res.ok) { renderError(res.status === 404 ? 'Người dùng không tồn tại.' : 'Không thể tải thông tin.'); return; }
            const data = await res.json();
            if (my !== reqId || !card) return;
            cache.set(uid, { at: Date.now(), data: data });
            render(data);
        } catch (e) {
            if (my === reqId && card) renderError('Lỗi kết nối. Kiểm tra server đang chạy chưa.');
        }
    }

    function openProfileCard(anchorEl, uid) {
        if (card && openUid === uid && anchor === anchorEl) { closeProfileCard(); return; }   // bấm lại = đóng
        closeProfileCard();
        anchor = anchorEl;
        openUid = uid;
        card = document.createElement('div');
        card.className = 'pc-card';
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-label', 'Thông tin người dùng');
        const inner = div('pc-inner');
        inner.appendChild(div('pc-msg', 'Đang tải…'));
        card.appendChild(inner);
        card.addEventListener('click', function (e) {
            const v = e.target.closest && e.target.closest('[data-view-url]');
            if (v) viewImage(v.dataset.viewUrl);
        });
        document.body.appendChild(card);
        position();
        load(uid);
    }

    // ── Sự kiện toàn cục ─────────────────────────────────────────
    // Chặn ở giai đoạn capture để thay hành vi cũ (bấm avatar là nhảy sang trang cá nhân / mở bài).
    document.addEventListener('click', function (e) {
        const t = e.target.closest && e.target.closest('[data-avatar-uid]');
        if (!t) return;
        const uid = Number(t.getAttribute('data-avatar-uid')) || 0;
        if (uid <= 0) return;
        e.preventDefault();
        e.stopPropagation();
        openProfileCard(t, uid);
    }, true);

    // Bấm ra ngoài popup (không phải một avatar khác) → đóng.
    document.addEventListener('mousedown', function (e) {
        if (!card || card.contains(e.target)) return;
        if (e.target.closest && e.target.closest('[data-avatar-uid]')) return;
        closeProfileCard();
    }, true);

    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !card) return;
        const lb = document.getElementById('rd-lightbox');
        if (lb && lb.classList.contains('open')) return;   // Esc đang dành cho trình xem ảnh
        closeProfileCard();
    }, true);

    let rafPending = false;
    function schedulePosition() {
        if (!card || rafPending) return;
        rafPending = true;
        requestAnimationFrame(function () { rafPending = false; position(); });
    }
    window.addEventListener('scroll', schedulePosition, true);
    window.addEventListener('resize', schedulePosition);

    // Trang cá nhân: bấm ảnh đại diện / ảnh bìa (nếu có ảnh) để xem lớn – tài khoản nào cũng xem được.
    document.addEventListener('click', function (e) {
        const t = e.target.closest && e.target.closest('#profile-big-avatar[data-view-url], #profile-cover-bg[data-view-url]');
        if (t) viewImage(t.dataset.viewUrl);
    });

    window.openProfileCard = openProfileCard;
    window.closeProfileCard = closeProfileCard;
    window.clearProfileCardCache = function () { cache.clear(); };
})();
