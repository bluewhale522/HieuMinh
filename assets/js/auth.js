// assets/js/auth.js
import { auth } from './firebase-config.js';
import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// =========================================
// 1. THEO DÕI TRẠNG THÁI ĐĂNG NHẬP (AUTH OBSERVER)
// =========================================
// Hàm này tự động chạy mỗi khi load trang hoặc khi trạng thái auth thay đổi
onAuthStateChanged(auth, (user) => {
    const accountActionItem = document.querySelector('.header__actions .action-item:first-child .action-content');
    
    if (user) {
        // Nếu ĐÃ đăng nhập
        const emailPrefix = user.email.split('@')[0]; // Lấy phần tên trước @ làm tên hiển thị tạm thời
        
        if (accountActionItem) {
            accountActionItem.innerHTML = `
                <span class="action-title">Xin chào,</span>
                <div class="user-menu" style="display: flex; gap: 10px; align-items: center;">
                    <a href="#" class="action-link text-primary">${emailPrefix}</a>
                    <span style="color: #ccc;">|</span>
                    <a href="#" id="btnLogout" class="action-link" style="color: var(--text-light); font-weight: normal;">Đăng xuất</a>
                </div>
            `;

            // Gắn sự kiện cho nút Đăng xuất vừa được tạo ra
            document.getElementById('btnLogout').addEventListener('click', (e) => {
                e.preventDefault();
                handleLogout();
            });
        }
    } else {
        // Nếu CHƯA đăng nhập
        if (accountActionItem) {
            accountActionItem.innerHTML = `
                <span class="action-title">Tài khoản</span>
                <a href="../pages/login.html" class="action-link">Đăng nhập / Đăng ký</a>
            `;
        }
    }
});

// =========================================
// 2. HÀM ĐĂNG KÝ (SIGN UP)
// =========================================
export const handleRegister = async (email, password) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        alert('Đăng ký thành công! Chào mừng ' + user.email);
        // Chuyển hướng về trang chủ sau khi đăng ký thành công
        window.location.href = '../index.html'; 
    } catch (error) {
        const errorCode = error.code;
        const errorMessage = error.message;
        
        // Xử lý lỗi thân thiện với người dùng
        if (errorCode === 'auth/email-already-in-use') {
            alert('Email này đã được sử dụng. Vui lòng đăng nhập!');
        } else if (errorCode === 'auth/weak-password') {
            alert('Mật khẩu quá yếu. Hãy nhập ít nhất 6 ký tự.');
        } else {
            alert('Lỗi đăng ký: ' + errorMessage);
        }
    }
};

// =========================================
// 3. HÀM ĐĂNG NHẬP (SIGN IN)
// =========================================
export const handleLogin = async (email, password) => {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        alert('Đăng nhập thành công!');
        window.location.href = '../index.html';
    } catch (error) {
        const errorCode = error.code;
        
        // Xử lý thông báo lỗi
        if (errorCode === 'auth/user-not-found' || errorCode === 'auth/wrong-password' || errorCode === 'auth/invalid-credential') {
            alert('Email hoặc mật khẩu không chính xác!');
        } else {
            alert('Lỗi đăng nhập: ' + error.message);
        }
    }
};

// =========================================
// 4. HÀM ĐĂNG XUẤT (SIGN OUT)
// =========================================
export const handleLogout = async () => {
    try {
        await signOut(auth);
        alert('Đã đăng xuất thành công!');
        // Reload lại trang hoặc đá về trang chủ
        window.location.reload(); 
    } catch (error) {
        alert('Lỗi đăng xuất: ' + error.message);
    }
};