// assets/js/home.js
import { db } from './firebase-config.js';
import { 
    collection, 
    getDocs, 
    query, 
    where, 
    limit 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Đợi DOM load xong hoàn toàn thì mới thực thi code
document.addEventListener('DOMContentLoaded', () => {
    initProductTabs();
    loadFeaturedProducts('best-seller'); // Mặc định khi vào trang sẽ load sản phẩm "Bán chạy"
});

// =========================================
// 1. LOGIC CHUYỂN ĐỔI TABS SẢN PHẨM
// =========================================
function initProductTabs() {
    const tabs = document.querySelectorAll('.products__tabs .tab-item');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', async (e) => {
            // 1. Xóa class active ở tab cũ
            document.querySelector('.products__tabs .tab-item.active').classList.remove('active');
            
            // 2. Thêm class active vào tab vừa click
            e.target.classList.add('active');
            
            // 3. Xác định loại sản phẩm cần lấy dựa vào tên hiển thị của Tab
            const tabText = e.target.textContent.trim();
            let productType = 'best-seller';
            
            if (tabText === 'Mới nhất') productType = 'newest';
            if (tabText === 'Giảm giá') productType = 'sale';
            
            // 4. Gọi hàm load dữ liệu tương ứng từ Firestore
            await loadFeaturedProducts(productType);
        });
    });
}

// =========================================
// 2. KÉO DỮ LIỆU TỪ FIREBASE FIRESTORE VÀ RENDER UI
// =========================================
async function loadFeaturedProducts(type) {
    const productsGrid = document.querySelector('.products section-padding .products__grid');
    if (!productsGrid) return;

    // Hiển thị trạng thái Loading trong lúc chờ Firebase phản hồi
    productsGrid.innerHTML = `<div class="loading" style="grid-column: 1/-1; text-align: center; font-size: 1.6rem; color: var(--text-light);">Đang tải sản phẩm...</div>`;

    try {
        // Tạo reference tới collection 'products' trên Firestore
        const productsRef = collection(db, 'products');
        let q;

        // Xây dựng câu truy vấn (Query) tùy theo loại Tab
        if (type === 'best-seller') {
            q = query(productsRef, where('isBestSeller', '==', true), limit(4));
        } else if (type === 'newest') {
            q = query(productsRef, where('isNewest', '==', true), limit(4));
        } else if (type === 'sale') {
            q = query(productsRef, where('discount', '>', 0), limit(4));
        }

        // Thực thi truy vấn lấy dữ liệu từ Firebase
        const querySnapshot = await getDocs(q);
        
        // Xóa dòng chữ Loading đi để chuẩn bị chèn thẻ sản phẩm
        productsGrid.innerHTML = '';

        // Nếu không có sản phẩm nào thỏa mãn điều kiện
        if (querySnapshot.empty) {
            productsGrid.innerHTML = `<div class="empty-msg" style="grid-column: 1/-1; text-align: center; font-size: 1.5rem; color: var(--text-light);">Hiện chưa có sản phẩm nào thuộc mục này.</div>`;
            return;
        }

        // Duyệt qua từng tài liệu (document) lấy được từ Firestore
        querySnapshot.forEach((doc) => {
            const product = doc.data();
            const productId = doc.id; // Lấy ID document để làm link sang trang chi tiết

            // Tính toán giá hiển thị dựa trên phần trăm giảm giá (nếu có)
            let priceHTML = `<span class="price-current">${formatCurrency(product.price)}</span>`;
            let badgeHTML = '';

            if (product.discount > 0) {
                const oldPrice = product.price;
                const currentPrice = oldPrice * (1 - product.discount / 100);
                
                priceHTML = `
                    <span class="price-current">${formatCurrency(currentPrice)}</span>
                    <span class="price-old">${formatCurrency(oldPrice)}</span>
                `;
                
                badgeHTML = `
                    <div class="product-card__badges">
                        <span class="badge badge--sale">-${product.discount}%</span>
                    </div>
                `;
            }

            // Tạo cấu trúc HTML cho một thẻ sản phẩm (khớp hoàn toàn với BEM CSS đã làm)
            const productCard = document.createElement('div');
            productCard.className = 'product-card';
            productCard.innerHTML = `
                ${badgeHTML}
                <a href="./pages/detail.html?id=${productId}" class="product-card__img-wrapper">
                    <img src="${product.image || './assets/images/products/default-shoe.jpg'}" alt="${product.name}" class="product-card__img">
                </a>
                <div class="product-card__info">
                    <span class="product-card__brand">${product.brand || 'HM Sport'}</span>
                    <a href="./pages/detail.html?id=${productId}" class="product-card__name">${product.name}</a>
                    <div class="product-card__rating">
                        ${renderStars(product.rating || 5)}
                        <span>(${product.reviewCount || 0})</span>
                    </div>
                    <div class="product-card__price">
                        ${priceHTML}
                    </div>
                </div>
            `;

            // Đẩy thẻ sản phẩm vào lưới hiển thị trên giao diện
            productsGrid.appendChild(productCard);
        });

    } catch (error) {
        console.error("Lỗi khi lấy dữ liệu sản phẩm: ", error);
        productsGrid.innerHTML = `<div class="error-msg" style="grid-column: 1/-1; text-align: center; color: var(--color-primary);">Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại sau!</div>`;
    }
}

// =========================================
// 3. CÁC HÀM TRỢ GIÚP (HELPER FUNCTIONS)
// =========================================

// Hàm format định dạng tiền tệ Việt Nam (Ví dụ: 2690000 -> 2.690.000đ)
function formatCurrency(number) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(number).replace('₫', 'đ');
}

// Hàm sinh mã HTML cho số lượng sao đánh giá tự động
function renderStars(rating) {
    let starsHTML = '';
    const roundedRating = Math.round(rating);
    for (let i = 1; i <= 5; i++) {
        if (i <= roundedRating) {
            starsHTML += `<i class="fa-solid fa-star"></i>`;
        } else {
            starsHTML += `<i class="fa-regular fa-star"></i>`;
        }
    }
    return starsHTML;
}