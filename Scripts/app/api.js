// FoodThread – Scripts/app/api.js
// Hành động tương tác gọi API: follow / like / save / repost.
// Phụ thuộc: API_BASE, Auth, requireLogin, showAuthPopup.

        // ═══════════════════════════════════════════════════════════
        //  FOLLOW / LIKE / SAVE — kết nối API thực
        // ═══════════════════════════════════════════════════════════

        // Follow: cần userId của người được follow (gắn vào btn qua data-uid)
        async function followAction(btn, e) {
            e.stopPropagation();
            if (!Auth.isLoggedIn()) {
                showAuthPopup('Đăng nhập để theo dõi người dùng này');
                return;
            }
            const targetId = btn.dataset.uid;
            if (!targetId) {
                // UI-only toggle nếu chưa có targetId
                btn.classList.toggle('following');
                btn.textContent = btn.classList.contains('following') ? '✓ Đang theo dõi' : '+ Theo dõi';
                return;
            }
            btn.disabled = true;
            try {
                const res = await fetch(API_BASE + '/api/users/follow/' + targetId, {
                    method: 'POST', headers: Auth.authHeaders()
                });
                if (res.ok) {
                    const data = await res.json();
                    const nowFollowing = data.isFollowing !== undefined ? !!data.isFollowing : !!data.IsFollowing;
                    btn.classList.toggle('following', nowFollowing);
                    btn.textContent = nowFollowing ? '✓ Đang theo dõi' : '+ Theo dõi';
                }
            } catch {
                btn.classList.toggle('following');
                btn.textContent = btn.classList.contains('following') ? '✓ Đang theo dõi' : '+ Theo dõi';
            } finally { btn.disabled = false; }
        }

        // Like
        async function likeAction(btn, e) {
            e.stopPropagation();
            if (!Auth.isLoggedIn()) {
                showAuthPopup('Đăng nhập để thích bài viết này');
                return;
            }
            const postId = btn.dataset.pid;

            // Toggle optimistic
            btn.classList.toggle('liked');
            const isLiked = btn.classList.contains('liked');
            const svg = btn.querySelector('svg');
            if (svg) {
                svg.setAttribute('fill', isLiked ? 'currentColor' : 'none');
                svg.setAttribute('stroke', isLiked ? 'none' : 'currentColor');
            }

            // Cập nhật count optimistic
            const countSpan = btn.querySelector('.like-count');
            const rawCount = parseInt(btn.dataset.count || '0') || 0;
            const optimistic = isLiked ? rawCount + 1 : Math.max(0, rawCount - 1);
            btn.dataset.count = optimistic;
            if (countSpan) countSpan.textContent = fmtNum(optimistic);

            if (!postId) return;

            try {
                const res = await fetch(API_BASE + '/api/posts/' + postId + '/like', {
                    method: 'POST', headers: Auth.authHeaders()
                });
                if (res.ok) {
                    const data = await res.json();
                    // Đồng bộ với server
                    const serverCount = data.likesCount !== undefined ? data.likesCount : optimistic;
                    const serverLiked = data.isLiked !== undefined ? data.isLiked : isLiked;
                    btn.dataset.count = serverCount;
                    if (countSpan) countSpan.textContent = fmtNum(serverCount);
                    btn.classList.toggle('liked', serverLiked);
                    if (svg) {
                        svg.setAttribute('fill', serverLiked ? 'currentColor' : 'none');
                        svg.setAttribute('stroke', serverLiked ? 'none' : 'currentColor');
                    }
                } else {
                    // Revert nếu lỗi
                    btn.dataset.count = rawCount;
                    if (countSpan) countSpan.textContent = fmtNum(rawCount);
                    btn.classList.toggle('liked', !isLiked);
                    if (svg) {
                        svg.setAttribute('fill', !isLiked ? 'currentColor' : 'none');
                        svg.setAttribute('stroke', !isLiked ? 'none' : 'currentColor');
                    }
                }
            } catch {
                // Revert nếu mất mạng
                btn.dataset.count = rawCount;
                if (countSpan) countSpan.textContent = fmtNum(rawCount);
                btn.classList.toggle('liked', !isLiked);
                if (svg) {
                    svg.setAttribute('fill', !isLiked ? 'currentColor' : 'none');
                    svg.setAttribute('stroke', !isLiked ? 'none' : 'currentColor');
                }
            }
        }

        // Save
        async function saveAction(btn, e) {
            e.stopPropagation();
            if (!Auth.isLoggedIn()) {
                showAuthPopup('Đăng nhập để lưu bài viết này');
                return;
            }
            const postId = btn.dataset.pid;
            // Optimistic UI
            btn.classList.toggle('saved');
            const svg = btn.querySelector('svg');
            const isSaved = btn.classList.contains('saved');
            svg.setAttribute('fill', isSaved ? 'currentColor' : 'none');
            svg.setAttribute('stroke', isSaved ? 'none' : 'currentColor');

            if (postId) {
                try {
                    await fetch(API_BASE + '/api/posts/' + postId + '/save', {
                        method: 'POST', headers: Auth.authHeaders()
                    });
                } catch { /* giữ optimistic */ }
                if (typeof onSavedToggled === 'function') onSavedToggled(postId, isSaved);
            }
        }

        // ── REPOST ────────────────────────────────────────────────
        async function repostAction(btn, e) {
            e.stopPropagation();
            if (!Auth.isLoggedIn()) { openAuthModal('login'); return; }
            const postId = btn.dataset.pid;
            try {
                const res = await fetch(API_BASE + '/api/posts/' + postId + '/repost', {
                    method: 'POST',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({ comment: null })
                });
                const json = await res.json();
                if (json.isReposted) {
                    btn.classList.add('reposted');
                    btn.innerHTML = btn.innerHTML.replace('Đăng lại', 'Đã đăng lại');
                } else {
                    btn.classList.remove('reposted');
                    btn.innerHTML = btn.innerHTML.replace('Đã đăng lại', 'Đăng lại');
                }
            } catch (err) { console.error('Repost error:', err); }
        }
