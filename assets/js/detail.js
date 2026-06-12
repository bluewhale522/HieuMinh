// assets/js/detail.js
import { db } from './firebase-config.js';
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Biến toàn cục lưu trữ thông tin sản phẩm hiện tại đang xem
let currentProduct = null;
let selectedSize = null;
let currentQuantity = 1;

document.addEventListener('DOMContentLoaded', () => {
    initGallery();
    initTabs();
    initQuantityControl();
    loadProductDetail();
});

// =========================================
// 1. KÉO DỮ LIỆU SẢN PHẨM TỪ FIREBASE
// =========================================
async function loadProductDetail() {
    // Lấy ID sản phẩm từ URL (Ví dụ: detail.html?id=ABC123XYZ)
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');

    if (!productId) {
        alert("Không tìm thấy mã sản phẩm!");
        window.location.href = '../index.html'; // Đá về trang chủ nếu URL không hợp lệ
        return;
    }

    try {
        // Trỏ tới đúng Document chứa ID đó trong collection 'products'
        const docRef = doc(db, 'products', productId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            currentProduct = { id: docSnap.id, ...docSnap.data() };
            renderProductUI(currentProduct);
            initSizeSelection(); // Phải gọi sau khi render UI thì mới có các nút Size để gán sự kiện
            initAddToCart();
        } else {
            document.querySelector('.product-detail__layout').innerHTML = `<h2>Sản phẩm không tồn tại hoặc đã bị xóa.</h2>`;
        }
    } catch (error) {
        console.error("Lỗi khi lấy chi tiết sản phẩm:", error);
    }
}

// =========================================
// 2. RENDER DỮ LIỆU LÊN GIAO DIỆN (DOM MANIPULATION)
// =========================================
function renderProductUI(product) {
    // Cập nhật Breadcrumb & Tiêu đề
    document.querySelector('.breadcrumb .current').textContent = product.name;
    document.querySelector('.product-title').textContent = product.name;
    document.title = `${product.name} - HM SPORT`;

    // Cập nhật Thông tin Meta (Thương hiệu, Mã SP)
    document.querySelector('.meta-brand strong').textContent = product.brand;
    document.querySelector('.meta-sku strong').textContent = product.sku || product.id;
    
    // Xử lý Giá & Nhãn giảm giá
    const priceBox = document.querySelector('.product-price-box');
    if (product.discount > 0) {
        const currentPrice = product.price * (1 - product.discount / 100);
        priceBox.innerHTML = `
            <span class="price-current">${window.formatCurrencyVND(currentPrice)}</span>
            <span class="price-old">${window.formatCurrencyVND(product.price)}</span>
            <span class="badge badge--sale">-${product.discount}%</span>
        `;
    } else {
        priceBox.innerHTML = `<span class="price-current">${window.formatCurrencyVND(product.price)}</span>`;
    }

    // Render Nút Size
    if (product.availableSizes && product.availableSizes.length > 0) {
        const sizeContainer = document.querySelector('.size-options');
        sizeContainer.innerHTML = ''; // Xóa size HTML mẫu
        
        product.availableSizes.forEach((size, index) => {
            // Mặc định chọn size đầu tiên
            const isActive = index === 0 ? 'active' : '';
            if (index === 0) selectedSize = size; 

            sizeContainer.innerHTML += `<button class="size-btn ${isActive}" data-size="${size}">${size}</button>`;
        });
    }

    // Render Nội dung Tabs (Mô tả)
    if (product.description) {
        document.getElementById('tab-desc').innerHTML = `<p>${product.description}</p>`;
    }

    // Render Gallery Ảnh
    if (product.images && product.images.length > 0) {
        document.getElementById('mainImage').src = product.images[0];
        
        const thumbnailContainer = document.querySelector('.gallery__thumbnails');
        thumbnailContainer.innerHTML = '';
        
        product.images.forEach((imgSrc, index) => {
            const isActive = index === 0 ? 'active' : '';
            thumbnailContainer.innerHTML += `
                <div class="thumbnail-item ${isActive}">
                    <img src="${imgSrc}" alt="Thumbnail ${index + 1}">
                </div>
            `;
        });
        
        // Gán lại sự kiện cho các thumbnail vừa được render mới
        initGallery();
    }
}

