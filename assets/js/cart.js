// assets/js/cart.js
import { db } from './firebase-config.js';
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Lấy dữ liệu giỏ hàng từ Local Storage
let cart = JSON.parse(localStorage.getItem('hmSportCart')) || [];
let currentDiscount = 0; // Lưu số tiền được giảm giá (mặc định 0đ)
const SHIPPING_FEE = 30000; // Phí ship cố định 30k

document.addEventListener('DOMContentLoaded', () => {
    renderCart();
    initCartEvents();
    initPromoCode();
    initCheckout();
});

// =========================================
// 1. RENDER GIỎ HÀNG RA GIAO DIỆN
// =========================================
function renderCart() {
    const cartTable = document.querySelector('.cart__table');
    const headerHTML = `
        <div class="cart__table-header">
            <div class="col-product">SẢN PHẨM</div>
            <div class="col-price">ĐƠN GIÁ</div>
            <div class="col-qty">SỐ LƯỢNG</div>
            <div class="col-total">THÀNH TIỀN</div>
            <div class="col-action"></div>
        </div>
    `;

    // Nếu giỏ hàng trống
    if (cart.length === 0) {
        cartTable.innerHTML = headerHTML + `
            <div style="padding: 4rem; text-align: center; color: var(--text-light); font-size: 1.5rem;">
                Giỏ hàng của bạn đang trống.<br>
                <a href="products.html" class="btn btn--primary mt-3">Mua sắm ngay</a>
            </div>
        `;
        updateOrderSummary();
        updateCartIcon();
        return;
    }

    // Nếu có hàng, render từng dòng sản phẩm
    let rowsHTML = '';
    cart.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        
        // Thêm thuộc tính data-index để biết chính xác người dùng đang thao tác với sản phẩm nào trong mảng
        rowsHTML += `
            <div class="cart__row" data-index="${index}">
                <div class="col-product">
                    <a href="detail.html?id=${item.id}" class="cart-item__img-wrapper">
                        <img src="${item.image}" alt="${item.name}">
                    </a>
                    <div class="cart-item__info">
                        <a href="detail.html?id=${item.id}" class="cart-item__name">${item.name}</a>
                        <span class="cart-item__variant">Size: ${item.size}</span>
                    </div>
                </div>
                <div class="col-price">${window.formatCurrencyVND(item.price)}</div>
                <div class="col-qty">
                    <div class="qty-control">
                        <button class="qty-btn minus">-</button>
                        <input type="number" value="${item.quantity}" min="1" class="qty-input" readonly>
                        <button class="qty-btn plus">+</button>
                    </div>
                </div>
                <div class="col-total fw-bold">${window.formatCurrencyVND(itemTotal)}</div>
                <div class="col-action">
                    <button class="btn-remove" title="Xóa sản phẩm"><i class="fa-solid fa-trash-can"></i></button>
                </div>
            </div>
        `;
    });

    cartTable.innerHTML = headerHTML + rowsHTML;
    updateOrderSummary();
    updateCartIcon();
}

// =========================================
// 2. KỸ THUẬT EVENT DELEGATION (XỬ LÝ SỰ KIỆN TRÊN THẺ CHA)
// =========================================
function initCartEvents() {
    const cartTable = document.querySelector('.cart__table');
    
    if (!cartTable) return;

    cartTable.addEventListener('click', (e) => {
        // Tìm element chứa class .cart__row gần nhất để lấy index
        const row = e.target.closest('.cart__row');
        if (!row) return;
        
        const index = parseInt(row.getAttribute('data-index'));

        // Xử lý nút Xóa (Trash)
        if (e.target.closest('.btn-remove')) {
            if (confirm('Bạn có chắc chắn muốn xóa sản phẩm này khỏi giỏ hàng?')) {
                cart.splice(index, 1); // Xóa 1 phần tử tại vị trí index
                saveAndRender();
            }
        }

        // Xử lý nút Trừ (-)
        if (e.target.classList.contains('minus')) {
            if (cart[index].quantity > 1) {
                cart[index].quantity -= 1;
                saveAndRender();
            }
        }

        // Xử lý nút Cộng (+)
        if (e.target.classList.contains('plus')) {
            cart[index].quantity += 1;
            saveAndRender();
        }
    });
}

