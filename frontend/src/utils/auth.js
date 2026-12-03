// Pengelola sesi login yang disimpan di localStorage

const TOKEN_KEY = "token";
const USER_KEY = "user";

// Role di backend -> alamat halaman di frontend
const ROLE_HOME = {
  admin: "/admin",
  doctor: "/doctor",
  patient: "/user",
};

// Role di backend -> alamat halaman login portalnya
const ROLE_LOGIN = {
  admin: "/admin/login",
  doctor: "/doctor/login",
  patient: "/login",
};

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

// Mengembalikan { token, user } atau null jika belum login / data rusak
export function getSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = JSON.parse(localStorage.getItem(USER_KEY));
    if (!token || !user || !ROLE_HOME[user.role]) return null;
    return { token, user };
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// Alamat halaman utama sesuai role
export function roleHome(role) {
  return ROLE_HOME[role] || "/login";
}

// Alamat halaman login sesuai role (portal)
export function roleLogin(role) {
  return ROLE_LOGIN[role] || "/login";
}
