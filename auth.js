/* =========================================
   TASKIFY - AUTH (login & register)
   Akun disimpan di localStorage browser.
========================================= */

const USERS_KEY = "taskify_users_v1";
const SESSION_KEY = "taskify_session_v1";

const $ = id => document.getElementById(id);

function readUsers() {
    try {
        const list = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
        return Array.isArray(list) ? list : [];
    } catch (e) {
        return [];
    }
}

function saveUsers(list) {
    localStorage.setItem(USERS_KEY, JSON.stringify(list));
}

function getSession() {
    try {
        return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch (e) {
        return null;
    }
}

function setSession(user) {
    const session = {
        userId: user.id,
        name: user.name,
        email: user.email,
        loginAt: new Date().toISOString()
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function logout() {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = "login.html";
}

/* ---------- password hashing ---------- */
function fallbackHash(text) {
    let h1 = 0x811c9dc5;
    let h2 = 0x1000193;
    for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i);
        h1 = (h1 ^ c) * 16777619 >>> 0;
        h2 = (h2 + c * (i + 1) * 2654435761) >>> 0;
    }
    return "[h$1]" + h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
}

async function hashPassword(password) {
    const text = "taskify::" + password;
    if (window.crypto && window.crypto.subtle) {
        try {
            const bytes = new TextEncoder().encode(text);
            const digest = await window.crypto.subtle.digest("SHA-256", bytes);
            return "[sha256]" + Array.from(new Uint8Array(digest))
                .map(b => b.toString(16).padStart(2, "0")).join("");
        } catch (e) {
            /* jatuh ke hash sederhana */
        }
    }
    return fallbackHash(text);
}

/* ---------- helper UI ---------- */
function showError(el, message) {
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
}

function hideError(el) {
    if (!el) return;
    el.textContent = "";
    el.classList.remove("show");
}

function markInvalid(input, invalid) {
    if (!input) return;
    const field = input.closest(".field");
    if (field) field.classList.toggle("invalid", !!invalid);
}

function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(value);
}

