// assets/js/products.js
import { db } from "./firebase-config.js";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Khởi tạo các mảng để lưu trữ trạng thái bộ lọc
let currentFilters = {
  brands: [],
  sizes: [],
  maxPrice: 5000000,
  sortBy: "newest",
};

document.addEventListener("DOMContentLoaded", () => {
  initPriceSlider();
  initFilterEvents();
  loadProducts(); // Load toàn bộ sản phẩm ở lần đầu tiên
});

// =========================================
// 1. XỬ LÝ THANH TRƯỢT KHOẢNG GIÁ
// =========================================
function initPriceSlider() {
  const priceSlider = document.getElementById("priceRange");
  const priceValue = document.querySelector(".price-value");

  if (!priceSlider || !priceValue) return;

  priceSlider.addEventListener("input", (e) => {
    const value = parseInt(e.target.value);
    // Dùng hàm formatCurrencyVND đã định nghĩa ở main.js
    priceValue.textContent = `0đ - ${window.formatCurrencyVND(value)}`;

    // Cập nhật state bộ lọc
    currentFilters.maxPrice = value;
  });

  // Chỉ gọi hàm load dữ liệu khi người dùng thả chuột (change) để tránh gọi Firebase liên tục
  priceSlider.addEventListener("change", () => {
    loadProducts();
  });
}

// =========================================
// 2. XỬ LÝ CÁC SỰ KIỆN LỌC (CHECKBOX & SIZE)
// =========================================
function initFilterEvents() {
  // 2.1. Lọc theo Thương hiệu
  const brandCheckboxes = document.querySelectorAll(
    '.filter-group:nth-child(2) input[type="checkbox"]',
  );
  brandCheckboxes.forEach((checkbox) => {
    checkbox.addEventListener("change", (e) => {
      // Lấy tên thương hiệu từ label bọc ngoài (bỏ đi phần số lượng (45) ở cuối)
      const brandText = e.target
        .closest("label")
        .textContent.trim()
        .split(" ")[0];

      if (e.target.checked) {
        currentFilters.brands.push(brandText);
      } else {
        currentFilters.brands = currentFilters.brands.filter(
          (b) => b !== brandText,
        );
      }
      loadProducts();
    });
  });

  // 2.2. Lọc theo Size
  const sizeBtns = document.querySelectorAll(".size-grid .size-btn");
  sizeBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const btnElement = e.target;
      btnElement.classList.toggle("active");

      const size = parseInt(btnElement.textContent);
      if (btnElement.classList.contains("active")) {
        currentFilters.sizes.push(size);
      } else {
        currentFilters.sizes = currentFilters.sizes.filter((s) => s !== size);
      }
      loadProducts();
    });
  });

  // 2.3. Sắp xếp (Sort)
  const sortSelect = document.getElementById("sort");
  if (sortSelect) {
    sortSelect.addEventListener("change", (e) => {
      currentFilters.sortBy = e.target.value;
      sortProducts(currentFilters.sortBy);
    });
  }

  // Hàm thực thi thuật toán sắp xếp mảng dữ liệu (Thêm vào cuối file)
  function sortProducts(by) {
    // Lấy tất cả các DOM product-card đang hiển thị
    const grid = document.querySelector(".products-page .products__grid");
    let items = Array.from(grid.querySelectorAll(".product-card"));

    // Sắp xếp các phần tử DOM dựa trên giá trị text của .price-current
    if (by === "price-asc") {
      items.sort((a, b) => extractPrice(a) - extractPrice(b)); // Giá thấp đến cao
    } else if (by === "price-desc") {
      items.sort((a, b) => extractPrice(b) - extractPrice(a)); // Giá cao đến thấp
    }

    // Render lại mảng đã sắp xếp vào DOM
    grid.innerHTML = "";
    items.forEach((item) => grid.appendChild(item));
  }

  // Hàm tiện ích hỗ trợ bóc tách số tiền từ chuỗi (VD: "2.690.000đ" -> 2690000)
  function extractPrice(card) {
    const priceText = card.querySelector(".price-current").textContent;
    return parseInt(priceText.replace(/[^0-9]/g, ""));
  }

  // 2.4 Nút Xóa lọc
  const clearFilterBtn = document.querySelector(".text-red.mt-2");
  if (clearFilterBtn) {
    clearFilterBtn.addEventListener("click", () => {
      // Reset toàn bộ UI
      brandCheckboxes.forEach((cb) => (cb.checked = false));
      sizeBtns.forEach((btn) => btn.classList.remove("active"));
      document.getElementById("priceRange").value = 5000000;
      document.querySelector(".price-value").textContent = "0đ - 5.000.000đ";

      // Reset mảng điều kiện
      currentFilters = {
        brands: [],
        sizes: [],
        maxPrice: 5000000,
        sortBy: "newest",
      };
      loadProducts();
    });
  }
}

