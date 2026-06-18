import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };

// ===== Toast =====
function showToast(message, type = "success") {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));
  setTimeout(() => { toast.classList.remove("show"); setTimeout(() => toast.remove(), 400); }, 3000);
}
window.showToast = showToast;

// ===== Hamburger =====
document.addEventListener("DOMContentLoaded", () => {
  const hamburger = document.querySelector(".hamburger");
  const navLinks = document.querySelector(".nav-links");
  if (hamburger) {
    hamburger.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });
  }
  document.addEventListener("click", (e) => {
    if (navLinks && !e.target.closest("nav")) navLinks.classList.remove("open");
  });

  // Highlight active link
  const path = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(`.nav-links a[href="${path}"]`).forEach(el => el.classList.add("active"));

  // Re-check auth on page load to update nav
  setupAuthObserver();
});

function setupAuthObserver() {
  onAuthStateChanged(auth, (user) => {
    const navLinks = document.querySelector(".nav-links");
    if (!navLinks) return;

    const authItems = navLinks.querySelectorAll(".auth-item, .guest-item, .nav-user-item");

    if (user) {
      // Logged in: show dashboard, profile, logout
      authItems.forEach(el => el.remove());
      const userSection = document.createElement("div");
      userSection.className = "nav-user";
      userSection.innerHTML = `
        <div class="avatar">${user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}</div>
        <span style="font-size:0.85rem;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${user.displayName || user.email}</span>
        <a href="dashboard.html" class="btn-nav" style="background:rgba(255,255,255,0.15);color:#fff !important;padding:0.4rem 0.9rem;font-size:0.85rem">Dashboard</a>
        <button id="navLogout">Logout</button>
      `;
      navLinks.appendChild(userSection);
      document.getElementById("navLogout")?.addEventListener("click", async () => {
        await signOut(auth);
        showToast("Logged out successfully");
        window.location.href = "index.html";
      });
    } else {
      // Logged out: show login, signup
      authItems.forEach(el => el.remove());
      const guestSection = document.createElement("div");
      guestSection.className = "nav-user";
      guestSection.innerHTML = `
        <a href="login.html" style="color:rgba(255,255,255,0.9)">Login</a>
        <a href="signup.html" class="btn-nav">Sign Up</a>
      `;
      navLinks.appendChild(guestSection);
    }

    // Remove old auth items
    navLinks.querySelectorAll(".auth-item, .guest-item, .nav-user-item").forEach(el => el.remove());
  });
}

// ===== Protect Dashboard / Profile =====
export function protectPage() {
  return new Promise((resolve, reject) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      if (user) resolve(user);
      else {
        showToast("Please log in to access this page", "error");
        setTimeout(() => { window.location.href = "login.html"; }, 1000);
        reject(null);
      }
    });
  });
}
