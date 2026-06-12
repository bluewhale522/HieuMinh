// assets/js/main.js

// Lắng nghe sự kiện khi toàn bộ HTML đã được tải xong
document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    initStickyHeader();
});

// =========================================
// 1. XỬ LÝ MENU DI ĐỘNG (HAMBURGER MENU)
// =========================================
function initMobileMenu() {
    // Lấy các phần tử DOM cần thiết
    const categoryBtn = document.querySelector('.nav__category-btn');
    const navMenu = document.querySelector('.nav__menu');
    
    // Nếu không tồn tại các phần tử này trên trang thì thoát hàm để tránh lỗi
    if (!categoryBtn || !navMenu) return;

    // Xử lý sự kiện click vào nút "Danh mục sản phẩm"
    categoryBtn.addEventListener('click', (e) => {
        // Ngăn chặn sự kiện click lan ra ngoài (event bubbling)
        e.stopPropagation();
        
        // Bật/tắt class 'active' cho menu
        // (Khi có class 'active', CSS sẽ thiết lập display: flex thay vì none trên mobile)
        navMenu.classList.toggle('active');
        
        // Đổi icon từ bars (3 dấu gạch ngang) sang times (dấu X) khi menu mở
        const icon = categoryBtn.querySelector('i');
        if (navMenu.classList.contains('active')) {
            icon.classList.remove('fa-bars');
            icon.classList.add('fa-xmark');
        } else {
            icon.classList.remove('fa-xmark');
            icon.classList.add('fa-bars');
        }
    });

    // Lắng nghe sự kiện click trên toàn bộ document để đóng menu khi bấm ra ngoài
    document.addEventListener('click', (e) => {
        const isClickInsideMenu = navMenu.contains(e.target);
        const isClickOnBtn = categoryBtn.contains(e.target);

        // Nếu menu đang mở và người dùng click ra ngoài khu vực menu & nút bấm
        if (navMenu.classList.contains('active') && !isClickInsideMenu && !isClickOnBtn) {
            navMenu.classList.remove('active');
            const icon = categoryBtn.querySelector('i');
            icon.classList.remove('fa-xmark');
            icon.classList.add('fa-bars');
        }
    });
}

// =========================================
// 2. HIỆU ỨNG HEADER KHI CUỘN TRANG (STICKY HEADER)
// =========================================
function initStickyHeader() {
    const header = document.querySelector('.header');
    
    if (!header) return;

    // Bắt sự kiện cuộn chuột (scroll)
    window.addEventListener('scroll', () => {
        // Lấy vị trí cuộn hiện tại theo trục Y
        const currentScrollY = window.scrollY;

        // Nếu cuộn xuống quá 50px, thêm bóng đổ và thu gọn header lại một chút
        if (currentScrollY > 50) {
            header.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.08)';
            // Tùy chọn: Có thể thu nhỏ logo hoặc ẩn topbar tại đây để tối ưu không gian hiển thị
        } else {
            // Khi cuộn lên sát đỉnh trang, đưa về trạng thái bóng đổ nhẹ ban đầu
            header.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)';
        }
    });
}

// =========================================
// 3. UTILITY FUNCTIONS (DÙNG CHUNG TOÀN CỤC)
// =========================================

/**
 * Hàm định dạng tiền tệ VNĐ (Có thể dùng ở detail.js, cart.js)
 * Dùng từ khóa 'export' nếu sử dụng dưới dạng ES6 Module, 
 * hoặc gắn vào biến toàn cục window để gọi trực tiếp.
 */
window.formatCurrencyVND = function(number) {
    if (isNaN(number)) return '0đ';
    return new Intl.NumberFormat('vi-VN').format(number) + 'đ';
};

/**
 * Hàm hỗ trợ lấy Query Parameters từ URL (Ví dụ: lấy id từ ?id=123)
 */
window.getURLParameter = function(paramName) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(paramName);
};

window.showToast = function(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    // Tự động ẩn sau 2.8 giây
    setTimeout(() => t.classList.remove('show'), 2800);
};

