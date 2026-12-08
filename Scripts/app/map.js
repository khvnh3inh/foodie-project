// Foodie – tương tác trang bản đồ.
// Các nút lọc của danh sách nhà hàng được xử lý bởi restaurants.js để lấy dữ liệu thật từ API.

(function () {
    'use strict';

    document.querySelectorAll('.map-filter-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            if (this.dataset && this.dataset.mapFilter && typeof window.handleMapFilterClick === 'function') {
                window.handleMapFilterClick(this);
                return;
            }
            document.querySelectorAll('.map-filter-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // Các thẻ dựng động có onclick chọn nhà hàng từ dữ liệu API.
    document.querySelectorAll('.map-resto-card').forEach(card => {
        card.addEventListener('click', function () {
            document.querySelectorAll('.map-resto-card').forEach(c => c.classList.remove('active'));
            this.classList.add('active');
        });
    });
})();