function makeId() {
    return "u_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* ---------- password visibility ---------- */
function bindPasswordToggles() {
    document.querySelectorAll(".pw-toggle").forEach(btn => {
        btn.addEventListener("click", () => {
            const input = $(btn.dataset.target);
            if (!input) return;
            const hidden = input.type === "password";
            input.type = hidden ? "text" : "password";
            btn.textContent = hidden ? "Sembunyi" : "Lihat";
            btn.setAttribute("aria-label", hidden ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
        });
    });
}

/* ---------- strength meter ---------- */
function strengthScore(value) {
    let score = 0;
    if (value.length >= 6) score++;
    if (value.length >= 10) score++;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
    if (/[0-9]/.test(value) || /[^A-Za-z0-9]/.test(value)) score++;
    return Math.min(score, 4);
}

function bindStrength() {
    const input = $("register-password");
    const bar = $("password-strength");
    const label = $("password-strength-label");
    if (!input || !bar) return;
    const labels = ["", "Lemah", "Cukup", "Kuat", "Sangat kuat"];
    input.addEventListener("input", () => {
        const score = strengthScore(input.value);
        bar.className = "strength" + (score ? " s" + score : "");
        if (label) label.textContent = input.value ? "Kekuatan sandi: " + labels[score] : "Minimal 6 karakter";
    });
}

/* ---------- halaman login ---------- */
function bindLoginPage() {
    const form = $("login-form");
    if (!form) return;

    bindPasswordToggles();

    if (getSession()) {
        window.location.replace("index.html");
        return;
    }

    const emailInput = $("login-email");
    const successBox = $("login-success");
    const params = new URLSearchParams(window.location.search);
    if (params.get("registered") === "1") {
        if (successBox) {
            successBox.textContent = "Akun berhasil dibuat. Silakan masuk dengan email dan kata sandi kamu.";
            successBox.classList.add("show");
        }
        const prefillEmail = params.get("email");
        if (emailInput && prefillEmail) emailInput.value = prefillEmail;
        try { window.history.replaceState({}, "", "login.html"); } catch (e) {} 
    }

    const passwordInput = $("login-password");
    const errorBox = $("login-error");
    const submit = $("login-submit");

    form.addEventListener("submit", async e => {
        e.preventDefault();
        hideError(errorBox);
        if (successBox) successBox.classList.remove("show");
        markInvalid(emailInput, false);
        markInvalid(passwordInput, false);

        const email = emailInput.value.trim().toLowerCase();
        const password = passwordInput.value;

        if (!email) {
            markInvalid(emailInput, true);
            return showError(errorBox, "Email belum diisi.");
        }
        if (!isEmail(email)) {
            markInvalid(emailInput, true);
            return showError(errorBox, "Format email tidak valid.");
        }
        if (!password) {
            markInvalid(passwordInput, true);
            return showError(errorBox, "Kata sandi belum diisi.");
        }

        submit.disabled = true;
        submit.textContent = "Memproses...";

        const users = readUsers();
        const user = users.find(u => u.email === email);
        const hashed = await hashPassword(password);

        if (!user) {
            submit.disabled = false;
            submit.textContent = "Masuk";
            markInvalid(emailInput, true);
            return showError(errorBox, "Akun dengan email tersebut belum terdaftar. Silakan daftar dulu.");
        }

        if (user.password !== hashed) {
            submit.disabled = false;
            submit.textContent = "Masuk";
            markInvalid(passwordInput, true);
            return showError(errorBox, "Kata sandi salah. Coba lagi.");
        }

        user.lastLoginAt = new Date().toISOString();
        saveUsers(users);
        setSession(user);
        submit.textContent = "Berhasil, membuka...";
        window.location.href = "index.html";
    });
}

/* ---------- halaman daftar ---------- */
function bindRegisterPage() {
    const form = $("register-form");
    if (!form) return;

    bindPasswordToggles();
    bindStrength();

    if (getSession()) {
        window.location.replace("index.html");
        return;
    }

    const nameInput = $("register-name");
    const emailInput = $("register-email");
    const passwordInput = $("register-password");
    const confirmInput = $("register-confirm");
    const agreeInput = $("register-agree");
    const errorBox = $("register-error");
    const submit = $("register-submit");

    form.addEventListener("submit", async e => {
        e.preventDefault();
        hideError(errorBox);
        [nameInput, emailInput, passwordInput, confirmInput].forEach(i => markInvalid(i, false));

        const name = nameInput.value.trim();
        const email = emailInput.value.trim().toLowerCase();
        const password = passwordInput.value;
        const confirm = confirmInput.value;

        if (name.length < 2) {
            markInvalid(nameInput, true);
            return showError(errorBox, "Nama minimal 2 karakter.");
        }
        if (!isEmail(email)) {
            markInvalid(emailInput, true);
            return showError(errorBox, "Format email tidak valid.");
        }
        if (password.length < 6) {
            markInvalid(passwordInput, true);
            return showError(errorBox, "Kata sandi minimal 6 karakter.");
        }
        if (password !== confirm) {
            markInvalid(confirmInput, true);
            return showError(errorBox, "Konfirmasi kata sandi tidak sama.");
        }
        if (agreeInput && !agreeInput.checked) {
            return showError(errorBox, "Centang persetujuan dulu untuk melanjutkan.");
        }

        const users = readUsers();
        if (users.some(u => u.email === email)) {
            markInvalid(emailInput, true);
            return showError(errorBox, "Email ini sudah terdaftar. Silakan masuk.");
        }

        submit.disabled = true;
        submit.textContent = "Membuat akun...";

        const hashed = await hashPassword(password);
        const user = {
            id: makeId(),
            name: name,
            email: email,
            password: hashed,
            createdAt: new Date().toISOString()
        };
        users.push(user);
        saveUsers(users);
        submit.textContent = "Akun dibuat, mengalihkan...";
        window.location.href = "login.html?registered=1&email=" + encodeURIComponent(email);
    });
}

bindLoginPage();
bindRegisterPage();
