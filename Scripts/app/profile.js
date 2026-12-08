// FoodThread – Scripts/app/profile.js
// Trang hồ sơ, lưới bài đăng, sửa hồ sơ, bài đã lưu, repost.
// Phụ thuộc: API_BASE, Auth, utils.js, openPostById (post-modal.js).

        // ── Trạng thái xem hồ sơ ──────────────────────────────────────
        // _profileViewId = null  → đang xem hồ sơ của chính mình.
        // _profileViewId = <id>  → đang xem hồ sơ người khác (showProfile).
        let _profileViewId = null;
        let _pendingProfileId = null; // showProfile đặt, showPage('profile') nhận

        function isViewingOtherProfile() { return _profileViewId != null; }
        function viewedProfileUserId() {
            if (_profileViewId != null) return _profileViewId;
            const u = Auth.getUser();
            return u ? u.userId : null;
        }

        // Mở hồ sơ của người dùng bất kỳ (từ bình luận, bài viết, danh sách theo dõi…).
        function showProfile(userId) {
            const id = Number(userId) || 0;
            if (id <= 0) return;
            if (typeof closeFollowList === 'function') closeFollowList();
            if (typeof closeModal === 'function') closeModal();
            const me = Auth.getUser();
            _pendingProfileId = (me && Number(me.userId) === id) ? null : id;
            showPage('profile');
        }

        // Được showPage('profile') gọi: quyết định xem hồ sơ mình hay người khác.
        function enterProfilePage() {
            _profileViewId = _pendingProfileId;
            _pendingProfileId = null;
            const tabs = document.querySelectorAll('.profile-tab');
            tabs.forEach((t, i) => t.classList.toggle('active', i === 0));
            const grid = document.getElementById('profile-posts-grid');
            if (grid) grid.style.display = '';
            fetchAndRenderProfile();
            loadProfilePosts('all');
        }

        // Nút Theo dõi trên hồ sơ người khác: toggle rồi cập nhật lại số đếm.
        async function profileFollowToggle(btn, e) {
            await followAction(btn, e);
            fetchAndRenderProfile();
        }

        // ── Render profile page với data ──────────────────────────────
        function renderProfile(p) {
            const other = isViewingOtherProfile();
            // Ưu tiên override cục bộ (chỉnh sửa offline) — chỉ áp dụng cho hồ sơ của mình
            const nameOverride = other ? null : localStorage.getItem('ft_name_override');
            const bioOverride = other ? null : localStorage.getItem('ft_bio_override');
            const displayName = nameOverride || p.fullName || p.username || '—';
            const bio = bioOverride || p.bio || '';

            const bigAv = document.getElementById('profile-big-avatar');
            if (bigAv.dataset.uid !== String(p.userId || '')) {
                // Đổi sang hồ sơ người khác: bỏ ảnh của người trước để không hiện nhầm khi ảnh mới đang tải.
                bigAv.dataset.uid = String(p.userId || '');
                bigAv.dataset.avatarApplied = '';
                bigAv.style.backgroundImage = '';
            }
            applyAvatarToElement(bigAv, p.avatarUrl, initials(displayName));
            // Bấm ảnh đại diện / ảnh bìa để xem lớn (profile-card.js xử lý click) – có ảnh mới bấm được.
            const viewAvatar = safeImageUrl(p.avatarUrl);
            if (viewAvatar) bigAv.dataset.viewUrl = viewAvatar; else bigAv.removeAttribute('data-view-url');

            // Ảnh bìa: không có thì giữ nền gradient mặc định của CSS.
            const coverEl = document.getElementById('profile-cover-bg');
            if (coverEl) {
                const coverUrl = safeImageUrl(p.coverUrl);
                coverEl.style.backgroundImage = coverUrl ? `url("${coverUrl.replace(/["\\\r\n]/g, '')}")` : '';
                if (coverUrl) coverEl.dataset.viewUrl = coverUrl; else coverEl.removeAttribute('data-view-url');
            }

            document.getElementById('profile-name').textContent = displayName;
            document.getElementById('profile-handle').textContent =
                '@' + (p.username || '—') + ' · ' + fmtJoinDate(p.createdAt);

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

            const editBtn = document.querySelector('#page-profile .profile-edit-btn');
            const followBtn = document.getElementById('profile-follow-btn');
            if (editBtn) editBtn.style.display = other ? 'none' : '';
            if (followBtn) {
                followBtn.style.display = other ? '' : 'none';
                if (other) {
                    followBtn.dataset.uid = p.userId;
                    followBtn.classList.toggle('following', !!p.isFollowing);
                    followBtn.textContent = p.isFollowing ? '✓ Đang theo dõi' : '+ Theo dõi';
                }
            }

            document.getElementById('stat-posts').textContent = fmtNum(p.postsCount || 0);
            document.getElementById('stat-followers').textContent = fmtNum(p.followersCount || 0);
            document.getElementById('stat-following').textContent = fmtNum(p.followingCount || 0);
        }

        function renderProfileError(msg) {
            document.getElementById('profile-name').textContent = '—';
            document.getElementById('profile-handle').textContent = msg;
            document.getElementById('profile-bio').textContent = '';
            const followBtn = document.getElementById('profile-follow-btn');
            if (followBtn) followBtn.style.display = 'none';
        }

        // ── Lấy profile đầy đủ từ API ─────────────────────────────────
        async function fetchAndRenderProfile() {
            if (isViewingOtherProfile()) {
                const viewId = _profileViewId;
                try {
                    const res = await fetch(API_BASE + '/api/users/profile/' + viewId, { headers: Auth.authHeaders() });
                    if (viewId !== _profileViewId) return; // đã chuyển sang hồ sơ khác
                    if (res.ok) renderProfile(await res.json());
                    else renderProfileError(res.status === 404 ? 'Người dùng không tồn tại.' : 'Không thể tải hồ sơ.');
                } catch (e) {
                    if (viewId === _profileViewId) renderProfileError('Lỗi kết nối. Kiểm tra server.');
                }
                return;
            }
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
                        username: u.username,
                        fullName: u.fullName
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
                    ${isViewingOtherProfile() ? 'Người dùng này chưa có bài đăng nào.' : 'Chưa có bài đăng nào. Hãy chia sẻ điều gì đó!'}
                </div>`;
                return;
            }
            grid.innerHTML = posts.map((p, i) => {
                const imgCls = POST_IMG_CLASS[i % POST_IMG_CLASS.length];
                const postType = p.type || 'photo';
                const emoji = POST_EMOJI_MAP[postType] || '🍴';
                const firstImg = p.images && p.images.length > 0 ? p.images[0].url : null;
                const postId = p.id || 0;
                const thumb = firstImg
                    ? `<img src="${firstImg}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`
                    : `<span style="font-size:28px;">${emoji}</span>`;
                return `<div class="profile-post-thumb ${firstImg ? '' : imgCls}" 
                             style="cursor:pointer;display:flex;align-items:center;justify-content:center;overflow:hidden;"
                             onclick="openPostModal(${postId})">${thumb}</div>`;
            }).join('');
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
            const userId = viewedProfileUserId();
            if (!userId) return;
            grid.style.display = '';
            grid.innerHTML = `<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>`;

            try {
                const res = await fetch(API_BASE + '/api/posts/user/' + userId, {
                    headers: Auth.authHeaders()
                });
                if (userId !== viewedProfileUserId()) return; // người dùng đã chuyển hồ sơ
                if (res.ok) {
                    const json = await res.json();
                    let posts = json.data || json;
                    if (filter && filter !== 'all') {
                        posts = posts.filter(p => (p.type) === filter);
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
            document.getElementById('edit-fullname').value = nameOverride || (p && (p.fullName)) || (u && u.fullName) || '';
            document.getElementById('edit-bio').value = bioOverride || (p && (p.bio)) || '';
            const msgEl = document.getElementById('edit-msg');
            msgEl.className = 'auth-msg'; msgEl.textContent = '';
            updateEditMediaPreview();
            document.getElementById('edit-profile-modal').classList.add('open');
            document.body.style.overflow = 'hidden';
        }

        function closeEditProfileModal(e) {
            if (!e || e.target === document.getElementById('edit-profile-modal')) {
                document.getElementById('edit-profile-modal').classList.remove('open');
                document.body.style.overflow = '';
                // Vừa đổi ảnh đại diện: tải lại bảng tin để các bài/bình luận của mình hiện ảnh mới.
                if (_profileImageChanged) {
                    _profileImageChanged = false;
                    if (typeof loadFeed === 'function') loadFeed(_currentFeedType);
                }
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
                    Auth.setAvatarUrl(profile.avatarUrl || '');
                    if (typeof clearProfileCardCache === 'function') clearProfileCardCache();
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

        // ═══════════════════════════════════════════════════════════
        //  ĐỒNG BỘ HỒ SƠ CỦA MÌNH
        // ═══════════════════════════════════════════════════════════
        // Lấy hồ sơ của chính mình từ máy chủ (ảnh đại diện/ảnh bìa có thể đã đổi ở nơi khác).
        async function syncMyProfile() {
            if (!Auth.isLoggedIn()) return;
            try {
                const res = await fetch(API_BASE + '/api/users/profile', { headers: Auth.authHeaders() });
                if (!res.ok) return;
                const p = await res.json();
                Auth.saveProfile(p);
                Auth.setAvatarUrl(p.avatarUrl || '');
                updateMyAvatarUi();
                if (!isViewingOtherProfile()) renderProfile(p);
            } catch (e) { /* mất mạng: giữ dữ liệu cache */ }
        }

        // ═══════════════════════════════════════════════════════════
        //  ẢNH ĐẠI DIỆN & ẢNH BÌA
        //  Chọn ảnh → trình duyệt cắt giữa đúng tỉ lệ khung và nén JPEG → POST base64 lên
        //  /api/users/profile/avatar | /cover. Tải lên ngay khi chọn (không cần bấm "Lưu thay đổi").
        // ═══════════════════════════════════════════════════════════
        const PROFILE_IMAGE_SPEC = {
            avatar: { width: 512, height: 512, quality: 0.9, endpoint: '/api/users/profile/avatar', label: 'ảnh đại diện', pickText: '📷 Đổi ảnh đại diện',
                      shape: 'circle', stageWidth: 320, cropTitle: 'Cắt ảnh đại diện', maxGifBytes: 3 * 1024 * 1024 },
            cover: { width: 1600, height: 500, quality: 0.85, endpoint: '/api/users/profile/cover', label: 'ảnh bìa', pickText: '📷 Đổi ảnh bìa',
                     shape: 'rect', stageWidth: 440, cropTitle: 'Cắt ảnh bìa', maxGifBytes: 5 * 1024 * 1024 }   // maxGifBytes khớp giới hạn của máy chủ
        };
        const PROFILE_IMAGE_MAX_SOURCE = 15 * 1024 * 1024;   // ảnh gốc tối đa 15MB (được nén lại trước khi gửi)
        const _profileImageBusy = { avatar: false, cover: false };
        let _profileImageChanged = false;

        function setEditMsg(text, type) {
            const el = document.getElementById('edit-msg');
            if (!el) return;
            el.className = 'auth-msg' + (type ? ' ' + type : '');
            el.textContent = text || '';
        }

        function profileImageErrorText(err, res) {
            if (res && res.status === 401) return 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.';
            if (err instanceof TypeError) return 'Lỗi kết nối. Kiểm tra server đang chạy chưa.';
            return (err && err.message) || 'Thao tác thất bại.';
        }

        // Cập nhật khung xem trước ảnh bìa / ảnh đại diện trong modal sửa hồ sơ.
        function updateEditMediaPreview() {
            const p = Auth.getProfile() || {};
            const u = Auth.getUser() || {};
            const avatarUrl = p.avatarUrl || u.avatarUrl || '';
            const coverUrl = safeImageUrl(p.coverUrl);
            const name = localStorage.getItem('ft_name_override') || p.fullName || u.fullName || u.username || '';

            const cover = document.getElementById('edit-cover-preview');
            if (cover) cover.style.backgroundImage = coverUrl ? `url("${coverUrl.replace(/["\\\r\n]/g, '')}")` : '';
            applyAvatarToElement(document.getElementById('edit-avatar-preview'), avatarUrl, initials(name));

            const rmCover = document.getElementById('edit-cover-remove');
            if (rmCover) rmCover.disabled = !coverUrl || _profileImageBusy.cover;
            const rmAvatar = document.getElementById('edit-avatar-remove');
            if (rmAvatar) rmAvatar.disabled = !safeImageUrl(avatarUrl) || _profileImageBusy.avatar;
        }

        function setProfileImageBusy(kind, busy) {
            const spec = PROFILE_IMAGE_SPEC[kind];
            const pick = document.getElementById('edit-' + kind + '-pick');
            const remove = document.getElementById('edit-' + kind + '-remove');
            if (pick) { pick.disabled = busy; pick.textContent = busy ? 'Đang xử lý…' : spec.pickText; }
            if (remove) remove.disabled = busy;
            if (!busy) updateEditMediaPreview();
        }

        // Đọc nguyên tệp → base64 (không kèm tiền tố data:). Dùng cho GIF để giữ hoạt ảnh.
        function readGifFileAsBase64(file) {
            return new Promise(function (resolve, reject) {
                const reader = new FileReader();
                reader.onload = function () { resolve(String(reader.result).split(',')[1] || ''); };
                reader.onerror = function () { reject(new Error('Không đọc được ảnh này. Hãy thử ảnh khác.')); };
                reader.readAsDataURL(file);
            });
        }

        // Áp dụng kết quả (url mới hoặc '' khi gỡ ảnh) lên toàn bộ giao diện của mình.
        function applyProfileImageChange(kind, url) {
            url = url || '';
            const p = Auth.getProfile();
            if (p) { p[kind === 'avatar' ? 'avatarUrl' : 'coverUrl'] = url; Auth.saveProfile(p); }
            if (kind === 'avatar') { Auth.setAvatarUrl(url); _profileImageChanged = true; }
            else if (!p) { syncMyProfile(); }
            const cur = Auth.getProfile();
            if (cur && !isViewingOtherProfile()) renderProfile(cur);
            updateMyAvatarUi();
            updateEditMediaPreview();
            if (typeof clearProfileCardCache === 'function') clearProfileCardCache();
        }

        async function onProfileImagePicked(kind, input) {
            const file = input.files && input.files[0];
            input.value = '';   // cho phép chọn lại đúng tệp đó lần sau
            const spec = PROFILE_IMAGE_SPEC[kind];
            if (!file || !spec || _profileImageBusy[kind]) return;

            if (!/^image\/(jpeg|png|webp|gif)$/i.test(file.type)) {
                setEditMsg('Chỉ chấp nhận ảnh JPG, PNG, WEBP hoặc GIF.', 'error');
                return;
            }
            const isGif = /^image\/gif$/i.test(file.type);
            if (isGif) {
                if (file.size > spec.maxGifBytes) {
                    setEditMsg('Ảnh GIF quá lớn (tối đa ' + Math.round(spec.maxGifBytes / 1048576) + 'MB). Hãy chọn GIF nhẹ hơn.', 'error');
                    return;
                }
            } else if (file.size > PROFILE_IMAGE_MAX_SOURCE) {
                setEditMsg('Ảnh quá lớn (tối đa 15MB). Hãy chọn ảnh nhỏ hơn.', 'error');
                return;
            }
            setEditMsg('', '');

            // Chuẩn bị dữ liệu gửi đi.
            //  • GIF: giữ nguyên tệp gốc để còn chuyển động (vẽ lại bằng canvas sẽ mất hoạt ảnh) → không cắt được,
            //    khung hiển thị tự căn giữa bằng CSS.
            //  • Ảnh khác: mở hộp thoại cắt, kết quả là JPEG đúng tỉ lệ khung.
            let payload;
            try {
                if (isGif) {
                    payload = { base64: await readGifFileAsBase64(file), mimeType: 'image/gif' };
                } else {
                    const cropped = await openImageCropper(file, {
                        shape: spec.shape, outWidth: spec.width, outHeight: spec.height,
                        stageWidth: spec.stageWidth, quality: spec.quality, title: spec.cropTitle
                    });
                    if (!cropped) return;   // người dùng bấm Hủy
                    payload = { base64: cropped, mimeType: 'image/jpeg' };
                }
            } catch (err) {
                setEditMsg(profileImageErrorText(err, null), 'error');
                return;
            }

            _profileImageBusy[kind] = true;
            setProfileImageBusy(kind, true);
            let res = null;
            try {
                res = await fetch(API_BASE + spec.endpoint, {
                    method: 'POST',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({ base64: payload.base64, mimeType: payload.mimeType, fileName: file.name })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || data.message || 'Tải ảnh thất bại.');
                applyProfileImageChange(kind, kind === 'avatar' ? data.avatarUrl : data.coverUrl);
                setEditMsg('✅ Đã cập nhật ' + spec.label + '.', 'success');
            } catch (err) {
                setEditMsg(profileImageErrorText(err, res), 'error');
            } finally {
                _profileImageBusy[kind] = false;
                setProfileImageBusy(kind, false);
            }
        }

        // Gỡ ảnh: ảnh đại diện quay về chữ cái đầu, ảnh bìa quay về nền gradient mặc định.
        async function removeProfileImage(kind) {
            const spec = PROFILE_IMAGE_SPEC[kind];
            if (!spec || _profileImageBusy[kind]) return;
            _profileImageBusy[kind] = true;
            setProfileImageBusy(kind, true);
            setEditMsg('', '');
            let res = null;
            try {
                res = await fetch(API_BASE + spec.endpoint, { method: 'DELETE', headers: Auth.authHeaders() });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || data.message || 'Gỡ ảnh thất bại.');
                applyProfileImageChange(kind, '');
                setEditMsg('✅ Đã gỡ ' + spec.label + '.', 'success');
            } catch (err) {
                setEditMsg(profileImageErrorText(err, res), 'error');
            } finally {
                _profileImageBusy[kind] = false;
                setProfileImageBusy(kind, false);
            }
        }

        // ═══════════════════════════════════════════════════════════
        //  TRANG "ĐÃ LƯU" – dữ liệu thật từ GET /api/posts/saved
        //  Tab lọc phía client theo post.type; số đếm tính từ dữ liệu trả về.
        //    all     : mọi bài đã lưu
        //    recipe  : type === 'recipe'
        //    place   : type === 'review' | 'location' (bài về quán ăn)
        //    article : các loại còn lại (photo, video, ...)
        // ═══════════════════════════════════════════════════════════
        let _savedPosts = [];
        let _savedFilter = 'all';
        const _savedUnsaved = new Set();   // bài vừa bỏ lưu ngay trên trang này (đã gọi API)

        function savedCategoryOf(post) {
            const t = post && post.type;
            if (t === 'recipe') return 'recipe';
            if (t === 'review' || t === 'location') return 'place';
            return 'article';
        }

        function savedActivePosts() {
            return _savedPosts.filter(p => !_savedUnsaved.has(String(p.id)));
        }

        function updateSavedTabCounts() {
            const posts = savedActivePosts();
            const counts = { all: posts.length, recipe: 0, place: 0, article: 0 };
            posts.forEach(p => { counts[savedCategoryOf(p)]++; });
            const labels = { all: 'Tất cả', recipe: 'Công thức', place: 'Quán ăn', article: 'Bài viết' };
            document.querySelectorAll('.saved-tabs .saved-tab[data-saved-filter]').forEach(tab => {
                const f = tab.dataset.savedFilter;
                tab.textContent = labels[f] + ' (' + (counts[f] || 0) + ')';
                tab.classList.toggle('active', f === _savedFilter);
            });
        }

        function renderSavedGrid() {
            const grid = document.getElementById('saved-grid-real');
            if (!grid) return;
            updateSavedTabCounts();
            const posts = savedActivePosts().filter(p => _savedFilter === 'all' || savedCategoryOf(p) === _savedFilter);
            if (posts.length === 0) {
                const emptyText = {
                    all: 'Bạn chưa lưu bài viết nào.',
                    recipe: 'Bạn chưa lưu công thức nào.',
                    place: 'Bạn chưa lưu quán ăn nào.',
                    article: 'Bạn chưa lưu bài viết nào khác.'
                }[_savedFilter] || 'Chưa có mục nào được lưu.';
                grid.innerHTML = '<div style="padding:60px;text-align:center;">' +
                    '<div style="font-size:40px;margin-bottom:12px;">🔖</div>' +
                    '<div style="font-size:16px;color:var(--ink3);">' + escapeHtml(emptyText) + '</div></div>';
                return;
            }
            grid.innerHTML = posts.map(p => renderPostCard(p)).join('');
        }

        function setSavedFilter(el, filter) {
            _savedFilter = filter;
            document.querySelectorAll('.saved-tabs .saved-tab').forEach(t => t.classList.remove('active'));
            if (el) el.classList.add('active');
            renderSavedGrid();
        }

        // Gọi từ saveAction (api.js) để số đếm khớp khi bỏ lưu/lưu lại ngay trên trang Đã lưu.
        function onSavedToggled(postId, isSaved) {
            const page = document.getElementById('page-saved');
            if (!page || !page.classList.contains('active')) return;
            if (isSaved) _savedUnsaved.delete(String(postId)); else _savedUnsaved.add(String(postId));
            updateSavedTabCounts();
        }

        async function loadSavedPosts() {
            const grid = document.getElementById('saved-grid-real');
            if (!grid) return;
            grid.innerHTML = `<div style="padding:32px;text-align:center;color:var(--ink3);">Đang tải…</div>`;
            try {
                const res = await fetch(`${API_BASE}/api/posts/saved`, { headers: Auth.authHeaders() });
                if (res.status === 401) {
                    // Token trong localStorage đã hết hạn/không còn hợp lệ (JWT sống 24h): xoá phiên cũ và yêu cầu đăng nhập lại.
                    _savedPosts = [];
                    _savedUnsaved.clear();
                    updateSavedTabCounts();
                    Auth.clear();
                    if (typeof applyAuthState === 'function') applyAuthState();
                    grid.innerHTML = '<div style="padding:60px;text-align:center;">' +
                        '<div style="font-size:40px;margin-bottom:12px;">🔒</div>' +
                        '<div style="font-size:16px;color:var(--ink3);margin-bottom:14px;">Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại để xem mục Đã lưu.</div>' +
                        '<button type="button" onclick="_pendingPage=\'saved\';openAuthModal(\'login\')" style="padding:9px 22px;background:var(--orange);color:white;border:none;border-radius:20px;font-family:var(--sans);font-size:13px;cursor:pointer;">Đăng nhập</button></div>';
                    return;
                }
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const json = await res.json();
                _savedPosts = Array.isArray(json.data) ? json.data : [];
                _savedUnsaved.clear();
                renderSavedGrid();
            } catch (err) {
                grid.innerHTML = `<div style="padding:40px;text-align:center;color:var(--ink3);">Lỗi: ${escapeHtml(err.message)}</div>`;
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
                const userId = viewedProfileUserId();
                const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
                const res = await fetch(API_BASE + '/api/posts/reposts/user/' + userId, { headers });
                const json = await res.json();
                const posts = json.data || [];
                if (posts.length === 0) {
                    grid.innerHTML = '<div style="grid-column:1/-1;padding:60px;text-align:center;">' +
                        '<div style="font-size:36px;margin-bottom:12px;">🔁</div>' +
                        '<div style="font-size:15px;color:var(--ink3);">' + (isViewingOtherProfile() ? 'Người dùng này chưa đăng lại bài nào.' : 'Chưa có bài đăng lại nào.') + '</div></div>';
                    return;
                }
                // Hiện dạng feed thay vì grid thumbnail
                grid.style.display = 'block';
                grid.innerHTML = posts.map(function (p) { return renderPostCard(p); }).join('');
            } catch (err) {
                grid.innerHTML = '<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--ink3);">Lỗi: ' + err.message + '</div>';
            }
        }

        // ═══════════════════════════════════════════════════════════
        //  DANH SÁCH NGƯỜI THEO DÕI / ĐANG THEO DÕI
        //  GET /api/users/{id}/followers  và  /api/users/{id}/following
        // ═══════════════════════════════════════════════════════════
        let _followListKind = 'followers';

        function _ensureFollowListModal() {
            let el = document.getElementById('follow-list-modal');
            if (el) return el;
            el = document.createElement('div');
            el.id = 'follow-list-modal';
            el.className = 'follow-list-overlay';
            el.setAttribute('role', 'dialog');
            el.setAttribute('aria-modal', 'true');
            el.innerHTML =
                '<div class="follow-list-box">' +
                    '<div class="follow-list-head">' +
                        '<div class="follow-list-tabs">' +
                            '<button type="button" class="follow-list-tab" data-kind="followers">Người theo dõi</button>' +
                            '<button type="button" class="follow-list-tab" data-kind="following">Đang theo dõi</button>' +
                        '</div>' +
                        '<button type="button" class="follow-list-close" aria-label="Đóng">✕</button>' +
                    '</div>' +
                    '<div class="follow-list-body" id="follow-list-body"></div>' +
                '</div>';
            el.addEventListener('click', function (e) { if (e.target === el) closeFollowList(); });
            el.querySelector('.follow-list-close').addEventListener('click', closeFollowList);
            el.querySelectorAll('.follow-list-tab').forEach(function (t) {
                t.addEventListener('click', function () { loadFollowList(t.dataset.kind); });
            });
            document.body.appendChild(el);
            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape') closeFollowList();
            });
            return el;
        }

        function openFollowList(kind) {
            if (!isViewingOtherProfile() && !Auth.isLoggedIn()) { showAuthPopup('Đăng nhập để xem danh sách'); return; }
            const el = _ensureFollowListModal();
            el.classList.add('open');
            document.body.style.overflow = 'hidden';
            loadFollowList(kind);
        }

        function closeFollowList() {
            const el = document.getElementById('follow-list-modal');
            if (!el || !el.classList.contains('open')) return;
            el.classList.remove('open');
            document.body.style.overflow = '';
            fetchAndRenderProfile(); // cập nhật lại số đếm sau khi theo dõi/bỏ theo dõi
        }

        async function loadFollowList(kind) {
            _followListKind = kind === 'following' ? 'following' : 'followers';
            const el = _ensureFollowListModal();
            el.querySelectorAll('.follow-list-tab').forEach(function (t) {
                t.classList.toggle('active', t.dataset.kind === _followListKind);
            });
            const body = document.getElementById('follow-list-body');
            const ownerId = viewedProfileUserId();
            if (!ownerId) { body.innerHTML = '<div class="follow-list-state">Vui lòng đăng nhập lại.</div>'; return; }

            const reqKind = _followListKind;
            body.innerHTML = '<div class="follow-list-state">Đang tải…</div>';
            try {
                const res = await fetch(API_BASE + '/api/users/' + ownerId + '/' + reqKind, { headers: Auth.authHeaders() });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const json = await res.json();
                if (reqKind !== _followListKind) return; // người dùng đã chuyển tab khác
                const list = json.data || json.Data || [];
                if (list.length === 0) {
                    const other = isViewingOtherProfile();
                    body.innerHTML = '<div class="follow-list-state">' + (reqKind === 'followers'
                        ? (other ? 'Chưa có ai theo dõi người dùng này.' : 'Chưa có ai theo dõi bạn.')
                        : (other ? 'Người dùng này chưa theo dõi ai.' : 'Bạn chưa theo dõi ai.')) + '</div>';
                    return;
                }
                body.innerHTML = list.map(_renderFollowItem).join('');
            } catch (err) {
                if (reqKind !== _followListKind) return;
                body.innerHTML = '<div class="follow-list-state">Không thể tải danh sách.<br>' +
                    '<button type="button" onclick="loadFollowList(\'' + reqKind + '\')">Thử lại</button></div>';
            }
        }

        function _renderFollowItem(p) {
            const name = p.fullName || p.username || 'Người dùng';
            const avatar = renderAvatarHtml({ userId: p.userId, name: name, avatarUrl: p.avatarUrl }, 44, 15);
            const isMe = !!p.isMe;
            const btn = isMe ? '' :
                '<button type="button" class="follow-btn ' + (p.isFollowing ? 'following' : '') + '" data-uid="' + Number(p.userId) +
                '" onclick="followAction(this,event)">' + (p.isFollowing ? '✓ Đang theo dõi' : '+ Theo dõi') + '</button>';
            const go = 'showProfile(' + Number(p.userId) + ')';
            return '<div class="follow-item">' +
                '<span class="follow-item-link" onclick="' + go + '">' + avatar + '</span>' +
                '<div class="follow-item-info follow-item-link" onclick="' + go + '">' +
                    '<div class="follow-item-name">' + escapeHtml(name) + '</div>' +
                    '<div class="follow-item-sub">@' + escapeHtml(p.username || '') + '</div>' +
                '</div>' + btn + '</div>';
        }