// =========================================
// 3. TÍNH TOÁN BẢNG TỔNG TIỀN (ORDER SUMMARY)
// =========================================
function updateOrderSummary() {
    const subtotalEl = document.querySelector('.summary-item:nth-child(1) span:last-child');
    const discountEl = document.querySelector('.summary-item:nth-child(2)');
    const totalEl = document.querySelector('.summary-total .text-red');

    if (!subtotalEl || !discountEl || !totalEl) return;

    // Tính Tạm tính bằng hàm reduce của mảng
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Cập nhật Tạm tính
    subtotalEl.textContent = window.formatCurrencyVND(subtotal);

    // Xử lý hiển thị phần Giảm giá
    if (currentDiscount > 0) {
        discountEl.style.display = 'flex';
        discountEl.querySelector('span:last-child').textContent = `-${window.formatCurrencyVND(currentDiscount)}`;
    } else {
        discountEl.style.display = 'none';
    }

    // Tính Tổng tiền
    let finalTotal = 0;
    if (cart.length > 0) {
        finalTotal = subtotal - currentDiscount + SHIPPING_FEE;
    }
    
    totalEl.textContent = window.formatCurrencyVND(finalTotal);
}

// =========================================
// 4. XỬ LÝ MÃ GIẢM GIÁ
// =========================================
function initPromoCode() {
    const promoInput = document.querySelector('.input-promo');
    const promoBtn = document.querySelector('.promo-code .btn');

    if (!promoBtn) return;

    promoBtn.addEventListener('click', () => {
        const code = promoInput.value.trim().toUpperCase();
        
        if (cart.length === 0) {
            alert('Giỏ hàng trống, không thể áp dụng mã!');
            return;
        }

        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

        // Code logic giả lập mã giảm giá
        if (code === 'HM10') {
            currentDiscount = subtotal * 0.1; // Giảm 10%
            alert('Áp dụng mã giảm giá 10% thành công!');
        } else if (code === 'FREESHIP') {
            currentDiscount = SHIPPING_FEE; // Giảm bằng đúng phí ship
            alert('Áp dụng mã miễn phí vận chuyển thành công!');
        } else {
            currentDiscount = 0;
            alert('Mã giảm giá không hợp lệ hoặc đã hết hạn!');
        }

        updateOrderSummary();
    });
}

// =========================================
// 5. ĐẶT HÀNG (LƯU ORDER LÊN FIREBASE)
// =========================================
function initCheckout() {
    const checkoutBtn = document.querySelector('.btn-checkout');
    
    if (!checkoutBtn) return;

    checkoutBtn.addEventListener('click', async () => {
        if (cart.length === 0) {
            alert('Vui lòng thêm sản phẩm vào giỏ trước khi thanh toán!');
            return;
        }

        // Tắt nút để tránh click 2 lần
        checkoutBtn.disabled = true;
        checkoutBtn.textContent = 'ĐANG XỬ LÝ...';

        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const finalTotal = subtotal - currentDiscount + SHIPPING_FEE;

        // Tạo object Đơn hàng
        const orderData = {
            items: cart,
            subtotal: subtotal,
            discount: currentDiscount,
            shippingFee: SHIPPING_FEE,
            totalAmount: finalTotal,
            status: 'pending', // Trạng thái: Chờ xử lý
            createdAt: serverTimestamp() // Lấy thời gian chuẩn của máy chủ Firebase
        };

        try {
            // Đẩy vào collection 'orders' trên Firestore
            const docRef = await addDoc(collection(db, "orders"), orderData);
            
            alert(`Đặt hàng thành công! Mã đơn hàng của bạn là: ${docRef.id}`);
            
            // Xóa giỏ hàng sau khi đặt thành công
            localStorage.removeItem('hmSportCart');
            cart = [];
            currentDiscount = 0;
            saveAndRender();
            
            // Chuyển về trang chủ (hoặc trang cảm ơn)
            window.location.href = '../index.html';

        } catch (error) {
            console.error("Lỗi khi đặt hàng: ", error);
            alert('Đã có lỗi xảy ra trong quá trình đặt hàng. Vui lòng thử lại!');
            checkoutBtn.disabled = false;
            checkoutBtn.textContent = 'THANH TOÁN NGAY';
        }
    });
}

// =========================================
// HÀM TIỆN ÍCH TRONG FILE
// =========================================
function saveAndRender() {
    localStorage.setItem('hmSportCart', JSON.stringify(cart));
    renderCart();
}

function updateCartIcon() {
    const cartCountEl = document.querySelector('.cart-count');
    const cartPriceEl = document.querySelector('.header__actions .cart-price');
    
    if (cartCountEl && cartPriceEl) {
        // Đếm tổng số lượng (ví dụ mua 2 đôi giày giống nhau thì là 2)
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        
        cartCountEl.textContent = totalItems;
        cartPriceEl.textContent = window.formatCurrencyVND(subtotal);
    }
}