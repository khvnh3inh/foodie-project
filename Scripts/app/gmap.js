// FoodThread – Scripts/app/gmap.js
// Bản đồ Google Maps thật cho trang "Bản đồ", dùng style tùy chỉnh bên dưới.
// Phụ thuộc: config.js (GOOGLE_MAPS_API_KEY). restaurants.js gọi FoodMap.render / FoodMap.select.
// Không dùng mapId (mapId sẽ làm Google bỏ qua mảng `styles`); pin là overlay HTML nên không cần AdvancedMarker.

(function () {
    'use strict';

    // ── Style bản đồ (JavaScript Style Array) ────────────────────────────────
    const MAP_STYLES = [
        { "featureType": "all", "elementType": "all", "stylers": [{ "saturation": "32" }, { "lightness": "-3" }, { "visibility": "on" }, { "weight": "1.18" }] },
        { "featureType": "administrative", "elementType": "labels", "stylers": [{ "visibility": "off" }] },
        { "featureType": "landscape", "elementType": "labels", "stylers": [{ "visibility": "off" }] },
        { "featureType": "landscape.man_made", "elementType": "all", "stylers": [{ "saturation": "-70" }, { "lightness": "14" }] },
        { "featureType": "poi", "elementType": "labels", "stylers": [{ "visibility": "off" }] },
        { "featureType": "road", "elementType": "labels", "stylers": [{ "visibility": "off" }] },
        { "featureType": "transit", "elementType": "labels", "stylers": [{ "visibility": "off" }] },
        { "featureType": "water", "elementType": "all", "stylers": [{ "saturation": "100" }, { "lightness": "-14" }] },
        { "featureType": "water", "elementType": "labels", "stylers": [{ "visibility": "off" }, { "lightness": "12" }] }
    ];

    const DEFAULT_CENTER = { lat: 21.0285, lng: 105.8542 }; // Hà Nội – chỉ dùng khi chưa có nhà hàng nào
    const PIN_COLORS = ['#C85A1E', '#2D6A4F', '#457B9D', '#E76F51', '#BA7517'];

    const state = { restaurants: [], selectedId: null, user: null, needFit: true };
    let map = null;
    let initPromise = null;
    let loaderPromise = null;
    let HtmlOverlay = null;
    let pins = new Map();   // restaurantId -> { overlay, el }
    let userOverlay = null;

    // ── Nạp Google Maps JS API (một lần) ─────────────────────────────────────
    function loadGoogleMaps() {
        if (window.google && window.google.maps && window.google.maps.importLibrary) return Promise.resolve();
        if (loaderPromise) return loaderPromise;
        loaderPromise = new Promise(function (resolve, reject) {
            const key = (typeof GOOGLE_MAPS_API_KEY !== 'undefined') ? String(GOOGLE_MAPS_API_KEY || '').trim() : '';
            if (!key) { reject(new Error('NO_KEY')); return; }
            window.__foodMapReady = function () { resolve(); };
            window.gm_authFailure = function () {
                showError('Google Maps từ chối API key. Kiểm tra: đã bật "Maps JavaScript API", đã bật billing, và HTTP referrer của key có cho phép domain/port đang chạy.');
            };
            const s = document.createElement('script');
            s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) +
                '&callback=__foodMapReady&loading=async&language=vi&region=VN&v=weekly';
            s.async = true;
            s.onerror = function () { reject(new Error('LOAD_FAILED')); };
            document.head.appendChild(s);
        });
        return loaderPromise;
    }

    function canvasEl() { return document.getElementById('map-canvas'); }

    function showError(message) {
        const host = document.querySelector('#page-map .map-view');
        if (!host) return;
        let box = host.querySelector('.gm-error');
        if (!box) {
            box = document.createElement('div');
            box.className = 'gm-error';
            host.appendChild(box);
        }
        box.textContent = message;
    }

    function clearError() {
        const box = document.querySelector('#page-map .map-view .gm-error');
        if (box) box.remove();
    }

    // ── Overlay HTML (dùng cho pin nhà hàng + chấm vị trí của tôi) ───────────
    function defineOverlay() {
        if (HtmlOverlay) return;
        HtmlOverlay = class extends google.maps.OverlayView {
            constructor(lat, lng, el) {
                super();
                this.latLng = new google.maps.LatLng(lat, lng);
                this.el = el;
            }
            onAdd() { this.getPanes().overlayMouseTarget.appendChild(this.el); }
            draw() {
                const projection = this.getProjection();
                if (!projection) return;
                const pt = projection.fromLatLngToDivPixel(this.latLng);
                if (!pt) return;
                this.el.style.left = Math.round(pt.x) + 'px';
                this.el.style.top = Math.round(pt.y) + 'px';
            }
            onRemove() { if (this.el.parentNode) this.el.parentNode.removeChild(this.el); }
        };
    }

    // ── Khởi tạo bản đồ (lười: chỉ khi container đã hiển thị, có kích thước) ──
    function ensureMap() {
        if (map) return Promise.resolve(map);
        if (initPromise) return initPromise;
        initPromise = loadGoogleMaps().then(function () {
            return Promise.all([google.maps.importLibrary('maps'), google.maps.importLibrary('core')]);
        }).then(function () {
            defineOverlay();
            map = new google.maps.Map(canvasEl(), {
                center: DEFAULT_CENTER,
                zoom: 13,
                styles: MAP_STYLES,
                backgroundColor: '#e9e4da',
                disableDefaultUI: true,
                zoomControl: true,
                fullscreenControl: true,
                streetViewControl: false,
                mapTypeControl: false,
                clickableIcons: false,
                gestureHandling: 'greedy'
            });
            clearError();
            return map;
        }).catch(function (error) {
            initPromise = null;
            loaderPromise = null;
            if (error && error.message === 'NO_KEY') {
                showError('Chưa cấu hình Google Maps API key. Hãy điền GOOGLE_MAPS_API_KEY trong Scripts/app/config.js.');
            } else {
                showError('Không tải được Google Maps. Kiểm tra kết nối mạng và Content-Security-Policy trong Web.config.');
            }
            throw error;
        });
        return initPromise;
    }

    function isVisible() {
        const el = canvasEl();
        return !!el && el.offsetWidth > 0 && el.offsetHeight > 0;
    }

    // ── Vẽ pin ───────────────────────────────────────────────────────────────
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
        pins.forEach(function (p) { p.overlay.setMap(null); });
        pins = new Map();
        if (userOverlay) { userOverlay.setMap(null); userOverlay = null; }
    }

    function applySelection() {
        pins.forEach(function (p, id) {
            const selected = id === state.selectedId;
            p.el.classList.toggle('gm-pin-selected', selected);
            p.el.style.zIndex = selected ? '5' : '1';
        });
    }

    function fit(points) {
        const bounds = new google.maps.LatLngBounds();
        points.forEach(function (r) { bounds.extend({ lat: r.latitude, lng: r.longitude }); });
        if (state.user) bounds.extend(state.user);
        if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
            map.setCenter(bounds.getCenter());
            map.setZoom(16);
            return;
        }
        // chừa chỗ phía dưới cho popup nhà hàng
        map.fitBounds(bounds, { top: 60, left: 50, right: 50, bottom: 190 });
        google.maps.event.addListenerOnce(map, 'idle', function () {
            if (map.getZoom() > 17) map.setZoom(17);
        });
    }

    function paint() {
        if (!map) return;
        clearPins();
        const points = state.restaurants;
        points.forEach(function (r, i) {
            const el = makePinEl(r, i);
            const overlay = new HtmlOverlay(r.latitude, r.longitude, el);
            overlay.setMap(map);
            pins.set(Number(r.restaurantId), { overlay: overlay, el: el });
        });
        if (state.user) {
            const dot = document.createElement('div');
            dot.className = 'gm-me';
            userOverlay = new HtmlOverlay(state.user.lat, state.user.lng, dot);
            userOverlay.setMap(map);
        }
        applySelection();
        if (state.needFit) {
            state.needFit = false;
            if (points.length || state.user) fit(points);
            else { map.setCenter(DEFAULT_CENTER); map.setZoom(13); }
        }
    }

    // Chạy mỗi khi dữ liệu đổi hoặc trang Bản đồ được mở.
    function sync() {
        if (!isVisible()) return Promise.resolve(); // trang đang ẩn → đợi onShow()
        return ensureMap().then(function () {
            google.maps.event.trigger(map, 'resize');
            paint();
        }).catch(function () { /* lỗi đã hiển thị bằng showError */ });
    }

    // ── API công khai ────────────────────────────────────────────────────────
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
            applySelection();
            if (!map) return;
            const r = state.restaurants.find(function (x) { return Number(x.restaurantId) === state.selectedId; });
            if (r) map.panTo({ lat: r.latitude, lng: r.longitude });
        },
        onShow: function () { sync(); }
    };
})();
