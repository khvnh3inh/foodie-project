// Foodie – Scripts/app/auth.js
// Đăng nhập / đăng ký / phiên làm việc, auth modal, popup yêu cầu đăng nhập.
// Phụ thuộc: API_BASE (config.js), initials (utils.js), fetchAndRenderProfile (profile.js).

        // ═══════════════════════════════════════════════════════════
        //  AUTH MODULE
        // ═══════════════════════════════════════════════════════════

        let _pendingPage = null;

        // Schema duy nhất lưu trong localStorage ft_user: camelCase.
        function normalizeAuthUser(user) {
            if (!user || typeof user !== 'object') return null;
            const isAdmin = user.isAdmin === true || user.role === 'admin';
            return {
                userId: user.userId == null ? null : Number(user.userId),
                username: typeof user.username === 'string' ? user.username : '',
                fullName: typeof user.fullName === 'string' ? user.fullName : '',
                avatarUrl: typeof user.avatarUrl === 'string' ? user.avatarUrl : '',
                email: typeof user.email === 'string' ? user.email : '',
                bio: typeof user.bio === 'string' ? user.bio : '',
                location: typeof user.location === 'string' ? user.location : '',
                createdAt: user.createdAt || null,
                role: isAdmin ? 'admin' : (user.role || 'user'),
                isAdmin: isAdmin
            };
        }

        const Auth = {
            save(token, user) {
                if (token) localStorage.setItem('ft_jwt', token);
                const normalized = normalizeAuthUser(user);
                if (normalized) localStorage.setItem('ft_user', JSON.stringify(normalized));
            },
            getToken() { return localStorage.getItem('ft_jwt') || ''; },
            isLoggedIn() { return !!this.getToken(); },
            // Vai trò lấy từ phản hồi đăng nhập (ft_user) và được checkAdminAccess() xác nhận lại với máy chủ.
            isAdmin() {
                const u = this.getUser();
                return this.isLoggedIn() && !!u && u.role === 'admin';
            },
            getUser() {
                try { return normalizeAuthUser(JSON.parse(localStorage.getItem('ft_user') || 'null')); }
                catch { return null; }
            },
            displayName(user) {
                const u = user || this.getUser();
                return String((u && (u.fullName || u.username)) || '').trim() || 'Người dùng';
            },
            initials(user) {
                const value = typeof user === 'string' ? user : this.displayName(user);
                return initials(value || 'U');
            },
            avatarHtml(user, size = 32, fontSize = 12) {
                const u = user || this.getUser() || {};
                const profile = this.getProfile() || {};
                const merged = {
                    userId: u.userId || profile.userId,
                    fullName: u.fullName || profile.fullName,
                    username: u.username || profile.username,
                    avatarUrl: u.avatarUrl || profile.avatarUrl
                };
                return renderAvatarHtml({
                    userId: merged.userId,
                    name: this.displayName(merged),
                    username: merged.username,
                    avatarUrl: merged.avatarUrl
                }, size, fontSize);
            },
            // Ảnh đại diện hiện tại của tài khoản đăng nhập ('' nếu chưa có).
            currentAvatarUrl() {
                const u = this.getUser() || {};
                const p = this.getProfile() || {};
                return u.avatarUrl || p.avatarUrl || '';
            },
            // Cập nhật ảnh đại diện ở cả ft_user và ft_profile để mọi nơi dùng cùng một giá trị.
            setAvatarUrl(url) {
                const value = typeof url === 'string' ? url : '';
                const u = this.getUser();
                if (u) { u.avatarUrl = value; this.save(null, u); }
                const p = this.getProfile();
                if (p) { p.avatarUrl = value; this.saveProfile(p); }
            },
            getProfile() { try { return JSON.parse(localStorage.getItem('ft_profile') || 'null'); } catch { return null; } },
            saveProfile(p) { localStorage.setItem('ft_profile', JSON.stringify(p)); },
            authHeaders() {
                return {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + this.getToken()
                };
            },
            clear() {
                localStorage.removeItem('ft_jwt');
                localStorage.removeItem('ft_user');
                localStorage.removeItem('ft_profile');
                localStorage.removeItem('ft_role');
                localStorage.removeItem('ft_token');
            }
        };

        // Ảnh đại diện của mình ở thanh bên và ô soạn bài; chưa có ảnh thì hiện chữ cái đầu.
        function updateMyAvatarUi(displayName) {
            const name = displayName || localStorage.getItem('ft_name_override') || Auth.displayName();
            const letters = Auth.initials(name);
            const url = Auth.currentAvatarUrl();
            applyAvatarToElement(document.getElementById('sidebar-avatar'), url, letters);
            applyAvatarToElement(document.getElementById('compose-avatar-initials'), url, letters);
        }

        // ── applyAuthState: cập nhật UI theo trạng thái đăng nhập ──
        function applyAuthState() {
            const loggedIn = Auth.isLoggedIn();
            document.getElementById('sidebar-guest').style.display = loggedIn ? 'none' : 'flex';
            document.getElementById('sidebar-user').style.display = loggedIn ? 'flex' : 'none';
            const composeBox = document.getElementById('compose-box');
            if (composeBox) composeBox.style.display = loggedIn ? 'flex' : 'none';

            if (loggedIn) {
                const u = Auth.getUser() || {};
                const nameOverride = localStorage.getItem('ft_name_override');
                // Dữ liệu ft_user được chuẩn hóa camelCase trong Auth.
                const displayName = nameOverride || Auth.displayName(u);
                const handle = u.username || '';
                document.getElementById('sidebar-name').textContent = displayName;
                document.getElementById('sidebar-handle').textContent = '@' + handle;
                updateMyAvatarUi(displayName);
                // Nếu đang ở trang profile, render luôn
                if (document.getElementById('page-profile').classList.contains('active')) {
                    fetchAndRenderProfile();
                }
            }
            // Menu Quản trị: mặc định ẨN, chỉ hiện khi tài khoản hiện tại là admin.
            // Khóa 'ft_role' cũ có thể còn sót từ phiên trước (gây hiện menu sai) nên xóa đi, không dùng nữa.
            localStorage.removeItem('ft_role');
            const adminWrap = document.getElementById('nav-admin-wrap');
            if (adminWrap) adminWrap.style.display = Auth.isAdmin() ? 'block' : 'none';
        }

        // ── Mở auth modal ──────────────────────────────────────────────
        function openAuthModal(tab) {
            switchAuthTab(tab || 'login');
            clearMsgs();
            document.getElementById('auth-modal').classList.add('open');
            document.body.style.overflow = 'hidden';
        }

        function closeAuthModal() {
            document.getElementById('auth-modal').classList.remove('open');
            document.body.style.overflow = '';
            _pendingPage = null;
        }

        function handleModalBgClick(e) {
            if (e.target === document.getElementById('auth-modal')) closeAuthModal();
        }

        function requireLogin(pageId) {
            if (Auth.isLoggedIn()) {
                showPage(pageId);
            } else {
                _pendingPage = pageId;
                openAuthModal('login');
            }
        }

        function switchAuthTab(tab) {
            ['login', 'register'].forEach(t => {
                document.getElementById('apanel-' + t).classList.toggle('active', t === tab);
                document.getElementById('atab-' + t).classList.toggle('active', t === tab);
            });
            clearMsgs();
        }

        function clearMsgs() {
            ['login-msg', 'reg-msg'].forEach(id => {
                const el = document.getElementById(id);
                if (el) { el.className = 'auth-msg'; el.textContent = ''; }
            });
        }

        function showMsg(id, text, type) {
            const el = document.getElementById(id);
            el.className = 'auth-msg ' + type;
            el.textContent = text;
        }

        async function doLogin() {
            clearMsgs();
            const username = document.getElementById('li-username').value.trim();
            const password = document.getElementById('li-password').value;
            if (!username || !password) { showMsg('login-msg', 'Vui lòng nhập đầy đủ thông tin.', 'error'); return; }
            const btn = document.getElementById('li-btn');
            btn.disabled = true; btn.textContent = 'Đang đăng nhập…';
            try {
                const res = await fetch(API_BASE + '/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ Username: username, Password: password })
                });
                const data = await res.json();
                if (res.ok) {
                    Auth.save(data.token, data);
                    // Vai trò đã được Auth.save() lưu trong ft_user từ phản hồi của máy chủ.
                    closeAuthModal();
                    location.reload();
                 } else {
                    showMsg('login-msg', data.error || data.message || 'Đăng nhập thất bại.', 'error');
                }
            } catch {
                showMsg('login-msg', 'Không kết nối được API. Kiểm tra server đang chạy chưa.', 'error');
            } finally {
                btn.disabled = false; btn.textContent = 'Đăng nhập';
            }
        }

        async function doRegister() {
            clearMsgs();
            const fullname = document.getElementById('re-fullname').value.trim();
            const username = document.getElementById('re-username').value.trim();
            const email = document.getElementById('re-email').value.trim();
            const password = document.getElementById('re-password').value;
            const confirmPassword = document.getElementById('re-confirm').value;
            if (!fullname || !username || !email || !password) { showMsg('reg-msg', 'Vui lòng điền đầy đủ tất cả các trường.', 'error'); return; }
            if (password.length < 6) { showMsg('reg-msg', 'Mật khẩu phải có ít nhất 6 ký tự.', 'error'); return; }
            if (password !== confirmPassword) { showMsg('reg-msg', 'Mật khẩu nhập lại không khớp.', 'error'); return; }
            const btn = document.getElementById('re-btn');
            btn.disabled = true; btn.textContent = 'Đang tạo tài khoản…';
            try {
                const res = await fetch(API_BASE + '/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ Username: username, Password: password, ConfirmPassword: confirmPassword, Email: email, FullName: fullname })
                });
                const data = await res.json();
                if (res.ok || res.status === 201) {
                    Auth.save(data.token, data);
                    const name = data.fullName || data.username || '';
                    showMsg('reg-msg', `Chào mừng ${name}! 🎉`, 'success');
                    setTimeout(() => {
                        closeAuthModal();
                        location.reload();
                    }, 1000);
                } else {
                    showMsg('reg-msg', data.error || data.message || 'Đăng ký thất bại.', 'error');
                }
            } catch {
                showMsg('reg-msg', 'Không kết nối được API. Kiểm tra server đang chạy chưa.', 'error');
            } finally {
                btn.disabled = false; btn.textContent = 'Tạo tài khoản';
            }
        }

        function doLogout() {
            Auth.clear();
            location.reload();
        }

        document.addEventListener('keydown', e => {
            if (e.key !== 'Enter' || !document.getElementById('auth-modal').classList.contains('open')) return;
            document.getElementById('apanel-login').classList.contains('active') ? doLogin() : doRegister();
        });

        // ═══════════════════════════════════════════════════════════
        //  AUTH REQUIRED POPUP
        // ═══════════════════════════════════════════════════════════
        let _popupTimer = null;
        function showAuthPopup(msg) {
            const popup = document.getElementById('auth-required-popup');
            document.getElementById('popup-msg-text').textContent = msg || 'Bạn cần đăng nhập để tiếp tục';
            popup.classList.add('show');
            clearTimeout(_popupTimer);
            _popupTimer = setTimeout(hideAuthPopup, 4000);
        }
        function hideAuthPopup() {
            document.getElementById('auth-required-popup').classList.remove('show');
        }
