// assets/js/login.js

// Lấy 2 hàm xử lý Firebase từ file auth.js (Nhớ chạy local server để tránh lỗi CORS import)
import { handleLogin, handleRegister } from './auth.js';

document.addEventListener('DOMContentLoaded', () => {
    initAuthTabs();
    initFormSubmits();
});

// =========================================
// 1. XỬ LÝ CHUYỂN ĐỔI TAB (ĐĂNG NHẬP / ĐĂNG KÝ)
// =========================================
function initAuthTabs() {
    const tabs = document.querySelectorAll('.auth-tab');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            // Lấy id của form cần hiển thị (login hoặc register) từ data-target
            const target = e.target.getAttribute('data-target');

            // Xóa class active ở tab và form hiện tại
            document.querySelector('.auth-tab.active').classList.remove('active');
            document.querySelector('.auth-form.active').classList.remove('active');

            // Thêm class active vào tab vừa click
            e.target.classList.add('active');
            
            // Hiển thị form tương ứng
            document.getElementById(`form-${target}`).classList.add('active');
        });
    });
}

// =========================================
// 2. XỬ LÝ GỬI DỮ LIỆU (SUBMIT FORM)
// =========================================
function initFormSubmits() {
    const loginForm = document.getElementById('form-login');
    const registerForm = document.getElementById('form-register');

    // Sự kiện ĐĂNG NHẬP
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault(); // Chặn việc trình duyệt tự động load lại trang
            
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;
            
            // Gọi hàm handleLogin (đã import từ auth.js)
            handleLogin(email, password);
        });
    }

    // Sự kiện ĐĂNG KÝ
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const email = document.getElementById('register-email').value;
            const password = document.getElementById('register-password').value;
            const confirmPassword = document.getElementById('register-confirm-password').value;

            // Validate logic Frontend cơ bản trước khi đẩy lên Firebase
            if (password !== confirmPassword) {
                alert('Mật khẩu xác nhận không khớp! Vui lòng nhập lại.');
                return; // Dừng lại, không chạy tiếp
            }

            // Gọi hàm handleRegister (đã import từ auth.js)
            handleRegister(email, password);
        });
    }
}