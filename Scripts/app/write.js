// Foodie – Scripts/app/write.js
// Trang viết bài / đăng review (recipe, photo, location).
// Phụ thuộc: API_BASE, Auth, readFileAsBase64 (utils.js), openAuthModal (auth.js), loadFeed (feed.js).

        // ═══════════════════════════════════════════════════════════
        //  WRITE POST ENGINE
        // ═══════════════════════════════════════════════════════════

        let _writeType = 'recipe'; // loại bài đang chọn

        // Ghi đè selectType để track loại + show/hide section phụ
        function selectType(el, type) {
            _writeType = type;
            document.querySelectorAll('.write-type-btn').forEach(b => b.classList.remove('active'));
            el.classList.add('active');

            // Ẩn cả 2 form trước
            document.getElementById('write-form-recipe').style.display = 'none';
            document.getElementById('write-form-review').style.display = 'none';

            if (type === 'review') {
                document.getElementById('write-form-review').style.display = 'flex';
            } else {
                document.getElementById('write-form-recipe').style.display = 'flex';
                // Ẩn/hiện section tuỳ loại
                document.getElementById('wr-recipe-extra').style.display = (type === 'recipe') ? 'contents' : 'none';
                document.getElementById('wr-location-extra').style.display = (type === 'location') ? 'contents' : 'none';
                // Đổi placeholder tiêu đề
                const titleInput = document.getElementById('wr-title');
                if (type === 'recipe') titleInput.placeholder = 'Ví dụ: Bún bò Huế chuẩn vị mẹ nấu';
                if (type === 'recipe') populateWriteCategories();
                if (type === 'photo') titleInput.placeholder = 'Tiêu đề bài viết hoặc caption…';
                if (type === 'location') titleInput.placeholder = 'Tên địa điểm ăn uống yêu thích…';
            }
        }

        // Danh mục cho form công thức: lấy từ API (cùng danh sách mà server dùng để kiểm tra).
        async function populateWriteCategories() {
            const sel = document.getElementById('wr-category');
            const hint = document.getElementById('wr-category-hint');
            if (!sel || sel.dataset.loaded === '1') return;
            if (hint) hint.textContent = 'Đang tải danh mục…';
            try {
                const data = await getCategoriesCached();
                const keep = sel.value;
                sel.innerHTML = '<option value="">-- Chọn danh mục --</option>' +
                    data.items.map(c => '<option value="' + escapeHtml(c.slug) + '">' + escapeHtml(c.emoji + ' ' + c.name) + '</option>').join('');
                sel.value = keep;
                sel.dataset.loaded = '1';
                if (hint) hint.textContent = data.items.length ? 'Công thức sẽ hiện ở mục Khám phá và Công thức theo danh mục này.' : 'Chưa có danh mục nào trong hệ thống.';
            } catch (e) {
                if (hint) hint.innerHTML = 'Không tải được danh mục. <a href="#" onclick="event.preventDefault();populateWriteCategories()">Thử lại</a>';
            }
        }

        // Star picker đa nhóm
        function setStarGroup(groupId, n) {
            const picker = document.getElementById(groupId);
            if (!picker) return;
            picker.dataset.val = n;
            const spans = picker.querySelectorAll('span');
            spans.forEach((s, i) => {
                s.textContent = i < n ? '★' : '☆';
                s.style.color = i < n ? '#F4A96A' : '#ccc';
            });
        }

        // Khởi tạo star pickers về 5 sao
        ['sp-taste', 'sp-price', 'sp-space', 'sp-service'].forEach(id => setStarGroup(id, 5));

        // Helper hiển thị status
        function showStatus(elId, msg, ok) {
            const el = document.getElementById(elId);
            if (!el) return;
            el.textContent = msg;
            el.className = ok ? 'status-ok' : 'status-err';
            el.style.display = 'block';
            if (ok) setTimeout(() => { el.style.display = 'none'; }, 4000);
        }

        function previewWriteImage(input, previewId) {
            const file = input.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                const img = document.getElementById(previewId);
                img.src = e.target.result;
                img.style.display = 'block';
                const zone = input.nextElementSibling;
                if (zone) zone.textContent = '✅ ' + file.name;
            };
            reader.readAsDataURL(file);
        }
        async function submitPost() {
            if (!Auth.isLoggedIn()) { openAuthModal('login'); return; }

            const title = (document.getElementById('wr-title')?.value || '').trim();
            const content = (document.getElementById('wr-content')?.value || '').trim();

            if (!title && !content) {
                showStatus('wr-submit-status', '⚠️ Vui lòng nhập tiêu đề hoặc nội dung.', false);
                return;
            }
            if (_writeType === 'location' && !document.getElementById('wr-loc-name')?.value.trim()) {
                showStatus('wr-submit-status', '⚠️ Vui lòng nhập tên địa điểm.', false);
                return;
            }

            let recipeData = null;
            if (_writeType === 'recipe') {
                const ingredients = (document.getElementById('wr-ingredients')?.value || '').split('\n').map(s => s.trim()).filter(Boolean);
                const steps = (document.getElementById('wr-steps')?.value || '').split('\n').map(s => s.trim()).filter(Boolean);
                recipeData = JSON.stringify({
                    cookTime: document.getElementById('wr-cook-time')?.value.trim() || '',
                    servings: document.getElementById('wr-servings')?.value.trim() || '',
                    difficulty: document.getElementById('wr-difficulty')?.value || 'Dễ',
                    ingredients, steps
                });
            }

            const payload = {
                postType: _writeType,
                title: title || null,
                content: content || null,
                recipeData: recipeData,
                locationName: _writeType === 'location' ? (document.getElementById('wr-loc-name')?.value.trim() || null) : null,
                locationAddress: _writeType === 'location' ? (document.getElementById('wr-loc-addr')?.value.trim() || null) : null,
            };

            const btn = document.getElementById('wr-submit-btn');
            btn.disabled = true;
            btn.textContent = 'Đang đăng…';

            try {
                const token = Auth.getToken();
                if (!token) { openAuthModal('login'); return; }

                const res = await fetch(`${API_BASE}/api/posts`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify(payload)
                });
                const json = await res.json();

                if (!res.ok) {
                    showStatus('wr-submit-status', '❌ ' + (json.message || json.error || 'Đăng thất bại. HTTP ' + res.status), false);
                    return;
                }

                // Upload ảnh nếu có chọn file
                const imageFileInput = document.getElementById('wr-image-file');
                if (imageFileInput?.files?.[0] && json.data?.id) {
                    const imgData = await readFileAsBase64(imageFileInput);
                    if (imgData) {
                        await fetch(`${API_BASE}/api/posts/${json.data.id}/images/upload`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                            body: JSON.stringify({ base64: imgData.base64, mimeType: imgData.type, fileName: imgData.name, displayOrder: 0 })
                        }).catch(() => { });
                    }
                }

                showStatus('wr-submit-status', '✅ Đăng bài thành công!', true);

                // Reset form
                ['wr-title', 'wr-content', 'wr-ingredients', 'wr-steps', 'wr-cook-time', 'wr-servings', 'wr-loc-name', 'wr-loc-addr']
                    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
                const fi = document.getElementById('wr-image-file'); if (fi) fi.value = '';
                const pr = document.getElementById('wr-preview'); if (pr) { pr.src = ''; pr.style.display = 'none'; }

                setTimeout(() => { showPage('home'); loadFeed('foryou'); }, 1200);

            } catch (err) {
                showStatus('wr-submit-status', '❌ Lỗi: ' + err.message, false);
            } finally {
                btn.disabled = false;
                btn.textContent = 'Đăng bài ✓';
            }
        }

        // Override submitPost để dùng file upload
        const _origSubmitPost = submitPost;
        submitPost = async function () {
            if (!Auth.isLoggedIn()) { openAuthModal('login'); return; }

            const title = (document.getElementById('wr-title')?.value || '').trim();
            const content = (document.getElementById('wr-content')?.value || '').trim();

            if (!title && !content) {
                showStatus('wr-submit-status', '⚠️ Vui lòng nhập tiêu đề hoặc nội dung.', false); return;
            }
            if (_writeType === 'location' && !document.getElementById('wr-loc-name')?.value.trim()) {
                showStatus('wr-submit-status', '⚠️ Vui lòng nhập tên địa điểm.', false); return;
            }
            // Công thức phải có danh mục (khi hệ thống có danh mục để chọn); server vẫn kiểm tra lại.
            const catSel = document.getElementById('wr-category');
            const category = (_writeType === 'recipe' && catSel) ? catSel.value : '';
            if (_writeType === 'recipe' && catSel && catSel.options.length > 1 && !category) {
                showStatus('wr-submit-status', '⚠️ Vui lòng chọn danh mục cho công thức.', false); return;
            }

            let recipeData = null;
            if (_writeType === 'recipe') {
                const ingredients = (document.getElementById('wr-ingredients')?.value || '').split('\n').map(s => s.trim()).filter(Boolean);
                const steps = (document.getElementById('wr-steps')?.value || '').split('\n').map(s => s.trim()).filter(Boolean);
                recipeData = JSON.stringify({
                    cookTime: document.getElementById('wr-cook-time')?.value.trim() || '',
                    servings: document.getElementById('wr-servings')?.value.trim() || '',
                    difficulty: document.getElementById('wr-difficulty')?.value || 'Dễ',
                    ingredients, steps
                });
            }

            const payload = {
                postType: _writeType,
                title: title || null,
                content: content || null,
                recipeData: recipeData,
                locationName: _writeType === 'location' ? (document.getElementById('wr-loc-name')?.value.trim() || null) : null,
                locationAddress: _writeType === 'location' ? (document.getElementById('wr-loc-addr')?.value.trim() || null) : null,
                category: (_writeType === 'recipe' && category) ? category : null
            };

            const btn = document.getElementById('wr-submit-btn');
            btn.disabled = true; btn.textContent = 'Đang đăng…';

            try {
                const res = await fetch(`${API_BASE}/api/posts`, {
                    method: 'POST', headers: Auth.authHeaders(), body: JSON.stringify(payload)
                });
                const json = await res.json();
                if (!res.ok) { showStatus('wr-submit-status', '❌ ' + (json.message || json.error || 'Đăng thất bại.'), false); return; }

                // Upload ảnh nếu có
                const imageFile = await readFileAsBase64(document.getElementById('wr-image-file'));
                if (imageFile && json.data?.id) {
                    await fetch(`${API_BASE}/api/posts/${json.data.id}/images/upload`, {
                        method: 'POST', headers: Auth.authHeaders(),
                        body: JSON.stringify({ base64: imageFile.base64, mimeType: imageFile.type, fileName: imageFile.name, displayOrder: 0 })
                    }).catch(() => { });
                }

                showStatus('wr-submit-status', '✅ Đăng bài thành công!', true);
                // Reset form
                ['wr-title', 'wr-content', 'wr-ingredients', 'wr-steps', 'wr-cook-time', 'wr-servings', 'wr-loc-name', 'wr-loc-addr'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
                if (catSel) catSel.value = '';
                const fi = document.getElementById('wr-image-file'); if (fi) fi.value = '';
                const pr = document.getElementById('wr-preview'); if (pr) { pr.src = ''; pr.style.display = 'none'; }

                setTimeout(() => { showPage('home'); loadFeed('foryou'); }, 1200);
            } catch (err) {
                showStatus('wr-submit-status', '❌ Lỗi: ' + err.message, false);
            } finally {
                btn.disabled = false; btn.textContent = 'Đăng bài ✓';
            }
        };
        // ── ĐĂNG REVIEW QUÁN ─────────────────────────────────────────
        // Luồng: (1) /api/restaurants/submit tìm/tạo quán + lưu 4 tiêu chí,
        //        (2) /api/posts tạo bài review GẮN restaurantId để hiện ở chi tiết nhà hàng,
        //        (3) upload lần lượt từng ảnh vào bài (DisplayOrder theo thứ tự chọn).
        const REVIEW_MAX_IMAGES = 6;
        const REVIEW_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
        const REVIEW_PRICE_BANDS = {
            '<50k': { min: 0, max: 50000 },
            '50k-100k': { min: 50000, max: 100000 },
            '100k-200k': { min: 100000, max: 200000 },
            '200k+': { min: 200000, max: null }
        };
        let _rvFiles = []; // [{ file, url }]

        function renderReviewPreviews() {
            const box = document.getElementById('rv-previews');
            if (!box) return;
            box.innerHTML = _rvFiles.map((item, i) =>
                '<div class="rv-preview-item"><img src="' + item.url + '" alt="Ảnh ' + (i + 1) + '" />' +
                '<button type="button" class="rv-preview-remove" aria-label="Bỏ ảnh ' + (i + 1) + '" onclick="removeReviewImage(' + i + ')">✕</button>' +
                (i === 0 ? '<span class="rv-preview-badge">Ảnh bìa</span>' : '') + '</div>').join('');
        }

        function addReviewImages(input) {
            const picked = Array.from((input && input.files) || []);
            const problems = [];
            picked.forEach(file => {
                if (!/^image\//i.test(file.type)) { problems.push(file.name + ': không phải ảnh'); return; }
                if (file.size > REVIEW_MAX_IMAGE_BYTES) { problems.push(file.name + ': lớn hơn 5MB'); return; }
                if (_rvFiles.length >= REVIEW_MAX_IMAGES) { problems.push('Chỉ chọn tối đa ' + REVIEW_MAX_IMAGES + ' ảnh'); return; }
                if (_rvFiles.some(x => x.file.name === file.name && x.file.size === file.size && x.file.lastModified === file.lastModified)) return;
                _rvFiles.push({ file: file, url: URL.createObjectURL(file) });
            });
            if (input) input.value = ''; // cho phép chọn lại cùng một tệp
            renderReviewPreviews();
            if (problems.length) showStatus('rv-submit-status', '⚠️ ' + Array.from(new Set(problems)).join('; '), false);
        }

        function removeReviewImage(index) {
            const item = _rvFiles[index];
            if (item) URL.revokeObjectURL(item.url);
            _rvFiles.splice(index, 1);
            renderReviewPreviews();
        }

        function clearReviewImages() {
            _rvFiles.forEach(x => URL.revokeObjectURL(x.url));
            _rvFiles = [];
            renderReviewPreviews();
        }

        function fileToBase64(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = e => resolve(String(e.target.result).split(',')[1]);
                reader.onerror = () => reject(new Error('Không đọc được tệp ' + file.name));
                reader.readAsDataURL(file);
            });
        }

        // Dán "16.047079, 108.206230" (sao chép từ Google Maps) vào ô vĩ độ -> tự tách hai ô.
        function handleCoordinatePaste(event) {
            const text = ((event.clipboardData || window.clipboardData).getData('text') || '').trim();
            const m = text.match(/^(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)$/);
            if (!m) return; // không phải cặp tọa độ -> để trình duyệt dán bình thường
            event.preventDefault();
            document.getElementById('rv-lat').value = m[1].replace(',', '.');
            document.getElementById('rv-lng').value = m[2].replace(',', '.');
        }

        function useCurrentLocationForReview() {
            const btn = document.getElementById('rv-geo-btn');
            if (!navigator.geolocation) { showStatus('rv-submit-status', '⚠️ Trình duyệt không hỗ trợ định vị. Hãy nhập tọa độ thủ công.', false); return; }
            btn.disabled = true;
            navigator.geolocation.getCurrentPosition(pos => {
                document.getElementById('rv-lat').value = pos.coords.latitude.toFixed(6);
                document.getElementById('rv-lng').value = pos.coords.longitude.toFixed(6);
                btn.disabled = false;
                showStatus('rv-submit-status', '✅ Đã lấy vị trí hiện tại. Chỉ dùng nếu bạn đang đứng tại quán.', true);
            }, () => {
                btn.disabled = false;
                showStatus('rv-submit-status', '⚠️ Không lấy được vị trí. Hãy cho phép định vị hoặc nhập tọa độ thủ công.', false);
            }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
        }

        // Đọc & kiểm tra tọa độ: trả { ok, lat, lng, message }.
        function readReviewCoordinates() {
            const latRaw = (document.getElementById('rv-lat')?.value || '').trim().replace(',', '.');
            const lngRaw = (document.getElementById('rv-lng')?.value || '').trim().replace(',', '.');
            if (!latRaw && !lngRaw) return { ok: true, lat: null, lng: null };
            if (!latRaw || !lngRaw) return { ok: false, message: 'Hãy nhập cả vĩ độ và kinh độ (hoặc để trống cả hai).' };
            const lat = Number(latRaw), lng = Number(lngRaw);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { ok: false, message: 'Tọa độ phải là số, ví dụ 16.047079 và 108.206230.' };
            if (lat < -90 || lat > 90) return { ok: false, message: 'Vĩ độ phải nằm trong khoảng -90 đến 90.' };
            if (lng < -180 || lng > 180) return { ok: false, message: 'Kinh độ phải nằm trong khoảng -180 đến 180.' };
            return { ok: true, lat: lat, lng: lng };
        }

        // Điền sẵn form khi bấm "Viết review" từ trang chi tiết nhà hàng.
        function prefillReviewForm(r) {
            if (!r) return;
            const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = (v === null || v === undefined) ? '' : v; };
            set('rv-name', r.name); set('rv-address', r.address); set('rv-city', r.city); set('rv-district', r.district);
            set('rv-cuisine', r.cuisine); set('rv-phone', r.phone);
            set('rv-lat', typeof r.latitude === 'number' ? r.latitude : '');
            set('rv-lng', typeof r.longitude === 'number' ? r.longitude : '');
            if (r.openTime && r.closeTime) { set('rv-open-time', String(r.openTime).substring(0, 5)); set('rv-close-time', String(r.closeTime).substring(0, 5)); }
        }

        async function submitReview() {
            if (!Auth.isLoggedIn()) { openAuthModal('login'); return; }
            const val = id => (document.getElementById(id)?.value || '').trim();

            const restaurantName = val('rv-name');
            const address = val('rv-address');
            const city = val('rv-city');
            const district = val('rv-district');
            const cuisine = val('rv-cuisine');
            const phone = val('rv-phone');
            const priceRange = document.getElementById('rv-price')?.value || '';
            const openTime = val('rv-open-time');
            const closeTime = val('rv-close-time');
            const title = val('rv-title');
            const content = val('rv-content');

            if (!restaurantName) { showStatus('rv-submit-status', '⚠️ Vui lòng nhập tên quán.', false); return; }
            if (restaurantName.length > 200) { showStatus('rv-submit-status', '⚠️ Tên quán tối đa 200 ký tự.', false); return; }
            if (!address) { showStatus('rv-submit-status', '⚠️ Vui lòng nhập địa chỉ quán.', false); return; }
            if (address.length > 500) { showStatus('rv-submit-status', '⚠️ Địa chỉ tối đa 500 ký tự.', false); return; }
            if (content.length > 4000) { showStatus('rv-submit-status', '⚠️ Nhận xét tối đa 4000 ký tự.', false); return; }
            if (!!openTime !== !!closeTime) { showStatus('rv-submit-status', '⚠️ Hãy nhập cả giờ mở và giờ đóng cửa (hoặc để trống cả hai).', false); return; }
            const coords = readReviewCoordinates();
            if (!coords.ok) { showStatus('rv-submit-status', '⚠️ ' + coords.message, false); return; }

            const ratingOf = id => parseInt(document.getElementById(id)?.dataset.val || '5', 10);
            const ratingTaste = ratingOf('sp-taste'), ratingPrice = ratingOf('sp-price');
            const ratingSpace = ratingOf('sp-space'), ratingService = ratingOf('sp-service');
            const band = REVIEW_PRICE_BANDS[priceRange] || null;

            const btn = document.getElementById('rv-submit-btn');
            btn.disabled = true;
            btn.textContent = 'Đang đăng…';

            try {
                // Bước 1: tìm/tạo nhà hàng + lưu 4 tiêu chí. Không nuốt lỗi.
                const restaurantRes = await fetch(`${API_BASE}/api/restaurants/submit`, {
                    method: 'POST',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({
                        name: restaurantName, address: address,
                        city: city || null, district: district || null, cuisine: cuisine || null, phone: phone || null,
                        priceRange: priceRange || null,
                        priceMin: band ? band.min : null, priceMax: band ? band.max : null,
                        latitude: coords.lat, longitude: coords.lng,
                        openTime: openTime ? openTime + ':00' : null, closeTime: closeTime ? closeTime + ':00' : null,
                        ratingTaste, ratingPrice, ratingSpace, ratingService,
                        content: content || null
                    })
                });
                const restaurantJson = await restaurantRes.json().catch(() => ({}));
                if (!restaurantRes.ok) {
                    const message = restaurantJson.message || restaurantJson.error || `Không thể lưu đánh giá (HTTP ${restaurantRes.status}).`;
                    showStatus('rv-submit-status', '❌ ' + message, false);
                    if (restaurantRes.status === 401) openAuthModal('login');
                    return;
                }
                const restaurantId = restaurantJson.data && restaurantJson.data.restaurantId;

                // Bước 2: bài review gắn RestaurantId (để hiện trong chi tiết nhà hàng) + hiện ở feed.
                const postRes = await fetch(`${API_BASE}/api/posts`, {
                    method: 'POST',
                    headers: Auth.authHeaders(),
                    body: JSON.stringify({
                        postType: 'review',
                        title: title || `Review: ${restaurantName}`,
                        content: content || null,
                        locationName: restaurantName,
                        locationAddress: address,
                        restaurantId: restaurantId || null
                    })
                });
                const postJson = await postRes.json().catch(() => ({}));
                if (!postRes.ok) {
                    showStatus('rv-submit-status', '⚠️ Điểm đánh giá đã được lưu, nhưng bài review chưa đăng được: ' +
                        (postJson.message || postJson.error || `HTTP ${postRes.status}`), false);
                    return;
                }

                // Bước 3: upload từng ảnh theo thứ tự; báo lỗi từng ảnh, không nuốt.
                const postId = postJson.data && postJson.data.id;
                const failed = [];
                if (postId) {
                    for (let i = 0; i < _rvFiles.length; i++) {
                        const file = _rvFiles[i].file;
                        try {
                            const base64 = await fileToBase64(file);
                            const imgRes = await fetch(`${API_BASE}/api/posts/${postId}/images/upload`, {
                                method: 'POST',
                                headers: Auth.authHeaders(),
                                body: JSON.stringify({ base64: base64, mimeType: file.type, fileName: file.name, displayOrder: i })
                            });
                            if (!imgRes.ok) failed.push(file.name + ' (HTTP ' + imgRes.status + ')');
                        } catch (imgErr) {
                            failed.push(file.name + ' (' + imgErr.message + ')');
                        }
                    }
                }

                resetReviewForm();
                if (failed.length) {
                    showStatus('rv-submit-status', '⚠️ Đã đăng review nhưng chưa tải được ảnh: ' + failed.join(', '), false);
                } else {
                    showStatus('rv-submit-status', '✅ Đã đăng review thành công!', true);
                }

                // Chuyển tới chi tiết nhà hàng để người dùng thấy ngay bài vừa đăng.
                setTimeout(() => {
                    showPage('reviews');
                    if (typeof loadRestaurantDirectory === 'function') loadRestaurantDirectory(restaurantName);
                    if (restaurantId && typeof openRestaurantDetail === 'function') openRestaurantDetail(restaurantId);
                    if (typeof loadFeed === 'function') loadFeed('foryou');
                }, failed.length ? 2500 : 900);

            } catch (err) {
                showStatus('rv-submit-status', '❌ Lỗi kết nối: ' + err.message, false);
            } finally {
                btn.disabled = false;
                btn.textContent = 'Đăng review ✓';
            }
        }

        // Reset form sau khi đăng xong
        function resetWriteForm() {
            ['wr-title', 'wr-content', 'wr-ingredients', 'wr-steps',
                'wr-cook-time', 'wr-servings', 'wr-loc-name', 'wr-loc-addr', 'wr-image-url']
                .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
        }
        function resetReviewForm() {
            ['rv-name', 'rv-address', 'rv-city', 'rv-district', 'rv-cuisine', 'rv-phone', 'rv-open-time', 'rv-close-time',
                'rv-lat', 'rv-lng', 'rv-title', 'rv-content']
                .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
            document.getElementById('rv-price').value = '';
            ['sp-taste', 'sp-price', 'sp-space', 'sp-service'].forEach(id => setStarGroup(id, 5));
            clearReviewImages();
        }