// =========================================
// 3. XỬ LÝ THƯ VIỆN ẢNH (GALLERY INTERACTION)
// =========================================
function initGallery() {
    const mainImage = document.getElementById('mainImage');
    const thumbnails = document.querySelectorAll('.thumbnail-item');

    thumbnails.forEach(thumb => {
        thumb.addEventListener('click', function() {
            // Đổi viền active
            document.querySelector('.thumbnail-item.active')?.classList.remove('active');
            this.classList.add('active');

            // Đổi ảnh chính bằng source của ảnh thu nhỏ vừa click
            const imgSrc = this.querySelector('img').src;
            mainImage.src = imgSrc;
        });
    });
}

// =========================================
// 4. XỬ LÝ CHỌN SIZE
// =========================================
function initSizeSelection() {
    const sizeBtns = document.querySelectorAll('.size-btn');
    sizeBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelector('.size-btn.active')?.classList.remove('active');
            this.classList.add('active');
            
            // Lưu lại size người dùng vừa chọn vào biến toàn cục
            selectedSize = this.getAttribute('data-size');
        });
    });
}

// =========================================
// 5. XỬ LÝ TĂNG GIẢM SỐ LƯỢNG
// =========================================
function initQuantityControl() {
    const btnMinus = document.querySelector('.qty-btn.minus');
    const btnPlus = document.querySelector('.qty-btn.plus');
    const inputQty = document.querySelector('.qty-input');

    if (!btnMinus || !btnPlus || !inputQty) return;

    btnMinus.addEventListener('click', () => {
        let qty = parseInt(inputQty.value);
        if (qty > 1) {
            qty--;
            inputQty.value = qty;
            currentQuantity = qty;
        }
    });

    btnPlus.addEventListener('click', () => {
        let qty = parseInt(inputQty.value);
        qty++;
        inputQty.value = qty;
        currentQuantity = qty;
    });

    // Chặn người dùng nhập chữ hoặc số âm vào ô input
    inputQty.addEventListener('change', function() {
        let qty = parseInt(this.value);
        if (isNaN(qty) || qty < 1) {
            qty = 1;
        }
        this.value = qty;
        currentQuantity = qty;
    });
}

// =========================================
// 6. XỬ LÝ TABS THÔNG TIN
// =========================================
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            // Xóa active ở tab cũ
            document.querySelector('.tab-btn.active').classList.remove('active');
            document.querySelector('.tab-panel.active').classList.remove('active');

            // Bật active ở tab mới
            this.classList.add('active');
            const targetId = this.getAttribute('data-tab');
            document.getElementById(targetId).classList.add('active');
        });
    });
}

// =========================================
// 7. XỬ LÝ THÊM VÀO GIỎ HÀNG (LƯU VÀO LOCAL STORAGE)
// =========================================
function initAddToCart() {
    const btnAddCart = document.querySelector('.btn-add-cart');
    const btnBuyNow = document.querySelector('.btn-buy-now');

    const addToCartLogic = () => {
        if (!currentProduct || !selectedSize) {
            alert('Vui lòng chọn Size trước khi thêm vào giỏ hàng!');
            return;
        }

        // Tạo object chứa thông tin món hàng sẽ thêm
        const cartItem = {
            id: currentProduct.id,
            name: currentProduct.name,
            brand: currentProduct.brand,
            image: currentProduct.images ? currentProduct.images[0] : '',
            price: currentProduct.discount > 0 ? currentProduct.price * (1 - currentProduct.discount/100) : currentProduct.price,
            size: selectedSize,
            quantity: currentQuantity
        };

        // Kéo giỏ hàng cũ từ Local Storage về (nếu chưa có thì tạo mảng rỗng)
        let cart = JSON.parse(localStorage.getItem('hmSportCart')) || [];

        // Kiểm tra xem sản phẩm (cùng ID và cùng Size) đã có trong giỏ chưa
        const existingItemIndex = cart.findIndex(item => item.id === cartItem.id && item.size === cartItem.size);

        if (existingItemIndex !== -1) {
            // Có rồi thì cộng dồn số lượng
            cart[existingItemIndex].quantity += cartItem.quantity;
        } else {
            // Chưa có thì đẩy mới vào mảng
            cart.push(cartItem);
        }

        // Lưu ngược mảng đã cập nhật lên lại Local Storage
        localStorage.setItem('hmSportCart', JSON.stringify(cart));
        
        // Cập nhật nhanh số lượng trên icon Header (Nếu thầy có làm hàm update này ở main.js)
        alert('Đã thêm sản phẩm vào giỏ hàng thành công!');
    };

    btnAddCart.addEventListener('click', addToCartLogic);

    btnBuyNow.addEventListener('click', () => {
        addToCartLogic();
        window.location.href = 'cart.html'; // Thêm xong chuyển thẳng sang trang Checkout
    });
}