// =========================================
// 3. KÉO DỮ LIỆU TỪ FIREBASE DỰA TRÊN BỘ LỌC
// =========================================
async function loadProducts() {
  const productsGrid = document.querySelector(".products-page .products__grid");
  if (!productsGrid) return;

  productsGrid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 4rem;">Đang tải dữ liệu...</div>`;

  try {
    const productsRef = collection(db, "products");
    let queryConstraints = [];

    // Thêm điều kiện lọc giá
    queryConstraints.push(where("price", "<=", currentFilters.maxPrice));

    // Thêm điều kiện lọc thương hiệu (Firebase 'in' chỉ hỗ trợ mảng tối đa 10 phần tử)
    if (currentFilters.brands.length > 0) {
      queryConstraints.push(where("brand", "in", currentFilters.brands));
    }

    // Tạo câu query cuối cùng
    const q = query(productsRef, ...queryConstraints);
    const querySnapshot = await getDocs(q);

    productsGrid.innerHTML = "";
    let results = [];

    // Đổ dữ liệu ra mảng tạm để xử lý thêm (Lọc mảng con (sizes) và Sort)
    querySnapshot.forEach((doc) => {
      results.push({ id: doc.id, ...doc.data() });
    });

    // Lọc theo Size (Vì Firestore không hỗ trợ lọc array-contains trên nhiều field cùng lúc)
    if (currentFilters.sizes.length > 0) {
      results = results.filter((product) => {
        // Kiểm tra xem mảng availableSizes của sản phẩm có chứa ít nhất 1 size người dùng đang chọn không
        if (!product.availableSizes) return false;
        return currentFilters.sizes.some((size) =>
          product.availableSizes.includes(size),
        );
      });
    }

    // Sắp xếp dữ liệu (Sort)
    if (currentFilters.sortBy === "price-asc") {
      results.sort((a, b) => a.price - b.price);
    } else if (currentFilters.sortBy === "price-desc") {
      results.sort((a, b) => b.price - a.price);
    }

    if (results.length === 0) {
      productsGrid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 4rem;">Không tìm thấy sản phẩm nào phù hợp với bộ lọc.</div>`;
      return;
    }

    // Render ra giao diện
    results.forEach((product) => {
      const priceHTML =
        product.discount > 0
          ? `<span class="price-current text-red">${window.formatCurrencyVND(product.price * (1 - product.discount / 100))}</span>
                   <span class="price-old">${window.formatCurrencyVND(product.price)}</span>`
          : `<span class="price-current text-red">${window.formatCurrencyVND(product.price)}</span>`;

      const badgeHTML =
        product.discount > 0
          ? `<div class="product-card__badges"><span class="badge badge--sale">-${product.discount}%</span></div>`
          : "";

      const productCard = document.createElement("div");
      productCard.className = "product-card";
      productCard.innerHTML = `
                ${badgeHTML}
                <a href="detail.html?id=${product.id}" class="product-card__img-wrapper">
                    <img src="${product.image || "../assets/images/products/default-shoe.jpg"}" alt="${product.name}" class="product-card__img">
                </a>
                <div class="product-card__info">
                    <span class="product-card__brand">${product.brand || "HM Sport"}</span>
                    <a href="detail.html?id=${product.id}" class="product-card__name">${product.name}</a>
                    <div class="product-card__price">
                        ${priceHTML}
                    </div>
                </div>
            `;
      productsGrid.appendChild(productCard);
    });
  } catch (error) {
    console.error("Lỗi: ", error);
    productsGrid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: red; padding: 4rem;">Lỗi tải dữ liệu. Hãy đảm bảo index Firestore đã được tạo.</div>`;
  }
}
