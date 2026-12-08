// Foodie – Scripts/app/post-modal.js
// Modal chi tiết bài viết, bình luận, menu sửa/xóa bài.
// Phụ thuộc: API_BASE, Auth, utils.js, loadFeed (feed.js), loadProfilePosts (profile.js).

        let _activeModalPostId = 0;
        let _modalLoadVersion = 0;
        let _commentToastTimer = null;
        const _commentLikeInFlight = new Set();
        const _replyInFlight = new Set();

        // Chuẩn hóa tác giả theo JSON camelCase: author nằm bên trong DTO bình luận.
        function getCommentAuthor(c) {
            const nested = c && c.author && typeof c.author === 'object' ? c.author : {};
            const username = String(nested.username || (c && c.username) || '').trim();
            const name = String(nested.name || nested.username || (c && c.name) || (c && c.username) || 'Người dùng').trim();
            return {
                name: name || username || 'Người dùng',
                username,
                avatarUrl: nested.avatarUrl || (c && c.avatarUrl) || '',
                userId: Number(nested.userId || (c && c.userId)) || 0
            };
        }

        function fullDateTime(iso) {
            if (!iso) return '';
            const date = new Date(iso);
            return Number.isNaN(date.getTime()) ? String(iso) : date.toLocaleString('vi-VN');
        }

        function renderModalComment(comment, postId = _activeModalPostId, depth = 0) {
            const author = getCommentAuthor(comment);
            const safePostId = Number(postId) || 0;
            const safeCommentId = Number(comment && comment.id) || 0;
            const name = escapeHtml(author.name);
            const usernameHtml = author.username
                ? `<span class="comment-author-username">@${escapeHtml(author.username)}</span>` : '';
            const nameHtml = author.userId > 0 && typeof showProfile === 'function'
                ? `<button type="button" class="comment-author-link" onclick="event.stopPropagation();showProfile(${author.userId})"><strong>${name}</strong></button>`
                : `<strong class="comment-author-name">${name}</strong>`;
            const dateTitle = escapeHtml(fullDateTime(comment && comment.createdAt));
            const relativeTime = escapeHtml(timeAgo(comment && comment.createdAt));
            const likesCount = Math.max(0, Number(comment && comment.likesCount) || 0);
            const isLiked = !!(comment && comment.isLiked);
            const escapedLikeTitle = isLiked ? 'Bỏ thích bình luận' : 'Thích bình luận';
            const replies = Array.isArray(comment && comment.replies) ? comment.replies : [];
            const replyHtml = replies.map(reply => renderModalComment(reply, safePostId, depth + 1)).join('');
            return `<div class="comment-node${depth > 0 ? ' comment-node-reply' : ''}" data-comment-node-id="${safeCommentId}" data-depth="${depth}">
                <div class="comment-item" data-comment-id="${safeCommentId}" data-post-id="${safePostId}">
                    ${renderAvatarHtml(author, depth > 0 ? 28 : 32, 12)}
                    <div class="comment-body" style="min-width:0;flex:1;">
                        <div class="comment-author-line">${nameHtml}${usernameHtml}<span class="comment-time" title="${dateTitle}">· ${relativeTime}</span></div>
                        <div class="comment-text">${escapeHtml(comment && comment.content || '')}</div>
                        <div class="comment-actions">
                            <button type="button" class="comment-like-btn${isLiked ? ' is-liked' : ''}"
                                    data-comment-id="${safeCommentId}" data-count="${likesCount}"
                                    aria-pressed="${isLiked ? 'true' : 'false'}" aria-label="${escapedLikeTitle}"
                                    title="${escapedLikeTitle}" onclick="toggleCommentLike(${safePostId}, ${safeCommentId})">
                                <span class="comment-like-icon" aria-hidden="true">♥</span>
                                <span class="comment-like-count" style="${likesCount >= 2 ? '' : 'display:none;'}">${likesCount >= 2 ? fmtNum(likesCount) : ''}</span>
                            </button>
                            <button type="button" class="comment-reply-btn" onclick="toggleReplyComposer(${safePostId}, ${safeCommentId})">Trả lời</button>
                        </div>
                    </div>
                </div>
                <div class="comment-reply-composer-slot"></div>
                <div class="comment-replies">${replyHtml}</div>
            </div>`;
        }

        // Hiển thị avatar của tài khoản hiện tại. Dùng Auth.avatarHtml nếu bản auth.js
        // mới đã được nạp; fallback an toàn giúp modal không hỏng khi trình duyệt còn cache
        // auth.js cũ (bản cũ chưa có phương thức avatarHtml).
        function renderCurrentUserAvatar(size = 32, fontSize = 12) {
            const user = (Auth && typeof Auth.getUser === 'function' ? Auth.getUser() : null) || {};
            if (typeof Auth.avatarHtml === 'function') {
                return Auth.avatarHtml(user, size, fontSize);
            }
            const username = typeof user.username === 'string' ? user.username : '';
            const name = String(user.fullName || username || 'Người dùng').trim() || 'Người dùng';
            return renderAvatarHtml({
                userId: Number(user.userId) || 0,
                name,
                username,
                avatarUrl: typeof user.avatarUrl === 'string' ? user.avatarUrl : ''
            }, size, fontSize);
        }

        function renderCommentComposer(postId) {
            const safePostId = Number(postId) || 0;
            if (!Auth.isLoggedIn()) {
                return `<div class="comment-box modal-comment-composer" id="modal-comment-composer" style="padding:12px 0 0;">
                    <button type="button" class="comment-login-prompt" onclick="openAuthModal('login')">🔒 Đăng nhập để bình luận</button>
                </div>`;
            }
            return `<div class="comment-box modal-comment-composer" id="modal-comment-composer" style="padding:12px 0 0;">
                ${renderCurrentUserAvatar(32, 12)}
                <div class="comment-compose-fields">
                    <textarea id="modal-comment-input" class="comment-input" placeholder="Viết bình luận…" rows="2" maxlength="1000" aria-label="Nội dung bình luận" onkeydown="handleCommentKeydown(event, ${safePostId})"></textarea>
                    <div id="modal-comment-feedback" class="comment-feedback" aria-live="polite"></div>
                </div>
                <button type="button" id="modal-comment-send" class="comment-send" onclick="submitComment(${safePostId})">Gửi</button>
            </div>`;
        }

        // Mở modal bài viết – mọi phản hồi được bỏ qua nếu người dùng đã mở bài khác.
        let _modalImages = [];
        function openPostImage(index) {
            if (typeof window.openImageViewer === 'function') window.openImageViewer(_modalImages, index);
        }
        window.openPostImage = openPostImage;

        async function openPostModal(postId) {
            const id = Number(postId);
            if (!Number.isInteger(id) || id <= 0) return;
            const requestVersion = ++_modalLoadVersion;
            _activeModalPostId = id;
            const modal = document.getElementById('modal');
            const body = document.getElementById('modal-body');
            const modalBox = modal.querySelector('.modal');
            if (modalBox) modalBox.classList.remove('modal-wide');
            body.innerHTML = '<div style="padding:40px;text-align:center;color:var(--ink3);">Đang tải bài viết…</div>';
            modal.classList.add('open');
            document.body.style.overflow = 'hidden';

            try {
                const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
                const res = await fetch(`${API_BASE}/api/posts/${id}`, { headers });
                const payload = await readCommentResponse(res);
                if (!res.ok) throw new Error(responseMessage(payload, 'Không thể tải bài viết.'));
                if (requestVersion !== _modalLoadVersion || _activeModalPostId !== id) return;
                const post = payload.data;
                if (!post || typeof post !== 'object') throw new Error('Dữ liệu bài viết không hợp lệ.');
                const author = post.author || {};
                const count = Number(post.commentsCount) || 0;
                const images = Array.isArray(post.images) ? post.images : [];
                const location = post.location || null;
                const locationName = location && location.name ? String(location.name) : '';
                const locationAddress = location && location.address ? String(location.address) : '';
                const imageUrls = images.map(img => safeImageUrl(img && img.url)).filter(Boolean);
                _modalImages = imageUrls;
                const imgBtn = (url, idx, cls) =>
                    `<button type="button" class="pm-img ${cls || ''}" aria-label="Xem ảnh ${idx + 1} trên ${imageUrls.length}" onclick="openPostImage(${idx})">` +
                    `<img src="${escapeHtml(url)}" alt="" loading="lazy" onerror="this.style.display='none';" /></button>`;
                let imagesHtml = '';
                if (imageUrls.length === 1) {
                    imagesHtml = `<div class="pm-gallery pm-g1">${imgBtn(imageUrls[0], 0, 'pm-main')}</div>`;
                } else if (imageUrls.length === 2) {
                    imagesHtml = `<div class="pm-gallery pm-g2">${imageUrls.map((u, i) => imgBtn(u, i)).join('')}</div>`;
                } else if (imageUrls.length > 2) {
                    const rest = imageUrls.slice(1);
                    const cols = Math.min(rest.length, 4);
                    imagesHtml = `<div class="pm-gallery pm-gn">${imgBtn(imageUrls[0], 0, 'pm-main')}` +
                        `<div class="pm-thumbs" style="--cols:${cols}">${rest.map((u, i) => imgBtn(u, i + 1, 'pm-thumb')).join('')}</div></div>`;
                }
                const locationHtml = locationName ? `
                    <a class="location-pill" href="https://maps.google.com/?q=${encodeURIComponent(locationName + ' ' + locationAddress)}" target="_blank" rel="noopener noreferrer">
                        <div class="location-icon">📍</div><div><div class="location-name">${escapeHtml(locationName)}</div><div class="location-addr">${escapeHtml(locationAddress)}</div></div><span class="location-map-badge">Chỉ đường ↗</span>
                    </a>` : '';

                body.innerHTML = `
            <div style="padding:8px 0 0;">
                <div class="post-header">
                    ${renderAvatarHtml(author)}
                    <div class="post-meta">
                        <div class="post-top">
                            <span class="post-name">${escapeHtml(author.name || author.username || '')}</span>
                            <span class="post-handle">@${escapeHtml(author.username || '')}</span>
                            <span class="post-time" title="${escapeHtml(fullDateTime(post.createdAt))}">· ${escapeHtml(timeAgo(post.createdAt))}</span>
                            ${badgeHtml(post.type)}
                        </div>
                    </div>
                </div>
                ${post.title ? `<p class="post-text" style="font-size:17px;"><strong>${escapeHtml(post.title)}</strong></p>` : ''}
                ${post.content ? `<p class="post-text">${escapeHtml(post.content)}</p>` : ''}
                ${imagesHtml}
                ${post.type === 'recipe' && post.recipe ? renderRecipeInModal(post.recipe) : ''}
                ${locationHtml}
                <div id="modal-comments-section" data-post-id="${id}" style="border-top:1px solid var(--border);padding-top:14px;margin-top:4px;">
                    <div id="modal-comment-count" data-count="${count}" style="font-family:var(--serif);font-size:14px;font-weight:500;color:var(--ink);margin-bottom:10px;">Bình luận (${fmtNum(count)})</div>
                    <div id="modal-comments-list" data-post-id="${id}"><div style="color:var(--ink3);font-size:13px;">Đang tải bình luận…</div></div>
                    ${renderCommentComposer(id)}
                </div>
            </div>`;

                loadModalComments(id, requestVersion);
            } catch (err) {
                if (requestVersion !== _modalLoadVersion || _activeModalPostId !== id) return;
                body.innerHTML = `<div style="padding:30px;text-align:center;color:var(--ink3);">Không thể tải bài viết.<br><small>${escapeHtml(err.message || 'Lỗi không xác định.')}</small><br><button type="button" class="comment-retry" onclick="openPostModal(${id})">Thử lại</button></div>`;
            }
        }

        function renderRecipeInModal(recipe) {
            if (!recipe) return '';
            let html = '<div class="recipe-steps" style="margin-top:12px;">';
            html += '<div class="recipe-steps-title">📋 Nguyên liệu</div>';
            if (recipe.ingredients && recipe.ingredients.length) {
                html += recipe.ingredients.map(i => `<div class="step"><div class="step-n">·</div><div class="step-t">${escapeHtml(i)}</div></div>`).join('');
            }
            html += '<div class="recipe-steps-title" style="margin-top:10px;">👨‍🍳 Các bước nấu</div>';
            if (recipe.steps && recipe.steps.length) {
                html += recipe.steps.map((step, i) => `<div class="step"><div class="step-n">${i + 1}</div><div class="step-t">${escapeHtml(step)}</div></div>`).join('');
            }
            html += '</div>';
            return html;
        }

        async function readCommentResponse(response) {
            const text = await response.text();
            if (!text) return {};
            try { return JSON.parse(text); }
            catch { return { message: text }; }
        }

        function responseMessage(payload, fallback) {
            if (!payload) return fallback;
            const candidate = payload.message || payload.error || payload.Message || payload.title;
            return typeof candidate === 'string' && candidate.trim() ? candidate.trim() : fallback;
        }

        function showCommentFeedback(message, type) {
            const feedback = document.getElementById('modal-comment-feedback');
            if (!feedback) return;
            feedback.textContent = message || '';
            feedback.className = 'comment-feedback' + (type ? ' ' + type : '');
        }

        function showCommentToast(message) {
            let toast = document.getElementById('ft-comment-toast');
            if (!toast) {
                toast = document.createElement('div');
                toast.id = 'ft-comment-toast';
                toast.setAttribute('role', 'status');
                toast.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:10000;max-width:min(90vw,520px);padding:11px 16px;border-radius:10px;background:#252525;color:#fff;box-shadow:0 8px 28px rgba(0,0,0,.22);font:13px var(--sans);';
                document.body.appendChild(toast);
            }
            toast.textContent = message;
            toast.style.display = 'block';
            clearTimeout(_commentToastTimer);
            _commentToastTimer = setTimeout(() => { toast.style.display = 'none'; }, 3500);
        }

        async function loadModalComments(postId, requestVersion = _modalLoadVersion) {
            const safePostId = Number(postId);
            const listEl = document.getElementById('modal-comments-list');
            if (!listEl || !Number.isInteger(safePostId) || safePostId <= 0) return;
            if (requestVersion !== _modalLoadVersion || _activeModalPostId !== safePostId) return;
            listEl.innerHTML = '<div style="color:var(--ink3);font-size:13px;padding:8px 0;">Đang tải bình luận…</div>';
            try {
                const headers = Auth.isLoggedIn() ? Auth.authHeaders() : { 'Content-Type': 'application/json' };
                const res = await fetch(`${API_BASE}/api/posts/${safePostId}/comments`, { headers });
                const payload = await readCommentResponse(res);
                if (!res.ok) throw new Error(responseMessage(payload, 'Không thể tải bình luận.'));
                if (!Array.isArray(payload.data)) throw new Error('Dữ liệu bình luận không hợp lệ.');
                if (requestVersion !== _modalLoadVersion || _activeModalPostId !== safePostId) return;
                if (payload.data.length === 0) {
                    listEl.innerHTML = '<div class="comment-empty" style="color:var(--ink3);font-size:13px;padding:8px 0;">Chưa có bình luận. Hãy là người đầu tiên!</div>';
                } else {
                    listEl.innerHTML = payload.data.map(comment => renderModalComment(comment, safePostId)).join('');
                }
                const apiCount = Number(payload.count);
                if (Number.isFinite(apiCount) && apiCount >= 0) updatePostCommentCount(safePostId, apiCount, requestVersion);
            } catch (err) {
                if (requestVersion !== _modalLoadVersion || _activeModalPostId !== safePostId) return;
                listEl.innerHTML = `<div style="color:var(--ink3);font-size:13px;padding:8px 0;">Không thể tải bình luận. ${escapeHtml(err.message || '')}</div><button type="button" class="comment-retry" onclick="loadModalComments(${safePostId})">Thử lại</button>`;
            }
        }

        async function toggleCommentLike(postId, commentId) {
            const safePostId = Number(postId);
            const safeCommentId = Number(commentId);
            if (!Number.isInteger(safePostId) || safePostId <= 0 || !Number.isInteger(safeCommentId) || safeCommentId <= 0) return;
            if (!Auth.isLoggedIn()) {
                openAuthModal('login');
                return;
            }

            const key = `${safePostId}:${safeCommentId}`;
            if (_commentLikeInFlight.has(key)) return;
            const button = document.querySelector(`.comment-item[data-comment-id="${safeCommentId}"] .comment-like-btn`);
            if (!button) return;

            _commentLikeInFlight.add(key);
            button.disabled = true;
            button.setAttribute('aria-busy', 'true');
            try {
                const res = await fetch(`${API_BASE}/api/posts/${safePostId}/comments/${safeCommentId}/like`, {
                    method: 'POST',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({})
                });
                const payload = await readCommentResponse(res);
                if (res.status === 401) {
                    showCommentToast('Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.');
                    openAuthModal('login');
                    return;
                }
                if (!res.ok) {
                    showCommentToast(responseMessage(payload, 'Không thể cập nhật lượt thích bình luận.'));
                    return;
                }

                const isLiked = payload.isLiked === true;
                const likesCount = Math.max(0, Number(payload.likesCount) || 0);
                button.classList.toggle('is-liked', isLiked);
                button.dataset.count = String(likesCount);
                button.setAttribute('aria-pressed', isLiked ? 'true' : 'false');
                const title = isLiked ? 'Bỏ thích bình luận' : 'Thích bình luận';
                button.title = title;
                button.setAttribute('aria-label', title);
                const countEl = button.querySelector('.comment-like-count');
                if (countEl) {
                    countEl.textContent = likesCount >= 2 ? fmtNum(likesCount) : '';
                    countEl.style.display = likesCount >= 2 ? '' : 'none';
                }
            } catch (err) {
                showCommentToast('Không thể cập nhật lượt thích do lỗi kết nối. Vui lòng thử lại.');
            } finally {
                _commentLikeInFlight.delete(key);
                if (button.isConnected) {
                    button.disabled = false;
                    button.removeAttribute('aria-busy');
                }
            }
        }

        function renderReplyComposer(postId, parentId) {
            return `<div class="comment-reply-composer" data-parent-id="${parentId}">
                <textarea id="comment-reply-input-${parentId}" class="comment-input comment-reply-input" rows="2" maxlength="1000" placeholder="Viết câu trả lời…" aria-label="Nội dung trả lời" onkeydown="handleReplyKeydown(event, ${postId}, ${parentId})"></textarea>
                <div class="comment-reply-form-actions">
                    <button type="button" class="comment-reply-cancel" onclick="cancelReplyComposer(${parentId})">Hủy</button>
                    <button type="button" id="comment-reply-send-${parentId}" class="comment-send comment-reply-send" onclick="submitReply(${postId}, ${parentId})">Trả lời</button>
                </div>
                <div id="comment-reply-feedback-${parentId}" class="comment-feedback" aria-live="polite"></div>
            </div>`;
        }

        function toggleReplyComposer(postId, parentId) {
            if (!Auth.isLoggedIn()) {
                openAuthModal('login');
                return;
            }
            const safePostId = Number(postId);
            const safeParentId = Number(parentId);
            const node = document.querySelector(`#modal-comments-list .comment-node[data-comment-node-id="${safeParentId}"]`);
            if (!node || !Number.isInteger(safePostId) || safePostId <= 0 || !Number.isInteger(safeParentId) || safeParentId <= 0) return;
            const slot = node.querySelector(':scope > .comment-reply-composer-slot');
            if (!slot) return;
            const alreadyOpen = !!slot.querySelector('.comment-reply-composer');
            document.querySelectorAll('#modal-comments-list .comment-reply-composer-slot').forEach(other => { other.innerHTML = ''; });
            if (alreadyOpen) return;
            slot.innerHTML = renderReplyComposer(safePostId, safeParentId);
            const input = document.getElementById(`comment-reply-input-${safeParentId}`);
            if (input) input.focus();
        }

        function cancelReplyComposer(parentId) {
            const node = document.querySelector(`#modal-comments-list .comment-node[data-comment-node-id="${Number(parentId)}"]`);
            const slot = node && node.querySelector(':scope > .comment-reply-composer-slot');
            if (slot) slot.innerHTML = '';
        }

        function handleReplyKeydown(event, postId, parentId) {
            if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
                event.preventDefault();
                submitReply(postId, parentId);
            }
        }

        async function submitReply(postId, parentId) {
            const safePostId = Number(postId);
            const safeParentId = Number(parentId);
            const input = document.getElementById(`comment-reply-input-${safeParentId}`);
            const button = document.getElementById(`comment-reply-send-${safeParentId}`);
            const feedback = document.getElementById(`comment-reply-feedback-${safeParentId}`);
            if (!input || !button || !Number.isInteger(safePostId) || safePostId <= 0 || !Number.isInteger(safeParentId) || safeParentId <= 0) return;
            if (input.dataset.submitting === 'true') return;
            if (!Auth.isLoggedIn()) { openAuthModal('login'); return; }
            const content = input.value.trim();
            if (!content) {
                if (feedback) { feedback.textContent = 'Vui lòng nhập nội dung trả lời.'; feedback.className = 'comment-feedback error'; }
                input.focus();
                return;
            }
            if (content.length > 1000) {
                if (feedback) { feedback.textContent = 'Câu trả lời không được vượt quá 1000 ký tự.'; feedback.className = 'comment-feedback error'; }
                input.focus();
                return;
            }
            const key = `${safePostId}:${safeParentId}`;
            if (_replyInFlight.has(key)) return;
            _replyInFlight.add(key);
            const requestVersion = _modalLoadVersion;
            input.dataset.submitting = 'true';
            input.disabled = true;
            button.disabled = true;
            button.textContent = 'Đang gửi…';
            if (feedback) { feedback.textContent = 'Đang gửi câu trả lời…'; feedback.className = 'comment-feedback sending'; }
            try {
                const res = await fetch(`${API_BASE}/api/posts/${safePostId}/comments`, {
                    method: 'POST',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({ content, parentId: safeParentId })
                });
                const payload = await readCommentResponse(res);
                if (res.status === 401) {
                    if (feedback) { feedback.textContent = 'Vui lòng đăng nhập lại để trả lời.'; feedback.className = 'comment-feedback error'; }
                    openAuthModal('login');
                    return;
                }
                if (!res.ok) {
                    if (feedback) { feedback.textContent = responseMessage(payload, 'Không thể gửi câu trả lời.'); feedback.className = 'comment-feedback error'; }
                    return;
                }
                const reply = payload && payload.data;
                if (!reply || typeof reply !== 'object') {
                    if (feedback) { feedback.textContent = 'Máy chủ chưa trả về dữ liệu câu trả lời.'; feedback.className = 'comment-feedback error'; }
                    return;
                }
                reply.parentId = safeParentId;
                reply.replies = Array.isArray(reply.replies) ? reply.replies : [];
                if (requestVersion === _modalLoadVersion && _activeModalPostId === safePostId) {
                    const node = document.querySelector(`#modal-comments-list .comment-node[data-comment-node-id="${safeParentId}"]`);
                    const slot = node && node.querySelector(':scope > .comment-reply-composer-slot');
                    const repliesEl = node && node.querySelector(':scope > .comment-replies');
                    if (repliesEl) {
                        if (slot) slot.innerHTML = '';
                        repliesEl.insertAdjacentHTML('afterbegin', renderModalComment(reply, safePostId, Number(node.dataset.depth || 0) + 1));
                    } else if (feedback) {
                        feedback.textContent = 'Đã gửi, hãy đóng và mở lại bài viết để tải câu trả lời.';
                        feedback.className = 'comment-feedback success';
                    }
                    const label = document.getElementById('modal-comment-count');
                    const currentCount = label ? Number(label.dataset.count) || 0 : 0;
                    updatePostCommentCount(safePostId, currentCount + 1, requestVersion);
                }
            } catch (err) {
                if (feedback) { feedback.textContent = 'Lỗi kết nối. Nội dung vẫn được giữ lại để thử lại.'; feedback.className = 'comment-feedback error'; }
            } finally {
                _replyInFlight.delete(key);
                if (input.isConnected) { input.dataset.submitting = 'false'; input.disabled = false; }
                if (button.isConnected) { button.disabled = false; button.textContent = 'Trả lời'; }
            }
        }

        function handleCommentKeydown(event, postId) {
            if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
                event.preventDefault();
                submitComment(postId);
            }
        }

        function updatePostCommentCount(postId, count, requestVersion) {
            const modalIsCurrent = requestVersion === _modalLoadVersion && _activeModalPostId === Number(postId);
            document.querySelectorAll(`[data-comment-count-post-id="${postId}"]`).forEach(button => {
                const nextCount = modalIsCurrent ? count : ((Number(button.dataset.count) || 0) + 1);
                const value = button.querySelector('.comment-count-value');
                if (value) value.textContent = fmtNum(nextCount);
                button.dataset.count = String(nextCount);
            });
            if (modalIsCurrent) {
                const label = document.getElementById('modal-comment-count');
                if (label) {
                    label.dataset.count = String(count);
                    label.textContent = `Bình luận (${fmtNum(count)})`;
                }
            }
        }

        async function submitComment(postId) {
            const safePostId = Number(postId);
            const input = document.getElementById('modal-comment-input');
            const button = document.getElementById('modal-comment-send');
            if (!input || !button || !Number.isInteger(safePostId) || safePostId <= 0) return;
            if (input.dataset.submitting === 'true') return;
            if (!Auth.isLoggedIn()) {
                openAuthModal('login');
                return;
            }

            const content = input.value.trim();
            if (!content) {
                showCommentFeedback('Vui lòng nhập nội dung bình luận.', 'error');
                input.focus();
                return;
            }
            if (content.length > 1000) {
                showCommentFeedback('Bình luận không được vượt quá 1000 ký tự.', 'error');
                input.focus();
                return;
            }

            const requestVersion = _modalLoadVersion;
            input.dataset.submitting = 'true';
            input.disabled = true;
            button.disabled = true;
            button.textContent = 'Đang gửi…';
            showCommentFeedback('Đang gửi bình luận…', 'sending');

            try {
                const res = await fetch(`${API_BASE}/api/posts/${safePostId}/comments`, {
                    method: 'POST',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({ content })
                });
                const payload = await readCommentResponse(res);
                if (res.status === 401) {
                    showCommentFeedback('Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.', 'error');
                    openAuthModal('login');
                    return;
                }
                if (res.status === 400) {
                    showCommentFeedback(responseMessage(payload, 'Nội dung bình luận không hợp lệ.'), 'error');
                    return;
                }
                if (!res.ok) {
                    showCommentFeedback(responseMessage(payload, 'Không thể gửi bình luận.'), 'error');
                    return;
                }

                const comment = payload && payload.data;
                if (!comment || typeof comment !== 'object') {
                    showCommentFeedback('Máy chủ không trả về dữ liệu bình luận. Hãy đóng và mở lại bài viết để kiểm tra.', 'error');
                    return;
                }

                // Chỉ xóa nội dung sau khi máy chủ xác nhận thành công.
                input.value = '';
                const listEl = document.getElementById('modal-comments-list');
                if (requestVersion === _modalLoadVersion && _activeModalPostId === safePostId && listEl) {
                    if (!listEl.querySelector('.comment-item')) listEl.innerHTML = '';
                    listEl.insertAdjacentHTML('afterbegin', renderModalComment(comment, safePostId));
                    showCommentFeedback('Đã gửi bình luận.', 'success');
                }

                // Cập nhật đồng thời số trên modal và các card feed, không tải lại danh sách.
                const label = requestVersion === _modalLoadVersion ? document.getElementById('modal-comment-count') : null;
                const currentCount = label ? Number(label.dataset.count) || 0 : 0;
                updatePostCommentCount(safePostId, currentCount + 1, requestVersion);
            } catch (err) {
                // Lỗi mạng: giữ nguyên nội dung để người dùng có thể thử lại.
                showCommentFeedback('', '');
                showCommentToast('Không thể gửi bình luận do lỗi kết nối. Nội dung vẫn được giữ lại.');
            } finally {
                input.dataset.submitting = 'false';
                input.disabled = false;
                button.disabled = false;
                button.textContent = 'Gửi';
            }
        }

        function openPostById(id) {
            return openPostModal(id);
        }

        // ═══════════════════════════════════════════════════════════
        //  POST MENU: SỬA / XÓA
        // ═══════════════════════════════════════════════════════════

        let _ctxMenu = null;
        let _editRecipeMeta = {};

        function togglePostMenu(e, postId, postType) {
            e.stopPropagation();
            // Đóng menu cũ nếu có
            if (_ctxMenu) { _ctxMenu.remove(); _ctxMenu = null; return; }

            const menu = document.createElement('div');
            menu.className = 'post-ctx-menu';
            menu.innerHTML = `
        <button onclick="openEditModal('${postId}');closeCtxMenu()">✏️ Chỉnh sửa bài</button>
        <button class="danger" onclick="confirmDeletePost('${postId}');closeCtxMenu()">🗑️ Xóa bài viết</button>
    `;

            // Vị trí menu theo nút bấm
            const rect = e.currentTarget.getBoundingClientRect();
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
                    const article = document.querySelector(`article.post[onclick*="${postId}"]`);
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
            // Giữ nguyên thời gian/khẩu phần/độ khó khi sửa (form sửa không có ô riêng cho các trường này)
            _editRecipeMeta = { cookTime: recipe.cookTime || '', servings: recipe.servings || '', difficulty: recipe.difficulty || '' };
            // Danh mục (chỉ bài công thức)
            let catOptions = '';
            if (post.type === 'recipe') {
                try {
                    const cats = await getCategoriesCached();
                    catOptions = cats.items.map(c => '<option value="' + escapeHtml(c.slug) + '"' + (c.slug === post.category ? ' selected' : '') + '>' +
                        escapeHtml(c.emoji + ' ' + c.name) + '</option>').join('');
                } catch (e) { catOptions = ''; }
            }

            // Tạo modal edit
            const existing = document.getElementById('edit-post-modal');
            if (existing) existing.remove();

            const modal = document.createElement('div');
            modal.id = 'edit-post-modal';
            modal.style.cssText = `position:fixed;inset:0;z-index:700;background:rgba(0,0,0,.5);
        display:flex;align-items:center;justify-content:center;overflow-y:auto;padding:20px;`;

            modal.innerHTML = `
    <div style="background:#faf8f4;border-radius:20px;width:100%;max-width:620px;padding:28px;position:relative;max-height:90vh;overflow-y:auto;">
        <button onclick="document.getElementById('edit-post-modal').remove()"
            style="position:absolute;top:14px;right:16px;background:none;border:none;font-size:22px;cursor:pointer;color:var(--ink3);">✕</button>
        <div style="font-family:var(--serif);font-size:20px;font-weight:600;color:var(--ink);margin-bottom:18px;">✏️ Chỉnh sửa bài viết</div>

        <div class="write-label">Tiêu đề</div>
        <input id="ep-title" class="write-input" value="${escapeHtml(post.title || '')}" />

        <div class="write-label" style="margin-top:12px;">Nội dung</div>
        <textarea id="ep-content" class="write-textarea" style="min-height:80px;">${escapeHtml(post.content || '')}</textarea>

        ${post.type === 'recipe' ? `
        ${catOptions ? `<div class="write-label" style="margin-top:12px;">Danh mục</div>
        <select id="ep-category" class="write-input"><option value="">-- Chưa phân loại --</option>${catOptions}</select>` : ''}
        <div class="write-label" style="margin-top:12px;">Nguyên liệu <span style="font-size:11px;color:var(--ink4);">(mỗi dòng 1 nguyên liệu)</span></div>
        <textarea id="ep-ingredients" class="write-textarea" style="min-height:80px;">${escapeHtml((recipe.ingredients || []).join('\n'))}</textarea>

        <div class="write-label" style="margin-top:12px;">Các bước thực hiện <span style="font-size:11px;color:var(--ink4);">(mỗi dòng 1 bước)</span></div>
        <textarea id="ep-steps" class="write-textarea" style="min-height:100px;">${escapeHtml((recipe.steps || []).join('\n'))}</textarea>
        ` : ''}

        <div id="ep-status" style="display:none;margin-top:10px;padding:10px 14px;border-radius:10px;font-size:13px;"></div>

        <div class="write-submit-row" style="margin-top:16px;">
            <button class="btn-cancel" onclick="document.getElementById('edit-post-modal').remove()">Huỷ</button>
            <button class="btn-submit" id="ep-save-btn" onclick="saveEditPost('${postId}','${post.type || 'photo'}')">Lưu thay đổi ✓</button>
        </div>
    </div>`;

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
                recipeData = JSON.stringify(Object.assign({}, _editRecipeMeta, { ingredients, steps }));
            }
            // Danh mục: chỉ gửi khi người dùng chọn một danh mục (không chọn = giữ nguyên)
            const catVal = postType === 'recipe' ? (document.getElementById('ep-category')?.value || '') : '';

            const btn = document.getElementById('ep-save-btn');
            btn.disabled = true; btn.textContent = 'Đang lưu…';

            try {
                const res = await fetch(`${API_BASE}/api/posts/${postId}`, {
                    method: 'PUT',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify(catVal ? { title, content, recipeData, category: catVal } : { title, content, recipeData })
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
