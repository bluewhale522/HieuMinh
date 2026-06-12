// assets/js/firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Thông tin cấu hình (Thầy lấy trong Firebase Console -> Project Settings)
const firebaseConfig = {
  apiKey: "AIzaSyBLaikCq6K8pkOyVI2HLsBAZMlVmpAtUrc",
  authDomain: "mindx-project-jsi01-tn.firebaseapp.com",
  projectId: "mindx-project-jsi01-tn",
  storageBucket: "mindx-project-jsi01-tn.firebasestorage.app",
  messagingSenderId: "901935405955",
  appId: "1:901935405955:web:95c0b8e4ab02977ebab4b6",
  measurementId: "G-3T41KVHTBN",
};

// Khởi tạo Firebase App
const app = initializeApp(firebaseConfig);

// Khởi tạo và xuất các dịch vụ Auth và Firestore để các file khác dùng
export const auth = getAuth(app);
export const db = getFirestore(app);