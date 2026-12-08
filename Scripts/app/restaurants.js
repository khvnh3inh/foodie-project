// Foodie – danh sách nhà hàng dùng dữ liệu thật từ Restaurant API.
// Giữ nguyên các class CSS hiện có; không dùng bản ghi giả khi API lỗi hoặc rỗng.

(function () {
    'use strict';

    function text(value, emptyLabel) {
        return value === null || value === undefined || String(value).trim() === ''
            ? (emptyLabel || 'Chưa cập nhật') : escapeHtml(String(value));
    }

    function money(value) {
        return new Intl.NumberFormat('vi-VN').format(value) + 'đ';
    }

    function hasNum(v) { return v !== null && v !== undefined && Number.isFinite(Number(v)); }

    function priceLabel(restaurant) {
        if (hasNum(restaurant.priceMin) && hasNum(restaurant.priceMax)) {
            return money(restaurant.priceMin) + ' – ' + money(restaurant.priceMax);
        }
        if (hasNum(restaurant.priceMax)) return 'Tối đa ' + money(restaurant.priceMax);
        if (hasNum(restaurant.priceMin)) return 'Từ ' + money(restaurant.priceMin);
        return restaurant.priceRange ? escapeHtml(restaurant.priceRange) : 'Chưa cập nhật giá';
    }

    function timeLabel(restaurant) {
        if (restaurant.openTime && restaurant.closeTime) {
            const start = String(restaurant.openTime).substring(0, 5);
            const end = String(restaurant.closeTime).substring(0, 5);
            const status = restaurant.isOpenNow ? 'Đang mở' : 'Đã đóng';
            return { text: status + ' · ' + start + '–' + end, open: !!restaurant.isOpenNow };
        }
        if (restaurant.openingHours) return { text: 'Giờ mở cửa · ' + restaurant.openingHours, open: null };
        return { text: 'Chưa cập nhật giờ mở cửa', open: null };
    }

    function starLabel(rating) {
        const value = Number(rating || 0);
        const rounded = Math.max(0, Math.min(5, Math.round(value)));
        return '★'.repeat(rounded) + '☆'.repeat(5 - rounded) + ' ' + value.toFixed(1);
    }

    function mapLink(restaurant) {
        if (typeof restaurant.latitude !== 'number' || typeof restaurant.longitude !== 'number') return '';
        if (restaurant.latitude < -90 || restaurant.latitude > 90 || restaurant.longitude < -180 || restaurant.longitude > 180) return '';
        const url = 'https://www.google.com/maps?q=' + encodeURIComponent(restaurant.latitude + ',' + restaurant.longitude);
        return '<a class="review-maps-link" href="' + url + '" target="_blank" rel="noopener noreferrer">Mở Maps ↗</a>';
    }

    function reviewCard(restaurant) {
        const coverUrl = safeImageUrl(restaurant.coverImageUrl);
        const cover = coverUrl
            ? '<img src="' + escapeHtml(coverUrl) + '" alt="Ảnh ' + text(restaurant.name, 'nhà hàng') + '" style="width:100%;height:100%;object-fit:cover;border-radius:10px;" loading="lazy" onerror="this.style.display=\'none\';" />'
            : '🍽️';
        const hours = timeLabel(restaurant);
        const hoursClass = hours.open === true ? 'review-open' : (hours.open === false ? 'review-closed' : 'review-open');
        const cuisine = [restaurant.cuisine, restaurant.district, restaurant.city].filter(Boolean).map(escapeHtml).join(' · ');
        const tags = Array.isArray(restaurant.tags) ? restaurant.tags : [];
        const tagsHtml = tags.length
            ? '<div class="review-tags">' + tags.map(tag => '<span class="review-tag">' + escapeHtml(tag) + '</span>').join('') + '</div>'
            : '';
        const address = restaurant.address || '';
        const rid = Number(restaurant.restaurantId);
        const distance = typeof restaurant.distanceKm === 'number'
            ? ' · ' + (restaurant.distanceKm < 1 ? Math.round(restaurant.distanceKm * 1000) + 'm' : restaurant.distanceKm.toFixed(1) + 'km') : '';
        return '<div class="review-item" data-restaurant-id="' + rid + '" role="button" tabindex="0" aria-label="Xem chi tiết ' + escapeHtml(restaurant.name || 'nhà hàng') + '" ' +
            'onclick="openRestaurantDetail(' + rid + ')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();openRestaurantDetail(' + rid + ')}">' +
            '<div class="review-thumb img-warm">' + cover + '</div>' +
            '<div class="review-content">' +
            '<div class="review-item-header"><div><div class="review-item-name">' + text(restaurant.name) + '</div>' +
            '<div class="review-item-cuisine">' + (cuisine || 'Ẩm thực chưa cập nhật') + escapeHtml(distance) + '</div></div>' +
            '<div style="text-align:right"><div style="font-size:14px;color:#F4A96A;font-weight:500;">' + starLabel(restaurant.avgRating) + '</div>' +
            '<div class="review-price">' + priceLabel(restaurant) + '</div></div></div>' +
            '<div class="review-addr-row"><span class="review-addr">' + text(address, 'Chưa cập nhật địa chỉ') + '</span>' +
            '<span class="' + hoursClass + '">' + escapeHtml(hours.text) + '</span>' + mapLink(restaurant).replace('<a ', '<a onclick="event.stopPropagation()" ') + '</div>' +
            tagsHtml + '</div></div>';
    }

    const dirState = { q: '', filter: 'all', page: 1, limit: 20, total: 0, loaded: 0, requestId: 0, lat: null, lng: null };

    function dirParams(page) {
        const params = new URLSearchParams({ page: String(page), limit: String(dirState.limit), sort: 'rating' });
        if (dirState.q) params.set('q', dirState.q);
        switch (dirState.filter) {
            case 'five': params.set('minRating', '4.5'); break;
            case 'open': params.set('openNow', 'true'); break;
            case 'cheap': params.set('maxPrice', '50000'); break;
            case 'restaurant': params.set('tag', 'Nhà hàng'); break;
            case 'street': params.set('tag', 'Quán vỉa hè'); break;
            case 'nearby':
                if (dirState.lat !== null && dirState.lng !== null) {
                    params.set('sort', 'distance');
                    params.set('lat', String(dirState.lat));
                    params.set('lng', String(dirState.lng));
                }
                break;
        }
        return params;
    }

    function dirMessage(html) {
        return '<div style="padding:24px;text-align:center;color:var(--ink3);">' + html + '</div>';
    }

    async function fetchDirectoryPage(page, append) {
        const list = document.getElementById('restaurant-review-list');
        if (!list) return;
        const requestId = ++dirState.requestId;
        const oldMore = document.getElementById('rd-dir-more');
        if (append && oldMore) { oldMore.disabled = true; oldMore.textContent = 'Đang tải…'; }
        if (!append) list.innerHTML = dirMessage('Đang tải nhà hàng…');
        try {
            const response = await fetch(API_BASE + '/api/restaurants?' + dirParams(page).toString(), { headers: Auth.authHeaders() });
            const body = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(body.message || body.error || ('HTTP ' + response.status));
            if (requestId !== dirState.requestId) return; // đã có yêu cầu mới hơn
            const restaurants = Array.isArray(body.data) ? body.data : [];
            dirState.page = page;
            dirState.total = Number(body.total) || restaurants.length;
            dirState.loaded = (append ? dirState.loaded : 0) + restaurants.length;
            if (oldMore) oldMore.remove();
            if (!append && restaurants.length === 0) {
                list.innerHTML = dirMessage('Chưa có nhà hàng phù hợp với tìm kiếm hoặc bộ lọc.');
                return;
            }
            const html = restaurants.map(reviewCard).join('');
            if (append) list.insertAdjacentHTML('beforeend', html); else list.innerHTML = html;
            if (dirState.loaded < dirState.total) {
                list.insertAdjacentHTML('beforeend', '<div style="padding:16px;text-align:center;"><button type="button" id="rd-dir-more" class="btn-submit" onclick="loadMoreRestaurants()">Xem thêm (' +
                    (dirState.total - dirState.loaded) + ' quán)</button></div>');
            }
        } catch (error) {
            if (requestId !== dirState.requestId) return;
            if (oldMore) { oldMore.disabled = false; oldMore.textContent = 'Thử lại'; return; }
            list.innerHTML = dirMessage('Không thể tải danh sách nhà hàng: ' + escapeHtml(error.message) +
                '<div style="margin-top:12px;"><button class="btn-submit" onclick="loadRestaurantDirectory()">Thử lại</button></div>');
        }
    }

    function loadRestaurantDirectory(searchText) {
        const input = document.getElementById('restaurant-search-input');
        if (typeof searchText === 'string') { if (input) input.value = searchText; dirState.q = searchText.trim(); }
        else dirState.q = input ? input.value.trim() : '';
        return fetchDirectoryPage(1, false);
    }

    function loadMoreRestaurants() { return fetchDirectoryPage(dirState.page + 1, true); }

    function setReviewFilter(el) {
        const key = el && el.dataset ? el.dataset.reviewFilter : '';
        if (!key) return;
        const activate = () => {
            document.querySelectorAll('.review-filters-bar .pill').forEach(p => p.classList.remove('active'));
            el.classList.add('active');
            dirState.filter = key;
            loadRestaurantDirectory();
        };
        if (key !== 'nearby') { activate(); return; }
        if (!navigator.geolocation) {
            const list = document.getElementById('restaurant-review-list');
            if (list) list.innerHTML = dirMessage('Trình duyệt không hỗ trợ xác định vị trí.');
            return;
        }
        navigator.geolocation.getCurrentPosition(function (position) {
            dirState.lat = position.coords.latitude;
            dirState.lng = position.coords.longitude;
            activate();
        }, function () {
            const list = document.getElementById('restaurant-review-list');
            if (list) list.innerHTML = dirMessage('Không lấy được vị trí hiện tại. Hãy cho phép định vị rồi thử lại.');
        }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
    }

    function featuredCard(restaurant) {
        const coverUrl = safeImageUrl(restaurant.coverImageUrl);
        const cover = coverUrl
            ? '<img src="' + escapeHtml(coverUrl) + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:10px;" loading="lazy" onerror="this.style.display=\'none\';" />'
            : '🍽️';
        const hours = timeLabel(restaurant);
        const distance = typeof restaurant.distanceKm === 'number'
            ? '<span class="resto-dist">' + (restaurant.distanceKm < 1 ? Math.round(restaurant.distanceKm * 1000) + 'm' : restaurant.distanceKm.toFixed(1) + 'km') + '</span>' : '';
        const maps = mapLink(restaurant).replace('class="review-maps-link"', 'onclick="event.stopPropagation()" style="font-size:10px;color:var(--blue);text-decoration:none;"');
        const fid = Number(restaurant.restaurantId);
        return '<div class="resto-item" role="button" tabindex="0" style="cursor:pointer;" onclick="openRestaurantDetail(' + fid + ')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();openRestaurantDetail(' + fid + ')}"><div class="resto-thumb rt1">' + cover + '</div>' +
            '<div style="flex:1;min-width:0;"><div class="resto-name">' + text(restaurant.name) + '</div>' +
            '<div style="font-size:11px;color:#F4A96A;">' + starLabel(restaurant.avgRating) + '</div>' +
            '<div class="resto-meta">' + escapeHtml(hours.text) + '</div></div>' +
            '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">' + distance + maps + '</div></div>';
    }

    function renderExploreRestaurantCard(restaurant, errorMessage) {
        const target = document.getElementById('explore-featured-restaurant');
        if (!target) return;
        target.onclick = null;
        if (errorMessage) {
            target.innerHTML = '<div class="explore-card-img img-green">⚠</div><div class="explore-card-body"><div class="explore-card-title">Không thể tải nhà hàng</div><div class="explore-card-meta">' + escapeHtml(errorMessage) + ' · <a href="#" onclick="event.preventDefault();loadFeaturedRestaurants()">Thử lại</a></div></div>';
            return;
        }
        if (!restaurant) {
            target.innerHTML = '<div class="explore-card-img img-green">🍽️</div><div class="explore-card-body"><div class="explore-card-title">Chưa có nhà hàng công khai</div><div class="explore-card-meta">Dữ liệu sẽ hiển thị khi có nhà hàng trong hệ thống</div></div>';
            return;
        }
        const imageUrl = safeImageUrl(restaurant.coverImageUrl);
        const image = imageUrl
            ? '<img src="' + escapeHtml(imageUrl) + '" alt="' + escapeHtml(restaurant.name || '') + '" loading="lazy" style="width:100%;height:130px;object-fit:cover;" onerror="this.style.display=\'none\';" />'
            : '🍽️';
        const meta = [restaurant.cuisine, restaurant.district, Number(restaurant.avgRating || 0).toFixed(1) + ' ★ · ' + Number(restaurant.reviewCount || 0) + ' đánh giá'].filter(Boolean).map(escapeHtml).join(' · ');
        target.innerHTML = '<div class="explore-card-img img-green">' + image + '</div><div class="explore-card-body"><div class="explore-card-title">' + text(restaurant.name) + '</div><div class="explore-card-meta">' + (meta || 'Thông tin nhà hàng từ database') + '</div></div>';
        target.onclick = function () { openRestaurantDetail(restaurant.restaurantId); };
    }

    async function loadFeaturedRestaurants() {
        const target = document.getElementById('featured-restaurants-list');
        if (!target) return;
        target.innerHTML = '<div style="padding:12px;color:var(--ink3);font-size:12px;">Đang tải nhà hàng…</div>';
        try {
            const response = await fetch(API_BASE + '/api/restaurants/featured?limit=3', { headers: Auth.authHeaders() });
            const body = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(body.message || body.error || ('HTTP ' + response.status));
            const restaurants = Array.isArray(body) ? body : (Array.isArray(body.data) ? body.data : []);
            if (!restaurants.length) {
                target.innerHTML = '<div style="padding:12px;color:var(--ink3);font-size:12px;">Chưa có nhà hàng công khai.</div>';
                renderExploreRestaurantCard(null, null);
                return;
            }
            target.innerHTML = restaurants.map(featuredCard).join('');
            renderExploreRestaurantCard(restaurants[0], null);
        } catch (error) {
            target.innerHTML = '<div style="padding:12px;color:var(--ink3);font-size:12px;">Không thể tải nhà hàng: ' +
                escapeHtml(error.message) + '<div style="margin-top:8px;"><button onclick="loadFeaturedRestaurants()">Thử lại</button></div></div>';
            renderExploreRestaurantCard(null, error.message);
        }
    }

    // Trang bản đồ cũng lấy dữ liệu thật; giữ nguyên các class/style của layout cũ.
    const mapState = {
        query: '', openNow: null, minRating: null, maxPrice: null,
        nearby: false, latitude: null, longitude: null, restaurants: [], selectedId: null, requestId: 0
    };

    function validCoordinates(restaurant) {
        return typeof restaurant.latitude === 'number' && Number.isFinite(restaurant.latitude) &&
            restaurant.latitude >= -90 && restaurant.latitude <= 90 &&
            typeof restaurant.longitude === 'number' && Number.isFinite(restaurant.longitude) &&
            restaurant.longitude >= -180 && restaurant.longitude <= 180;
    }

    function mapPriceNumber(restaurant) {
        if (typeof restaurant.priceMax === 'number') return restaurant.priceMax;
        const raw = String(restaurant.priceRange || '').toLowerCase();
        const matches = Array.from(raw.matchAll(/([\d.,]+)\s*k/g));
        if (matches.length) {
            const values = matches.map(match => Number(match[1].replace(/[.,]/g, '')) * 1000).filter(Number.isFinite);
            return values.length ? Math.max.apply(null, values) : null;
        }
        const numbers = Array.from(raw.matchAll(/\d[\d.,]*/g)).map(match => Number(match[0].replace(/[.,]/g, ''))).filter(Number.isFinite);
        return numbers.length ? Math.max.apply(null, numbers) : null;
    }

    function mapFilterLocal(rows) {
        let result = rows.slice();
        if (mapState.query) {
            const needle = mapState.query.toLocaleLowerCase('vi-VN');
            result = result.filter(r => [r.name, r.address, r.city, r.district, r.cuisine, r.priceRange]
                .concat(Array.isArray(r.tags) ? r.tags : [])
                .filter(Boolean).some(v => String(v).toLocaleLowerCase('vi-VN').includes(needle)));
        }
        if (mapState.openNow === true) result = result.filter(r => r.isOpenNow === true);
        if (mapState.minRating !== null) result = result.filter(r => Number(r.avgRating || 0) >= mapState.minRating);
        if (mapState.maxPrice !== null) {
            result = result.filter(r => {
                const price = mapPriceNumber(r);
                return price !== null && price <= mapState.maxPrice;
            });
        }
        return result;
    }

    function mapCard(restaurant, index) {
        const id = Number(restaurant.restaurantId);
        const coverUrl = safeImageUrl(restaurant.coverImageUrl);
        const thumb = coverUrl
            ? '<img src="' + escapeHtml(coverUrl) + '" alt="" loading="lazy" style="width:54px;height:54px;object-fit:cover;border-radius:12px;" onerror="this.style.display=\'none\';" />'
            : '🍽️';
        const tags = (Array.isArray(restaurant.tags) ? restaurant.tags : []).slice(0, 2);
        if (!tags.length && restaurant.cuisine) tags.push(restaurant.cuisine);
        if (restaurant.openTime && restaurant.closeTime) tags.push(restaurant.isOpenNow ? 'Đang mở' : 'Đã đóng');
        const tagsHtml = tags.slice(0, 3).map(tag => '<span class="map-tag">' + escapeHtml(tag) + '</span>').join('');
        const hours = timeLabel(restaurant);
        const rating = starLabel(restaurant.avgRating);
        const distance = typeof restaurant.distanceKm === 'number'
            ? ' · ' + (restaurant.distanceKm < 1 ? Math.round(restaurant.distanceKm * 1000) + 'm' : restaurant.distanceKm.toFixed(1) + 'km') : '';
        return '<div class="map-resto-card' + (id === mapState.selectedId ? ' active' : '') + '" data-restaurant-id="' + id + '" role="button" tabindex="0" onclick="selectMapRestaurant(' + id + ')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();selectMapRestaurant(' + id + ')}">' +
            '<div class="map-resto-thumb rt1">' + thumb + '</div><div class="map-resto-info">' +
            '<div class="map-resto-name">' + text(restaurant.name) + '</div>' +
            '<div class="map-resto-addr">' + text(restaurant.address || [restaurant.district, restaurant.city].filter(Boolean).join(', '), 'Chưa cập nhật địa chỉ') + '</div>' +
            '<div class="map-resto-tags">' + (tagsHtml || '<span class="map-tag">Chưa phân loại</span>') + '</div>' +
            '<div class="map-resto-rating"><span style="font-size:12px;color:#F4A96A;">' + rating.substring(0, 5) + '</span><span style="font-size:11px;color:var(--ink3);margin-left:4px;">' + Number(restaurant.avgRating || 0).toFixed(1) + distance + '</span></div>' +
            '</div></div>';
    }

    function renderMapMarkers(restaurants) {
        const empty = document.getElementById('map-marker-empty');
        const points = restaurants.filter(validCoordinates);
        if (window.FoodMap) {
            FoodMap.render(points, {
                selectedId: mapState.selectedId,
                user: mapState.nearby && mapState.latitude !== null ? { lat: mapState.latitude, lng: mapState.longitude } : null
            });
        }
        if (!empty) return;
        if (!points.length) {
            empty.style.display = 'block';
            empty.textContent = restaurants.length ? 'Nhà hàng hiện chưa có tọa độ để hiển thị.' : 'Không có vị trí phù hợp với bộ lọc.';
        } else {
            empty.style.display = 'none';
        }
    }

    function showMapPopup(restaurant) {
        const name = document.getElementById('map-popup-name');
        const addr = document.getElementById('map-popup-addr');
        const maps = document.getElementById('map-popup-maps-link');
        const directions = document.getElementById('map-popup-directions-link');
        if (!restaurant) {
            if (name) name.textContent = 'Chưa chọn nhà hàng';
            if (addr) addr.textContent = 'Chọn một nhà hàng trong danh sách.';
            [maps, directions].forEach(a => { if (a) { a.style.display = 'none'; a.removeAttribute('href'); } });
            return;
        }
        if (name) name.textContent = restaurant.name || 'Nhà hàng';
        const hours = timeLabel(restaurant).text;
        const address = restaurant.address || [restaurant.district, restaurant.city].filter(Boolean).join(', ') || 'Chưa cập nhật địa chỉ';
        if (addr) addr.textContent = address + ' · ' + hours + ' · ' + Number(restaurant.avgRating || 0).toFixed(1) + ' (' + Number(restaurant.reviewCount || 0) + ' đánh giá)';
        if (validCoordinates(restaurant)) {
            const coords = restaurant.latitude + ',' + restaurant.longitude;
            const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(coords);
            const routeUrl = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(coords);
            if (maps) { maps.href = mapsUrl; maps.style.display = ''; }
            if (directions) { directions.href = routeUrl; directions.style.display = ''; }
        } else {
            [maps, directions].forEach(a => { if (a) { a.style.display = 'none'; a.removeAttribute('href'); } });
        }
    }

    function selectMapRestaurant(id) {
        const restaurant = mapState.restaurants.find(r => Number(r.restaurantId) === Number(id));
        if (!restaurant) return;
        mapState.selectedId = Number(id);
        const list = document.getElementById('map-restaurant-list');
        if (list) {
            list.innerHTML = mapState.restaurants.map(mapCard).join('');
            const active = list.querySelector('.map-resto-card.active');
            if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
        }
        if (window.FoodMap) FoodMap.select(mapState.selectedId);
        showMapPopup(restaurant);
    }

    async function loadMapRestaurants() {
        const list = document.getElementById('map-restaurant-list');
        if (!list) return;
        const requestId = ++mapState.requestId;
        const input = document.getElementById('map-search-input');
        mapState.query = input ? input.value.trim() : '';
        list.innerHTML = '<div style="padding:16px;color:var(--ink3);">Đang tải nhà hàng…</div>';
        try {
            let restaurants;
            let total = 0;
            if (mapState.nearby && mapState.latitude !== null && mapState.longitude !== null) {
                const params = new URLSearchParams({ lat: String(mapState.latitude), lng: String(mapState.longitude), radius: '50', limit: '50' });
                const response = await fetch(API_BASE + '/api/restaurants/nearby?' + params.toString(), { headers: Auth.authHeaders() });
                const body = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(body.message || body.error || ('HTTP ' + response.status));
                restaurants = Array.isArray(body) ? body : (Array.isArray(body.data) ? body.data : []);
                total = restaurants.length;
                restaurants = mapFilterLocal(restaurants);
            } else {
                const params = new URLSearchParams({ page: '1', limit: '50', sort: mapState.latitude !== null ? 'distance' : 'rating' });
                if (mapState.query) params.set('q', mapState.query);
                if (mapState.openNow !== null) params.set('openNow', String(mapState.openNow));
                if (mapState.minRating !== null) params.set('minRating', String(mapState.minRating));
                if (mapState.maxPrice !== null) params.set('maxPrice', String(mapState.maxPrice));
                if (mapState.latitude !== null && mapState.longitude !== null) {
                    params.set('lat', String(mapState.latitude));
                    params.set('lng', String(mapState.longitude));
                }
                const response = await fetch(API_BASE + '/api/restaurants?' + params.toString(), { headers: Auth.authHeaders() });
                const body = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(body.message || body.error || ('HTTP ' + response.status));
                restaurants = Array.isArray(body.data) ? body.data : [];
                total = Number(body.total || restaurants.length);
            }
            if (requestId !== mapState.requestId) return;
            mapState.restaurants = restaurants;
            const header = document.getElementById('map-list-header');
            if (header) header.textContent = restaurants.length + ' nhà hàng đang hiển thị' + (total > restaurants.length && !mapState.nearby ? ' · tổng ' + total : '');
            if (!restaurants.length) {
                list.innerHTML = '<div style="padding:16px;color:var(--ink3);">Không tìm thấy nhà hàng phù hợp.</div>';
                mapState.selectedId = null;
                renderMapMarkers([]);
                showMapPopup(null);
                return;
            }
            if (!restaurants.some(r => Number(r.restaurantId) === mapState.selectedId)) mapState.selectedId = Number(restaurants[0].restaurantId);
            list.innerHTML = restaurants.map(mapCard).join('');
            renderMapMarkers(restaurants);
            showMapPopup(restaurants.find(r => Number(r.restaurantId) === mapState.selectedId));
        } catch (error) {
            if (requestId !== mapState.requestId) return;
            list.innerHTML = '<div style="padding:16px;color:var(--ink3);">Không thể tải nhà hàng: ' + escapeHtml(error.message) +
                '<div style="margin-top:10px;"><button class="map-filter-btn" onclick="loadMapRestaurants()">Thử lại</button></div></div>';
            const header = document.getElementById('map-list-header');
            if (header) header.textContent = 'Không thể tải danh sách';
            renderMapMarkers([]);
            showMapPopup(null);
        }
    }

    function handleMapFilterClick(button) {
        const filter = button && button.dataset ? button.dataset.mapFilter : '';
        if (!filter) return;
        if (filter === 'nearby') {
            if (mapState.nearby) {
                mapState.nearby = false;
                mapState.latitude = null;
                mapState.longitude = null;
                button.classList.remove('active');
                loadMapRestaurants();
                return;
            }
            if (!navigator.geolocation) {
                button.classList.remove('active');
                const list = document.getElementById('map-restaurant-list');
                if (list) list.innerHTML = '<div style="padding:16px;color:var(--ink3);">Trình duyệt không hỗ trợ xác định vị trí. Hãy tìm theo tên hoặc địa chỉ.</div>';
                return;
            }
            button.classList.add('active');
            button.disabled = true;
            navigator.geolocation.getCurrentPosition(function (position) {
                mapState.nearby = true;
                mapState.latitude = position.coords.latitude;
                mapState.longitude = position.coords.longitude;
                button.disabled = false;
                loadMapRestaurants();
            }, function () {
                mapState.nearby = false;
                mapState.latitude = null;
                mapState.longitude = null;
                button.classList.remove('active');
                button.disabled = false;
                const list = document.getElementById('map-restaurant-list');
                if (list) list.innerHTML = '<div style="padding:16px;color:var(--ink3);">Không lấy được vị trí hiện tại. Bạn có thể tìm theo tên hoặc địa chỉ.</div>';
                renderMapMarkers([]);
                showMapPopup(null);
            }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
            return;
        }
        if (filter === 'openNow') mapState.openNow = mapState.openNow === true ? null : true;
        else if (filter === 'minRating') mapState.minRating = mapState.minRating === null ? 4.5 : null;
        else if (filter === 'maxPrice') mapState.maxPrice = mapState.maxPrice === null ? 50000 : null;
        button.classList.toggle('active');
        loadMapRestaurants();
    }

    function showSelectedRestaurantReview() {
        const restaurant = mapState.restaurants.find(r => Number(r.restaurantId) === mapState.selectedId);
        if (restaurant) openRestaurantDetail(restaurant.restaurantId);
    }

    // ═══════════════════════════════════════════════════════════
    //  CHI TIẾT NHÀ HÀNG (modal) + DANH SÁCH BÀI REVIEW (Posts)
    //  Dùng lại #modal có sẵn. Không hiển thị ID kỹ thuật; trường NULL => "Chưa cập nhật".
    // ═══════════════════════════════════════════════════════════
    const REVIEW_POSTS_PAGE_SIZE = 5;
    const REVIEW_TEXT_PREVIEW = 260;
    const detailState = { id: 0, version: 0, restaurant: null, page: 1, total: 0, loaded: 0, loadingPosts: false, images: {} };

    function fmtDate(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('vi-VN');
    }

    function infoRow(label, valueHtml, icon) {
        return '<div class="rd-row"><span class="rd-ico" aria-hidden="true">' + (icon || '•') + '</span><div class="rd-row-body">' +
            '<div class="rd-label">' + label + '</div><div class="rd-value">' + valueHtml + '</div></div></div>';
    }

    function hoursDetail(r) {
        const parts = [];
        if (r.openTime && r.closeTime) parts.push(escapeHtml(String(r.openTime).substring(0, 5) + ' – ' + String(r.closeTime).substring(0, 5)));
        if (r.openingHours) parts.push(escapeHtml(r.openingHours));
        return parts.length ? parts.join(' · ') : 'Chưa cập nhật';
    }

    function openStatusHtml(r) {
        if (r.openTime && r.closeTime) {
            return r.isOpenNow ? '<span class="review-open">● Đang mở cửa</span>' : '<span class="review-closed">● Đã đóng cửa</span>';
        }
        return 'Chưa cập nhật';
    }

    function phoneHtml(r) {
        if (!r.phone || !String(r.phone).trim()) return 'Chưa cập nhật';
        const digits = String(r.phone).replace(/[^\d+]/g, '');
        return digits ? '<a href="tel:' + escapeHtml(digits) + '" style="color:var(--blue);text-decoration:none;">' + escapeHtml(r.phone) + '</a>' : escapeHtml(r.phone);
    }

    function criterionLabel(key) {
        return { taste: 'Hương vị', price: 'Giá cả', space: 'Không gian', service: 'Phục vụ' }[key];
    }

    function criteriaBarsHtml(b) {
        return '<div class="rd-criteria">' + ['taste', 'price', 'space', 'service'].map(function (key) {
            const v = b && typeof b[key] === 'number' ? b[key] : null;
            const pct = v === null ? 0 : Math.max(0, Math.min(5, v)) / 5 * 100;
            return '<div class="rd-crit"><span>' + criterionLabel(key) + '</span><div class="rd-bar"><i style="width:' + pct.toFixed(0) + '%"></i></div><b>' + (v === null ? '—' : v.toFixed(1)) + '</b></div>';
        }).join('') + '</div>';
    }

    function restaurantDetailHtml(r) {
        const coverUrl = safeImageUrl(r.coverImageUrl);
        const cover = coverUrl
            ? '<img src="' + escapeHtml(coverUrl) + '" alt="Ảnh ' + escapeHtml(r.name || 'nhà hàng') + '" class="rd-hero-img" onerror="this.style.display=\'none\';" />'
            : '<div class="rd-hero-empty">🍽️</div>';
        const rating = Number(r.avgRating || 0);
        const reviewCount = Number(r.reviewCount || 0);
        const hasHours = !!(r.openTime && r.closeTime);
        const statusChip = hasHours
            ? '<span class="rd-chip ' + (r.isOpenNow ? 'rd-chip-open' : 'rd-chip-closed') + '">● ' + (r.isOpenNow ? 'Đang mở cửa' : 'Đã đóng cửa') + '</span>' : '';
        const cuisineChip = r.cuisine && String(r.cuisine).trim() ? '<span class="rd-chip">🍴 ' + escapeHtml(r.cuisine) + '</span>' : '';
        const tags = Array.isArray(r.tags) && r.tags.length
            ? '<div class="review-tags rd-tags">' + r.tags.map(t => '<span class="review-tag">' + escapeHtml(t) + '</span>').join('') + '</div>' : '';
        let mapButtons = '';
        if (validCoordinates(r)) {
            const coords = encodeURIComponent(r.latitude + ',' + r.longitude);
            mapButtons = '<a class="map-popup-btn secondary" href="https://www.google.com/maps/search/?api=1&query=' + coords + '" target="_blank" rel="noopener noreferrer">📍 Xem trên Maps</a>' +
                '<a class="map-popup-btn secondary" href="https://www.google.com/maps/dir/?api=1&destination=' + coords + '" target="_blank" rel="noopener noreferrer">Chỉ đường ↗</a>';
        }
        const priceExtra = (hasNum(r.priceMin) || hasNum(r.priceMax)) && r.priceRange ? ' <span class="rd-muted">(' + escapeHtml(r.priceRange) + ')</span>' : '';
        const area = [r.district, r.city].filter(v => v && String(v).trim()).map(v => escapeHtml(v)).join(', ');
        const hoursValue = hoursDetail(r) + (hasHours ? ' ' + (r.isOpenNow ? '<span class="review-open">● Đang mở</span>' : '<span class="review-closed">● Đã đóng</span>') : '');
        const rows = [
            infoRow('Loại ẩm thực', text(r.cuisine), '🍴'),
            infoRow('Khoảng giá', priceLabel(r) + priceExtra, '💰'),
            infoRow('Địa chỉ', text(r.address), '📍'),
            infoRow('Khu vực (Quận / Thành phố)', area || 'Chưa cập nhật', '🏙️'),
            infoRow('Số điện thoại', phoneHtml(r), '📞'),
            infoRow('Giờ mở cửa', hoursValue, '🕐'),
            infoRow('Tọa độ', validCoordinates(r) ? escapeHtml(r.latitude.toFixed(6) + ', ' + r.longitude.toFixed(6)) : 'Chưa cập nhật', '🧭'),
            infoRow('Có trên Foodie từ', r.createdAt ? escapeHtml(fmtDate(r.createdAt)) : 'Chưa cập nhật', '📅')
        ].join('');
        return '<div class="rd-wrap">' +
            '<div class="rd-hero">' + cover +
            '<div class="rd-hero-text"><div class="rd-name">' + text(r.name) + '</div>' +
            '<div class="rd-hero-meta"><span class="rd-hero-stars">' + starLabel(rating) + '</span>' +
            '<span>' + reviewCount + ' đánh giá</span>' + cuisineChip + statusChip + '</div></div></div>' +
            '<div class="rd-body">' +
            '<div class="rd-toolbar">' +
            '<button type="button" class="map-popup-btn primary" onclick="writeReviewForCurrentRestaurant()">✍️ Viết review</button>' + mapButtons + '</div>' +
            tags +
            '<div class="rd-grid">' +
            '<section class="rd-main">' +
            '<div class="rd-section-title">Bài review <span id="rd-posts-count" class="rd-muted"></span></div>' +
            '<div id="rd-posts"></div><div id="rd-posts-more" class="rd-posts-more"></div>' +
            '</section>' +
            '<aside class="rd-side">' +
            '<div class="rd-card"><div class="rd-card-title">Thông tin nhà hàng</div>' + rows + '</div>' +
            '<div class="rd-card"><div class="rd-card-title">Điểm trung bình theo tiêu chí</div>' +
            (r.ratingBreakdown ? criteriaBarsHtml(r.ratingBreakdown) : '<div class="rd-empty">Chưa có đánh giá theo tiêu chí.</div>') + '</div>' +
            '</aside>' +
            '</div></div></div>';
    }

    async function openRestaurantDetail(id) {
        id = Number(id);
        if (!Number.isInteger(id) || id <= 0) return;
        const version = ++detailState.version;
        // Hủy mọi yêu cầu đang chờ của modal bài viết để không ghi đè nội dung này.
        if (typeof _modalLoadVersion !== 'undefined') _modalLoadVersion++;
        if (typeof _activeModalPostId !== 'undefined') _activeModalPostId = 0;
        detailState.id = id; detailState.restaurant = null; detailState.images = {}; detailState.loadingPosts = false;
        const modal = document.getElementById('modal');
        const body = document.getElementById('modal-body');
        if (!modal || !body) return;
        const modalBox = modal.querySelector('.modal');
        if (modalBox) modalBox.classList.add('modal-wide');
        body.innerHTML = '<div style="padding:40px;text-align:center;color:var(--ink3);">Đang tải thông tin nhà hàng…</div>';
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
        try {
            const response = await fetch(API_BASE + '/api/restaurants/' + id, { headers: Auth.authHeaders() });
            const data = await response.json().catch(() => ({}));
            if (version !== detailState.version) return;
            if (response.status === 404) throw new Error('Nhà hàng không tồn tại hoặc chưa được công khai.');
            if (!response.ok) throw new Error(data.message || data.error || ('HTTP ' + response.status));
            detailState.restaurant = data;
            body.innerHTML = restaurantDetailHtml(data);
            loadRestaurantReviewPosts(true);
        } catch (error) {
            if (version !== detailState.version) return;
            body.innerHTML = '<div style="padding:30px;text-align:center;color:var(--ink3);">Không thể tải nhà hàng.<br><small>' + escapeHtml(error.message) +
                '</small><br><button type="button" class="btn-submit" style="margin-top:12px;" onclick="openRestaurantDetail(' + id + ')">Thử lại</button></div>';
        }
    }

    function reviewPostCard(post) {
        const author = post.author || {};
        const images = (Array.isArray(post.images) ? post.images : []).map(i => safeImageUrl(i && i.url)).filter(Boolean);
        detailState.images[post.postId] = images;
        const pid = Number(post.postId);
        const content = post.content ? String(post.content) : '';
        let contentHtml = '';
        if (content) {
            contentHtml = content.length > REVIEW_TEXT_PREVIEW
                ? '<div class="rd-post-text"><span class="rd-short">' + escapeHtml(content.substring(0, REVIEW_TEXT_PREVIEW).trimEnd()) + '…</span><span class="rd-full" hidden>' + escapeHtml(content) +
                  '</span></div><button type="button" class="rd-more" onclick="toggleReviewText(this)">Xem thêm</button>'
                : '<div class="rd-post-text">' + escapeHtml(content) + '</div>';
        }
        let ratingsHtml = '';
        const rt = post.ratings;
        if (rt && typeof rt.overall === 'number') {
            const detail = ['taste', 'price', 'space', 'service'].filter(k => typeof rt[k] === 'number')
                .map(k => criterionLabel(k) + ' ' + Number(rt[k].toFixed(1))).join(' · ');
            ratingsHtml = '<div class="rd-post-rating"><span class="rd-score">★ ' + rt.overall.toFixed(1) + '</span><span class="rd-score-detail">' + escapeHtml(detail) + '</span></div>';
        }
        let galleryHtml = '';
        if (images.length) {
            const shown = images.slice(0, 4);
            const extra = images.length - shown.length;
            galleryHtml = '<div class="rd-gallery rd-gallery-' + shown.length + '">' + shown.map(function (url, idx) {
                const more = idx === shown.length - 1 && extra > 0 ? '<span class="rd-gallery-more">+' + extra + '</span>' : '';
                return '<button type="button" class="rd-gallery-item" aria-label="Xem ảnh ' + (idx + 1) + ' trên ' + images.length + '" onclick="openReviewImage(' + pid + ',' + idx + ')">' +
                    '<img src="' + escapeHtml(url) + '" alt="" loading="lazy" onerror="this.style.display=\'none\';" />' + more + '</button>';
            }).join('') + '</div>';
        }
        const nameHtml = escapeHtml(author.name || author.username || 'Người dùng');
        const userHtml = author.username ? '<span class="post-handle" style="margin-left:6px;">@' + escapeHtml(author.username) + '</span>' : '';
        return '<article class="rd-post" data-post-index="' + pid + '">' +
            '<div class="rd-post-head">' + renderAvatarHtml(author, 36, 13) +
            '<div style="min-width:0;"><div><strong>' + nameHtml + '</strong>' + userHtml + '</div>' +
            '<div style="font-size:11px;color:var(--ink3);" title="' + escapeHtml(post.createdAt ? new Date(post.createdAt).toLocaleString('vi-VN') : '') + '">' + escapeHtml(timeAgo(post.createdAt)) + '</div></div></div>' +
            (post.title ? '<div class="rd-post-title">' + escapeHtml(post.title) + '</div>' : '') +
            ratingsHtml + contentHtml + galleryHtml +
            '<div class="rd-post-foot"><span>♥ ' + Number(post.likesCount || 0) + '</span><span>💬 ' + Number(post.commentsCount || 0) + '</span>' +
            '<button type="button" class="rd-open-post" onclick="openReviewPost(' + pid + ')">Xem chi tiết &amp; bình luận →</button></div></article>';
    }

    async function loadRestaurantReviewPosts(reset) {
        const list = document.getElementById('rd-posts');
        const more = document.getElementById('rd-posts-more');
        const countEl = document.getElementById('rd-posts-count');
        if (!list || detailState.loadingPosts) return;
        const id = detailState.id, version = detailState.version;
        const page = reset ? 1 : detailState.page + 1;
        detailState.loadingPosts = true;
        if (reset) { list.innerHTML = '<div class="rd-empty">Đang tải bài review…</div>'; if (more) more.innerHTML = ''; }
        else if (more) more.innerHTML = '<span style="color:var(--ink3);font-size:12px;">Đang tải…</span>';
        try {
            const response = await fetch(API_BASE + '/api/restaurants/' + id + '/review-posts?page=' + page + '&limit=' + REVIEW_POSTS_PAGE_SIZE, { headers: Auth.authHeaders() });
            const body = await response.json().catch(() => ({}));
            if (version !== detailState.version) return;
            if (!response.ok) throw new Error(body.message || body.error || ('HTTP ' + response.status));
            const posts = Array.isArray(body.data) ? body.data : [];
            detailState.page = page;
            detailState.total = Number(body.total) || 0;
            detailState.loaded = (reset ? 0 : detailState.loaded) + posts.length;
            if (countEl) countEl.textContent = '(' + detailState.total + ')';
            if (reset && posts.length === 0) {
                const r = detailState.restaurant || {};
                list.innerHTML = '<div class="rd-empty">' + (Number(r.reviewCount) > 0
                    ? 'Quán đã có ' + Number(r.reviewCount) + ' lượt chấm điểm nhưng chưa có bài viết review chi tiết nào.'
                    : 'Chưa có bài review nào. Hãy là người đầu tiên chia sẻ trải nghiệm!') + '</div>';
                if (more) more.innerHTML = '';
                return;
            }
            const html = posts.map(reviewPostCard).join('');
            if (reset) list.innerHTML = html; else list.insertAdjacentHTML('beforeend', html);
            if (more) more.innerHTML = detailState.loaded < detailState.total
                ? '<button type="button" class="btn-cancel" onclick="loadRestaurantReviewPosts(false)">Xem thêm bài review (' + (detailState.total - detailState.loaded) + ')</button>' : '';
        } catch (error) {
            if (version !== detailState.version) return;
            const msg = '<div class="rd-empty">Không thể tải bài review: ' + escapeHtml(error.message) +
                ' <button type="button" class="rd-more" onclick="loadRestaurantReviewPosts(' + (reset ? 'true' : 'false') + ')">Thử lại</button></div>';
            if (reset) list.innerHTML = msg; else if (more) more.innerHTML = msg;
        } finally {
            if (version === detailState.version) detailState.loadingPosts = false;
        }
    }

    function toggleReviewText(button) {
        const wrap = button.previousElementSibling;
        if (!wrap) return;
        const shortEl = wrap.querySelector('.rd-short'), fullEl = wrap.querySelector('.rd-full');
        const expanded = !fullEl.hidden;
        fullEl.hidden = expanded; shortEl.hidden = !expanded;
        button.textContent = expanded ? 'Xem thêm' : 'Thu gọn';
    }

    // Mở bài review đầy đủ (modal bài viết có bình luận) kèm nút quay lại nhà hàng.
    async function openReviewPost(postId) {
        const restaurantId = detailState.id;
        if (typeof openPostModal !== 'function') return;
        await openPostModal(postId);
        const body = document.getElementById('modal-body');
        if (!body || !restaurantId || document.getElementById('rd-back-btn')) return;
        body.insertAdjacentHTML('afterbegin', '<button type="button" id="rd-back-btn" class="rd-back" onclick="openRestaurantDetail(' + Number(restaurantId) + ')">← Quay lại nhà hàng</button>');
    }

    function writeReviewForCurrentRestaurant() {
        const r = detailState.restaurant;
        if (!Auth.isLoggedIn()) { showAuthPopup('Đăng nhập để viết review cho quán này'); return; }
        closeModal();
        showPage('write');
        const typeBtn = document.querySelectorAll('.write-type-btn')[2];
        if (typeBtn) selectType(typeBtn, 'review');
        if (typeof prefillReviewForm === 'function') prefillReviewForm(r);
    }

    // ── Lightbox ảnh review ──────────────────────────────────
    const lightbox = { urls: [], index: 0 };

    function ensureLightbox() {
        let el = document.getElementById('rd-lightbox');
        if (el) return el;
        el = document.createElement('div');
        el.id = 'rd-lightbox';
        el.className = 'rd-lightbox';
        el.innerHTML = '<button type="button" class="rd-lb-close" aria-label="Đóng" onclick="closeReviewImage()">✕</button>' +
            '<button type="button" class="rd-lb-nav rd-lb-prev" aria-label="Ảnh trước" onclick="stepReviewImage(-1)">‹</button>' +
            '<img id="rd-lb-img" alt="" />' +
            '<button type="button" class="rd-lb-nav rd-lb-next" aria-label="Ảnh sau" onclick="stepReviewImage(1)">›</button>' +
            '<div id="rd-lb-count" class="rd-lb-count"></div>';
        el.addEventListener('click', function (e) { if (e.target === el) closeReviewImage(); });
        document.body.appendChild(el);
        return el;
    }

    function paintLightbox() {
        document.getElementById('rd-lb-img').src = lightbox.urls[lightbox.index];
        document.getElementById('rd-lb-count').textContent = (lightbox.index + 1) + ' / ' + lightbox.urls.length;
        const multi = lightbox.urls.length > 1;
        document.querySelectorAll('#rd-lightbox .rd-lb-nav').forEach(b => { b.style.display = multi ? '' : 'none'; });
    }

    // Mở lightbox cho một danh sách URL ảnh bất kỳ (dùng cho review nhà hàng và bài viết).
    function openImageViewer(urls, index) {
        urls = Array.isArray(urls) ? urls.filter(Boolean) : [];
        if (!urls.length) return;
        lightbox.urls = urls;
        lightbox.index = Math.max(0, Math.min(urls.length - 1, Number(index) || 0));
        ensureLightbox().classList.add('open');
        paintLightbox();
    }

    function openReviewImage(postId, index) {
        openImageViewer(detailState.images[postId] || [], index);
    }

    function stepReviewImage(delta) {
        if (!lightbox.urls.length) return;
        lightbox.index = (lightbox.index + delta + lightbox.urls.length) % lightbox.urls.length;
        paintLightbox();
    }

    function closeReviewImage() {
        const el = document.getElementById('rd-lightbox');
        if (el) el.classList.remove('open');
    }

    document.addEventListener('keydown', function (e) {
        const el = document.getElementById('rd-lightbox');
        if (!el || !el.classList.contains('open')) return;
        if (e.key === 'Escape') { e.stopPropagation(); closeReviewImage(); }
        else if (e.key === 'ArrowLeft') stepReviewImage(-1);
        else if (e.key === 'ArrowRight') stepReviewImage(1);
    }, true);

    window.loadRestaurantDirectory = loadRestaurantDirectory;
    window.loadMoreRestaurants = loadMoreRestaurants;
    window.setReviewFilter = setReviewFilter;
    window.openRestaurantDetail = openRestaurantDetail;
    window.loadRestaurantReviewPosts = loadRestaurantReviewPosts;
    window.toggleReviewText = toggleReviewText;
    window.openReviewPost = openReviewPost;
    window.writeReviewForCurrentRestaurant = writeReviewForCurrentRestaurant;
    window.openReviewImage = openReviewImage;
    window.openImageViewer = openImageViewer;
    window.stepReviewImage = stepReviewImage;
    window.closeReviewImage = closeReviewImage;
    window.loadFeaturedRestaurants = loadFeaturedRestaurants;
    window.loadMapRestaurants = loadMapRestaurants;
    window.handleMapFilterClick = handleMapFilterClick;
    window.selectMapRestaurant = selectMapRestaurant;
    window.showSelectedRestaurantReview = showSelectedRestaurantReview;
    document.addEventListener('DOMContentLoaded', function () {
        loadRestaurantDirectory();
        loadFeaturedRestaurants();
        loadMapRestaurants();
    });
})();
