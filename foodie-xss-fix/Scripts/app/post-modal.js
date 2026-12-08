// FoodThread – Scripts/app/post-modal.js
// Modal chi tiết bài viết, bình luận, menu sửa/xóa bài.
// Phụ thuộc: API_BASE, Auth, utils.js, loadFeed (feed.js), loadProfilePosts (profile.js).

        // Mở modal bài viết – gọi API thực theo postId (số)
        async function openPostModal(postId) {
            postId = toId(postId);
            const modal = document.getElementById('modal');
            const body = document.getElementById('modal-body');
            body.innerHTML = `<div style="padding:40px;text-align:center;color:var(--ink3);">Đang tải…</div>`;
            modal.classList.add('open');
            document.body.style.overflow = 'hidden';

            try {
                const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
                const res = await fetch(`${API_BASE}/api/posts/${postId}`, { headers });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const json = await res.json();
                const post = json.data;
                const author = post.author || {};

                // Ảnh: chỉ hiển thị URL hợp lệ (/Uploads/... hoặc https://...)
                const modalImgs = (post.images || []).map(img => {
                    const src = safeImageUrl(img && img.url);
                    return src ? html`<img src="${src}" style="width:100%;max-height:420px;object-fit:cover;display:block;" />` : '';
                });

                setHtml(body, html`
            <div style="padding:8px 0 0;">
                <div class="post-header">
                    ${renderAvatarHtml(author)}
                    <div class="post-meta">
                        <div class="post-top">
                            <span class="post-name">${author.name || ''}</span>
                            <span class="post-handle">@${author.username || ''}</span>
                            <span class="post-time">· ${timeAgo(post.createdAt)}</span>
                            ${badgeHtml(post.type)}
                        </div>
                    </div>
                </div>
                ${post.title ? html`<p class="post-text" style="font-size:17px;"><strong>${post.title}</strong></p>` : ''}
                ${post.content ? html`<p class="post-text">${post.content}</p>` : ''}
                ${(post.images && post.images.length > 0) ? html`
                    <div style="margin:10px 0;border-radius:14px;overflow:hidden;">${modalImgs}</div>` : ''}
                ${post.type === 'recipe' && post.recipe ? renderRecipeInModal(post.recipe) : ''}
                ${post.location ? html`<a class="location-pill" href="https://maps.google.com/?q=${encodeURIComponent(post.location.name || '')}" target="_blank" rel="noopener noreferrer"><div class="location-icon">📍</div><div><div class="location-name">${post.location.name}</div><div class="location-addr">${post.location.address || ''}</div></div><span class="location-map-badge">Chỉ đường ↗</span></a>` : ''}
                <div id="modal-comments-section" style="border-top:1px solid var(--border);padding-top:14px;margin-top:4px;">
                    <div style="font-family:var(--serif);font-size:14px;font-weight:500;color:var(--ink);margin-bottom:10px;">Bình luận (${fmtNum(post.commentsCount)})</div>
                    <div id="modal-comments-list"><div style="color:var(--ink3);font-size:13px;">Đang tải bình luận…</div></div>
                </div>
            </div>`);

                // Load comments async
                loadModalComments(postId);

            } catch (err) {
                setHtml(body, html`<div style="padding:30px;text-align:center;color:var(--ink3);">Không thể tải bài viết.<br><small>${err.message}</small></div>`);
            }
        }

        function renderRecipeInModal(recipe) {
            if (!recipe) return '';
            const ingredients = Array.isArray(recipe.ingredients)
                ? recipe.ingredients.map(i => html`<div class="step"><div class="step-n">·</div><div class="step-t">${i}</div></div>`) : [];
            const steps = Array.isArray(recipe.steps)
                ? recipe.steps.map((s, i) => html`<div class="step"><div class="step-n">${i + 1}</div><div class="step-t">${s}</div></div>`) : [];
            return html`<div class="recipe-steps" style="margin-top:12px;"><div class="recipe-steps-title">📋 Nguyên liệu</div>${ingredients}<div class="recipe-steps-title" style="margin-top:10px;">👨‍🍳 Các bước nấu</div>${steps}</div>`;
        }

        async function loadModalComments(postId) {
            const listEl = document.getElementById('modal-comments-list');
            if (!listEl) return;
            try {
                const res = await fetch(`${API_BASE}/api/posts/${postId}/comments`);
                const json = await res.json();
                const comments = json.data || [];
                if (comments.length === 0) {
                    listEl.innerHTML = `<div style="color:var(--ink3);font-size:13px;padding:8px 0;">Chưa có bình luận. Hãy là người đầu tiên!</div>`;
                } else {
                    setHtml(listEl, html`${comments.map(c => html`
                <div class="comment-item">
                    ${renderAvatarHtml(c.author || { name: c.fullName, username: c.username, userId: c.userId }, 32, 12)}
                    <div>
                        <div style="font-size:13px;font-weight:500;color:var(--ink);">${c.fullName || c.username || 'Người dùng'}</div>
                        <div class="comment-text">${c.content || ''}</div>
                        <div class="comment-time">${timeAgo(c.createdAt)}</div>
                    </div>
                </div>`)}`);
                }

                // Thêm ô nhập comment nếu đã đăng nhập
                if (Auth.isLoggedIn()) {
                    const section = document.getElementById('modal-comments-section');
                    if (section && !document.getElementById('modal-comment-input')) {
                        section.insertAdjacentHTML('beforeend', html`
                    <div class="comment-box" style="padding:12px 0 0;">
                        <div class="user-avatar-dyn" style="width:32px;height:32px;font-size:12px;">${initials((Auth.getUser() || {}).FullName || '')}</div>
                        <textarea id="modal-comment-input" class="comment-input" placeholder="Viết bình luận…" rows="2"></textarea>
                        <button class="comment-send" data-action="submit-comment" data-id="${toId(postId)}">Gửi</button>
                    </div>`.toString());
                    }
                }
            } catch { /* ignore */ }
        }

        async function submitComment(postId) {
            const input = document.getElementById('modal-comment-input');
            if (!input || !input.value.trim()) return;
            const content = input.value.trim();
            input.value = '';
            try {
                await fetch(`${API_BASE}/api/posts/${postId}/comments`, {
                    method: 'POST',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({ content })
                });
                loadModalComments(postId);
            } catch { /* ignore */ }
        }

        async function openPostById(id) {
            if (!id) return;
            try {
                const res = await fetch(API_BASE + '/api/posts/' + id, {
                    headers: { 'Authorization': 'Bearer ' + Auth.getToken() }
                });
                if (res.ok) {
                    const json = await res.json();
                    const p = json.data || json;
                    // Hiển thị trong modal với dữ liệu thực
                    const body = document.getElementById('modal-body');
                    setHtml(body, renderPostDetail(p));
                    document.getElementById('modal').classList.add('open');
                    document.body.style.overflow = 'hidden';
                }
            } catch { openModal('post1'); } // fallback demo
        }

        function renderPostDetail(p) {
            return html`<div style="padding:8px 0 0;">
              <div class="post-header">
                <div class="post-avatar" style="background:linear-gradient(135deg,#F4A96A,#C85A1E);">${initials(p.FullName || p.Username || '')}</div>
                <div class="post-meta">
                  <div class="post-top">
                    <span class="post-name">${p.FullName || p.Username || ''}</span>
                    <span class="post-handle">@${p.Username || ''}</span>
                    <span class="post-badge badge-recipe">${p.PostType || 'bài viết'}</span>
                  </div>
                </div>
              </div>
              <p class="post-text">${p.Content || p.Title || ''}</p>
              <div style="border-top:1px solid var(--border);padding-top:14px;">
                <div style="font-size:13px;color:var(--ink3);">❤️ ${p.LikesCount || 0} · 💬 ${p.CommentsCount || 0}</div>
              </div>
            </div>`;
        }
        // ═══════════════════════════════════════════════════════════
        //  POST MENU: SỬA / XÓA
        // ═══════════════════════════════════════════════════════════

        let _ctxMenu = null;

        // anchor = nút ⋯ được bấm (event delegation nên e.currentTarget không còn là nút)
        function togglePostMenu(anchor, e, postId) {
            e.stopPropagation();
            // Đóng menu cũ nếu có
            if (_ctxMenu) { _ctxMenu.remove(); _ctxMenu = null; return; }
            const id = toId(postId);
            if (!id) return;

            const menu = document.createElement('div');
            menu.className = 'post-ctx-menu';
            setHtml(menu, html`
        <button data-action="edit-post" data-id="${id}">✏️ Chỉnh sửa bài</button>
        <button class="danger" data-action="delete-post" data-id="${id}">🗑️ Xóa bài viết</button>
    `);

            // Vị trí menu theo nút bấm
            const rect = anchor.getBoundingClientRect();
            menu.style.top = (rect.bottom + 4) + 'px';
            menu.style.left = Math.min(rect.left, window.innerWidth - 180) + 'px';

            document.body.appendChild(menu);
            _ctxMenu = menu;

            // Đóng khi click ra ngoài
            setTimeout(() => {
                document.addEventListener('click', closeCtxMenu, { once: true });
            }, 10);
        }

        function closeCtxMenu() {
            if (_ctxMenu) { _ctxMenu.remove(); _ctxMenu = null; }
        }

        // XÓA BÀI
        async function confirmDeletePost(postId) {
            if (!confirm('Bạn có chắc muốn xóa bài viết này không?')) return;
            try {
                const res = await fetch(`${API_BASE}/api/posts/${postId}`, {
                    method: 'DELETE',
                    headers: Auth.authHeaders()
                });
                if (res.ok) {
                    // Xóa card khỏi DOM
                    const article = document.querySelector(`article.post[data-id="${toId(postId)}"]`);
                    if (article) {
                        article.style.transition = 'opacity .3s';
                        article.style.opacity = '0';
                        setTimeout(() => article.remove(), 300);
                    }
                } else {
                    const j = await res.json().catch(() => ({}));
                    alert(j.error || 'Không thể xóa bài viết.');
                }
            } catch (err) {
                alert('Lỗi kết nối: ' + err.message);
            }
        }

        // CHỈNH SỬA BÀI — mở modal
        async function openEditModal(postId) {
            // Lấy dữ liệu bài hiện tại
            const res = await fetch(`${API_BASE}/api/posts/${postId}`, {
                headers: Auth.authHeaders()
            });
            if (!res.ok) { alert('Không thể tải bài viết.'); return; }
            const json = await res.json();
            const post = json.data;

            // Parse recipe nếu có
            let recipe = {};
            try { recipe = post.recipe || {}; } catch { }
            const toLines = v => Array.isArray(v) ? v.join('\n') : '';

            // Tạo modal edit
            const existing = document.getElementById('edit-post-modal');
            if (existing) existing.remove();

            const modal = document.createElement('div');
            modal.id = 'edit-post-modal';
            modal.style.cssText = `position:fixed;inset:0;z-index:700;background:rgba(0,0,0,.5);
        display:flex;align-items:center;justify-content:center;overflow-y:auto;padding:20px;`;

            // Giá trị trong <input value> và nội dung <textarea> đều đi qua html`` (escape " < > & ' `)
            setHtml(modal, html`
    <div style="background:#faf8f4;border-radius:20px;width:100%;max-width:620px;padding:28px;position:relative;max-height:90vh;overflow-y:auto;">
        <button data-action="close-edit-modal"
            style="position:absolute;top:14px;right:16px;background:none;border:none;font-size:22px;cursor:pointer;color:var(--ink3);">✕</button>
        <div style="font-family:var(--serif);font-size:20px;font-weight:600;color:var(--ink);margin-bottom:18px;">✏️ Chỉnh sửa bài viết</div>

        <div class="write-label">Tiêu đề</div>
        <input id="ep-title" class="write-input" value="${post.title || ''}" />

        <div class="write-label" style="margin-top:12px;">Nội dung</div>
        <textarea id="ep-content" class="write-textarea" style="min-height:80px;">${post.content || ''}</textarea>

        ${post.type === 'recipe' ? html`
        <div class="write-label" style="margin-top:12px;">Nguyên liệu <span style="font-size:11px;color:var(--ink4);">(mỗi dòng 1 nguyên liệu)</span></div>
        <textarea id="ep-ingredients" class="write-textarea" style="min-height:80px;">${toLines(recipe.ingredients)}</textarea>

        <div class="write-label" style="margin-top:12px;">Các bước thực hiện <span style="font-size:11px;color:var(--ink4);">(mỗi dòng 1 bước)</span></div>
        <textarea id="ep-steps" class="write-textarea" style="min-height:100px;">${toLines(recipe.steps)}</textarea>
        ` : ''}

        <div id="ep-status" style="display:none;margin-top:10px;padding:10px 14px;border-radius:10px;font-size:13px;"></div>

        <div class="write-submit-row" style="margin-top:16px;">
            <button class="btn-cancel" data-action="close-edit-modal">Huỷ</button>
            <button class="btn-submit" id="ep-save-btn" data-action="save-edit-post" data-id="${toId(postId)}" data-type="${post.type || 'photo'}">Lưu thay đổi ✓</button>
        </div>
    </div>`);

            document.body.appendChild(modal);
            modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
        }

        // LƯU CHỈNH SỬA
        async function saveEditPost(postId, postType) {
            const title = (document.getElementById('ep-title')?.value || '').trim();
            const content = (document.getElementById('ep-content')?.value || '').trim();

            if (!title && !content) {
                showEpStatus('⚠️ Vui lòng nhập tiêu đề hoặc nội dung.', false); return;
            }

            let recipeData = null;
            if (postType === 'recipe') {
                const ingredients = (document.getElementById('ep-ingredients')?.value || '')
                    .split('\n').map(s => s.trim()).filter(Boolean);
                const steps = (document.getElementById('ep-steps')?.value || '')
                    .split('\n').map(s => s.trim()).filter(Boolean);
                recipeData = JSON.stringify({ ingredients, steps });
            }

            const btn = document.getElementById('ep-save-btn');
            btn.disabled = true; btn.textContent = 'Đang lưu…';

            try {
                const res = await fetch(`${API_BASE}/api/posts/${postId}`, {
                    method: 'PUT',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({ title, content, recipeData })
                });
                const json = await res.json();
                if (!res.ok) {
                    showEpStatus('❌ ' + (json.error || 'Lưu thất bại.'), false); return;
                }
                showEpStatus('✅ Đã lưu thành công!', true);
                setTimeout(() => {
                    document.getElementById('edit-post-modal')?.remove();
                    loadFeed(_currentFeedType); // reload feed
                }, 900);
            } catch (err) {
                showEpStatus('❌ Lỗi: ' + err.message, false);
            } finally {
                btn.disabled = false; btn.textContent = 'Lưu thay đổi ✓';
            }
        }

        function showEpStatus(msg, ok) {
            const el = document.getElementById('ep-status');
            if (!el) return;
            el.textContent = msg;
            el.className = ok ? 'status-ok' : 'status-err';
            el.style.display = 'block';
        }


        // ═══════════════════════════════════════════════════════════
        //  ACTIONS (event delegation cho modal bài viết / menu / modal sửa)
        // ═══════════════════════════════════════════════════════════
        registerActions({
            'submit-comment': el => { const id = toId(el.dataset.id); if (id) submitComment(id); },
            'edit-post': el => { const id = toId(el.dataset.id); if (id) openEditModal(id); closeCtxMenu(); },
            'delete-post': el => { const id = toId(el.dataset.id); if (id) confirmDeletePost(id); closeCtxMenu(); },
            'save-edit-post': el => { const id = toId(el.dataset.id); if (id) saveEditPost(id, el.dataset.type || 'photo'); },
            'close-edit-modal': () => { const m = document.getElementById('edit-post-modal'); if (m) m.remove(); }
        });
