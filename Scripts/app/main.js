// Foodie – Scripts/app/main.js
// Khởi động ứng dụng. PHẢI nạp CUỐI CÙNG.
// Giữ ĐÚNG thứ tự thực thi của code gốc: boot gọi applyAuthState() BẢN GỐC, sau đó mới "vá" applyAuthState để thêm checkAdminAccess().

        

        // Khởi động
        applyAuthState();
        // Nếu đã đăng nhập từ trước: hiện profile từ cache ngay, rồi đồng bộ lại từ máy chủ
        // (ảnh đại diện/ảnh bìa có thể đã đổi ở thiết bị khác, hoặc vừa đăng nhập chưa có cache).
        if (Auth.isLoggedIn()) {
            const cached = Auth.getProfile();
            if (cached) renderProfile(cached);
            syncMyProfile();
        }
        loadFeed('foryou');

        // Gọi checkAdminAccess sau khi applyAuthState
        const _origApplyAuthState = applyAuthState;
        applyAuthState = function () {
            _origApplyAuthState();
            checkAdminAccess();
        };
        // Xác minh quyền admin với máy chủ ngay khi tải trang (trước đây chỉ chạy ở lần applyAuthState sau).
        checkAdminAccess();
