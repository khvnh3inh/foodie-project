// Foodie – Scripts/app/foodmap.js
// Bản đồ miễn phí (Leaflet + tile OpenStreetMap, KHÔNG cần API key) cho trang "Bản đồ".
// Màu bản đồ được tinh chỉnh bằng CSS filter (05-map.css). Lưu ý chính sách tile OSM: dùng nhẹ/dev; tải lớn nên dùng nhà cung cấp tile riêng.
// Phụ thuộc: Scripts/vendor/leaflet/leaflet.js. restaurants.js gọi FoodMap.render / FoodMap.select; utils.js gọi FoodMap.onShow.

(function () {
    'use strict';

    // Các nguồn tile miễn phí, không cần key. Nếu nguồn đầu không tải được ô nào, tự chuyển sang nguồn kế tiếp.
    const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';
    const TILE_PROVIDERS = [
        { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr: OSM_ATTR },
        { url: 'https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png', attr: OSM_ATTR + ' · OSM France', subdomains: 'abc' },
        { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', attr: 'Tiles &copy; Esri' }
    ];
    const TILE_ERROR_LIMIT = 4;
    const DEFAULT_CENTER = [21.0285, 105.8542]; // Hà Nội – chỉ dùng khi chưa có nhà hàng nào
    const PIN_COLORS = ['#C85A1E', '#2D6A4F', '#457B9D', '#E76F51', '#BA7517'];

    const state = { restaurants: [], selectedId: null, user: null, needFit: true };
    let map = null;
    let pins = new Map();   // restaurantId -> { marker, el }
    let userMarker = null;
    let tileLayer = null;
    let providerIndex = 0;
    let tileErrors = 0;
    let tileLoaded = false;

    function canvasEl() { return document.getElementById('map-canvas'); }

    function isVisible() {
        const el = canvasEl();
        return !!el && el.offsetWidth > 0 && el.offsetHeight > 0;
    }

    function showError(message) {
        const host = document.querySelector('#page-map .map-view');
        if (!host) return;
        let box = host.querySelector('.gm-error');
        if (!box) { box = document.createElement('div'); box.className = 'gm-error'; host.appendChild(box); }
        box.textContent = message;
    }

    function ensureMap() {
        if (map) return true;
        if (!window.L) {
            showError('Không tải được thư viện bản đồ Leaflet (Scripts/vendor/leaflet/leaflet.js).');
            return false;
        }
        map = L.map(canvasEl(), { zoomControl: true, attributionControl: true, worldCopyJump: true })
            .setView(DEFAULT_CENTER, 13);
        useProvider(0);
        return true;
    }

    function useProvider(index) {
        providerIndex = index;
        tileErrors = 0;
        tileLoaded = false;
        if (tileLayer) map.removeLayer(tileLayer);
        const p = TILE_PROVIDERS[index];
        tileLayer = L.tileLayer(p.url, { attribution: p.attr, subdomains: p.subdomains || 'abc', maxZoom: 19 });
        tileLayer.on('tileload', function () {
            tileLoaded = true;
            const box = document.querySelector('#page-map .map-view .gm-error');
            if (box) box.remove();
        });
        tileLayer.on('tileerror', function () {
            if (tileLoaded) return;
            tileErrors++;
            if (tileErrors < TILE_ERROR_LIMIT) return;
            if (providerIndex + 1 < TILE_PROVIDERS.length) useProvider(providerIndex + 1);
            else showError('Không tải được ô bản đồ từ bất kỳ nguồn miễn phí nào. Hãy kiểm tra kết nối mạng, tắt ad-blocker/VPN cho trang này, rồi nhấn Ctrl+F5. (F12 → Network để xem request bị chặn.)');
        });
        tileLayer.addTo(map);
    }

    function makePinEl(restaurant, index) {
        const id = Number(restaurant.restaurantId);
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'gm-pin';
        el.setAttribute('aria-label', restaurant.name || 'Nhà hàng');
        el.title = restaurant.name || 'Nhà hàng';
        const dot = document.createElement('span');
        dot.className = 'gm-pin-dot';
        dot.style.background = PIN_COLORS[index % PIN_COLORS.length];
        dot.textContent = '🍽️';
        const label = document.createElement('span');
        label.className = 'gm-pin-label';
        label.textContent = restaurant.name || 'Nhà hàng';
        el.appendChild(dot);
        el.appendChild(label);
        el.addEventListener('click', function (e) {
            e.stopPropagation();
            if (typeof window.selectMapRestaurant === 'function') window.selectMapRestaurant(id);
        });
        return el;
    }

    function clearPins() {
        pins.forEach(function (p) { map.removeLayer(p.marker); });
        pins = new Map();
        if (userMarker) { map.removeLayer(userMarker); userMarker = null; }
    }

    function applySelection() {
        pins.forEach(function (p, id) {
            const selected = id === state.selectedId;
            p.el.classList.toggle('gm-pin-selected', selected);
            p.marker.setZIndexOffset(selected ? 1000 : 0);
        });
    }

    function fit(points) {
        const latlngs = points.map(function (r) { return [r.latitude, r.longitude]; });
        if (state.user) latlngs.push([state.user.lat, state.user.lng]);
        if (latlngs.length === 1) { map.setView(latlngs[0], 16); return; }
        // chừa chỗ phía dưới cho popup nhà hàng
        map.fitBounds(L.latLngBounds(latlngs), { paddingTopLeft: [50, 60], paddingBottomRight: [50, 190], maxZoom: 17 });
    }

    function paint() {
        clearPins();
        const points = state.restaurants;
        points.forEach(function (r, i) {
            const el = makePinEl(r, i);
            const icon = L.divIcon({ html: el, className: 'gm-pin-wrap', iconSize: [0, 0], iconAnchor: [0, 0] });
            const marker = L.marker([r.latitude, r.longitude], { icon: icon, keyboard: false }).addTo(map);
            pins.set(Number(r.restaurantId), { marker: marker, el: el });
        });
        if (state.user) {
            const dot = document.createElement('div');
            dot.className = 'gm-me';
            userMarker = L.marker([state.user.lat, state.user.lng], {
                icon: L.divIcon({ html: dot, className: 'gm-pin-wrap', iconSize: [0, 0], iconAnchor: [0, 0] }),
                interactive: false, keyboard: false
            }).addTo(map);
        }
        applySelection();
        if (state.needFit) {
            state.needFit = false;
            if (points.length || state.user) fit(points); else map.setView(DEFAULT_CENTER, 13);
        }
    }

    // Chạy mỗi khi dữ liệu đổi hoặc trang Bản đồ được mở.
    function sync() {
        if (!isVisible()) return; // trang đang ẩn → đợi onShow()
        if (!ensureMap()) return;
        map.invalidateSize();
        paint();
    }

    window.FoodMap = {
        // restaurants: mảng đã lọc theo tọa độ hợp lệ.
        render: function (restaurants, opts) {
            opts = opts || {};
            state.restaurants = Array.isArray(restaurants) ? restaurants : [];
            state.selectedId = opts.selectedId == null ? null : Number(opts.selectedId);
            state.user = opts.user && Number.isFinite(opts.user.lat) && Number.isFinite(opts.user.lng) ? opts.user : null;
            state.needFit = true;
            sync();
        },
        select: function (id) {
            state.selectedId = id == null ? null : Number(id);
            if (!map) return;
            applySelection();
            const r = state.restaurants.find(function (x) { return Number(x.restaurantId) === state.selectedId; });
            if (r) map.panTo([r.latitude, r.longitude]);
        },
        onShow: function () { sync(); }
    };
})();
