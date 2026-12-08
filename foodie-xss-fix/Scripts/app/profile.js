// FoodThread – Scripts/app/profile.js
// Trang hồ sơ, lưới bài đăng, sửa hồ sơ, bài đã lưu, repost.
// Phụ thuộc: API_BASE, Auth, utils.js, openPostById (post-modal.js).

        // ── Render profile page với data ──────────────────────────────
        function renderProfile(p) {
            // Ưu tiên override cục bộ (chỉnh sửa offline)
            const nameOverride = localStorage.getItem('ft_name_override');
            const bioOverride = localStorage.getItem('ft_bio_override');
            const displayName = nameOverride || p.FullName || p.fullName || p.Username || p.username || '—';
            const bio = bioOverride || p.Bio || p.bio || '';

            const bigAv = document.getElementById('profile-big-avatar');
            if (p.AvatarUrl && setBackgroundImage(bigAv, p.AvatarUrl)) {
                bigAv.style.backgroundSize = 'cover';
                bigAv.textContent = '';
            } else {
                bigAv.style.backgroundImage = '';
                bigAv.textContent = initials(displayName);
            }

            document.getElementById('profile-name').textContent = displayName;
            document.getElementById('profile-handle').textContent =
                '@' + (p.Username || p.username || '—') + ' · ' + fmtJoinDate(p.CreatedAt || p.createdAt);

            const bioEl = document.getElementById('profile-bio');
            if (bio) {
                bioEl.textContent = bio;
                bioEl.style.fontStyle = 'normal';
                bioEl.style.color = 'var(--ink2)';
            } else {
                bioEl.textContent = 'Chưa có giới thiệu.';
                bioEl.style.fontStyle = 'italic';
                bioEl.style.color = 'var(--ink3)';
            }

            document.getElementById('stat-posts').textContent = fmtNum(p.PostsCount || p.postsCount || 0);
            document.getElementById('stat-followers').textContent = fmtNum(p.FollowersCount || p.followersCount || 0);
            document.getElementById('stat-following').textContent = fmtNum(p.FollowingCount || p.followingCount || 0);
        }

        // ── Lấy profile đầy đủ từ API ─────────────────────────────────
        async function fetchAndRenderProfile() {
            if (!Auth.isLoggedIn()) return;
            try {
                const res = await fetch(API_BASE + '/api/users/profile', {
                    headers: Auth.authHeaders()
                });
                if (res.ok) {
                    const p = await res.json();
                    Auth.saveProfile(p);
                    renderProfile(p);
                }
            } catch (e) {
                // Nếu mất mạng, vẫn render từ cache
                const cached = Auth.getProfile();
                if (cached) renderProfile(cached);
                else {
                    const u = Auth.getUser();
                    if (u) renderProfile({
                        Username: u.Username || u.username,
                        FullName: u.FullName || u.fullName
                    });
                }
            }
        }

        // ── Render lưới bài đăng profile ──────────────────────────────
        const POST_EMOJI_MAP = { recipe: '📋', review: '⭐', photo: '📸', video: '🎥', location: '📍' };
        const POST_IMG_CLASS = ['img-warm', 'img-red', 'img-green', 'img-blue', 'img-purple', 'img-yellow'];

        function renderPostsGrid(posts) {
            const grid = document.getElementById('profile-posts-grid');
            if (!posts || posts.length === 0) {
                grid.innerHTML = `<div style="grid-column:1/-1;padding:40px;text-align:center;color:var(--ink3);font-size:14px;">
                    <div style="font-size:40px;margin-bottom:12px;">🍽️</div>
                    Chưa có bài đăng nào. Hãy chia sẻ điều gì đó!
                </div>`;
                return;
            }
            setHtml(grid, html`${posts.map((p, i) => {
                const imgCls = POST_IMG_CLASS[i % POST_IMG_CLASS.length];
                const postType = p.type || p.PostType || 'photo';
                const emoji = Object.prototype.hasOwnProperty.call(POST_EMOJI_MAP, postType) ? POST_EMOJI_MAP[postType] : '🍴';
                const firstImg = safeImageUrl(p.images && p.images[0] ? p.images[0].url : null);
                const postId = toId(p.id || p.PostId);
                const thumb = firstImg
                    ? html`<img src="${firstImg}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`
                    : html`<span style="font-size:28px;">${emoji}</span>`;
                return html`<div class="profile-post-thumb ${firstImg ? '' : imgCls}" 
                             style="cursor:pointer;display:flex;align-items:center;justify-content:center;overflow:hidden;"
                             data-action="open-post" data-id="${postId}">${thumb}</div>`;
            })}`);
        }

        let _currentPostFilter = 'all';
        async function loadProfilePosts(filter) {
            _currentPostFilter = filter || 'all';
            // Cập nhật tab active
            document.querySelectorAll('.profile-tab').forEach((t, i) => {
                const maps = ['all', 'recipe', 'review', 'location'];
                t.classList.toggle('active', maps[i] === _currentPostFilter);
            });

            const grid = document.getElementById('profile-posts-grid');
            const u = Auth.getUser();
            if (!u) return;
            grid.innerHTML = `<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>`;

            try {
                const userId = u.userId || u.UserId;
                const res = await fetch(API_BASE + '/api/posts/user/' + userId, {
                    headers: Auth.authHeaders()
                });
                if (res.ok) {
                    const json = await res.json();
                    let posts = json.data || json;
                    if (filter && filter !== 'all') {
                        posts = posts.filter(p => (p.type || p.PostType) === filter);
                    }
                    renderPostsGrid(posts);
                } else {
                    grid.innerHTML = `<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);">Không thể tải bài viết.</div>`;
                }
            } catch {
                grid.innerHTML = `<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);">Lỗi kết nối. Kiểm tra server.</div>`;
            }
        }

        // ═══════════════════════════════════════════════════════════
        //  EDIT PROFILE MODAL
        // ═══════════════════════════════════════════════════════════
        function openEditProfileModal() {
            const u = Auth.getUser();
            const p = Auth.getProfile();
            const nameOverride = localStorage.getItem('ft_name_override');
            const bioOverride = localStorage.getItem('ft_bio_override');
            document.getElementById('edit-fullname').value = nameOverride || (p && (p.FullName || p.fullName)) || (u && (u.FullName || u.fullName)) || '';
            document.getElementById('edit-bio').value = bioOverride || (p && (p.Bio || p.bio)) || '';
            const msgEl = document.getElementById('edit-msg');
            msgEl.className = 'auth-msg'; msgEl.textContent = '';
            document.getElementById('edit-profile-modal').classList.add('open');
            document.body.style.overflow = 'hidden';
        }

        function closeEditProfileModal(e) {
            if (!e || e.target === document.getElementById('edit-profile-modal')) {
                document.getElementById('edit-profile-modal').classList.remove('open');
                document.body.style.overflow = '';
            }
        }

        async function saveEditProfile() {
            const fullname = document.getElementById('edit-fullname').value.trim();
            const bio = document.getElementById('edit-bio').value.trim();
            const location = document.getElementById('edit-location')?.value.trim() || '';
            const msgEl = document.getElementById('edit-msg');

            if (!fullname) {
                msgEl.className = 'auth-msg error';
                msgEl.textContent = 'Tên không được để trống.';
                return;
            }

            try {
                const res = await fetch(API_BASE + '/api/users/profile', {
                    method: 'PUT',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({ fullName: fullname, bio, location })
                });

                if (res.ok) {
                    const profile = await res.json();
                    Auth.saveProfile(profile);
                    // Xóa override cũ
                    localStorage.removeItem('ft_name_override');
                    localStorage.removeItem('ft_bio_override');
                    renderProfile(profile);
                    applyAuthState();
                    msgEl.className = 'auth-msg success';
                    msgEl.textContent = '✅ Đã lưu hồ sơ!';
                    setTimeout(closeEditProfileModal, 900);
                } else {
                    const j = await res.json().catch(() => ({}));
                    msgEl.className = 'auth-msg error';
                    msgEl.textContent = j.error || 'Lưu thất bại.';
                }
            } catch (err) {
                msgEl.className = 'auth-msg error';
                msgEl.textContent = 'Lỗi kết nối: ' + err.message;
            }
        }
        async function loadSavedPosts() {
            const grid = document.getElementById('saved-grid-real');
            if (!grid) return;
            grid.innerHTML = `<div style="padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>`;
            try {
                const res = await fetch(`${API_BASE}/api/posts/saved`, { headers: Auth.authHeaders() });
                const json = await res.json();
                const posts = json.data || [];
                if (posts.length === 0) {
                    grid.innerHTML = `<div style="padding:60px;text-align:center;">
                        <div style="font-size:40px;margin-bottom:12px;">🔖</div>
                        <div style="font-size:16px;color:var(--ink3);">Chưa có bài viết nào được lưu.</div>
                    </div>`;
                } else {
                    setHtml(grid, html`${posts.map(p => renderPostCard(p))}`);
                }
            } catch (err) {
                setHtml(grid, html`<div style="padding:40px;text-align:center;color:var(--ink3);">Lỗi: ${err.message}</div>`);
            }
        }

        function switchProfileTab(el, filter) {
            document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('active'));
            el.classList.add('active');
            if (filter === 'repost') {
                loadProfileReposts();
            } else {
                loadProfilePosts(filter);
            }
        }

        async function loadProfileReposts() {
            const grid = document.getElementById('profile-posts-grid');
            if (!grid) return;
            grid.innerHTML = '<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>';
            try {
                const u = Auth.getUser();
                const userId = u.userId || u.UserId;
                const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
                const res = await fetch(API_BASE + '/api/posts/reposts/user/' + userId, { headers });
                const json = await res.json();
                const posts = json.data || [];
                if (posts.length === 0) {
                    grid.innerHTML = '<div style="grid-column:1/-1;padding:60px;text-align:center;">' +
                        '<div style="font-size:36px;margin-bottom:12px;">🔁</div>' +
                        '<div style="font-size:15px;color:var(--ink3);">Chưa có bài đăng lại nào.</div></div>';
                    return;
                }
                // Hiện dạng feed thay vì grid thumbnail
                grid.style.display = 'block';
                setHtml(grid, html`${posts.map(function (p) { return renderPostCard(p); })}`);
            } catch (err) {
                setHtml(grid, html`<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);">Lỗi: ${err.message}</div>`);
            }
        }
