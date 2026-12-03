import { getToken, getSession, clearSession, roleLogin } from "./auth.js";

const BASE_URL = import.meta.env.VITE_SERVER_URL; // http://localhost:3000/api

// Error khusus dari API: membawa status dan daftar error per kolom
export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

// Pembungkus fetch: otomatis menyertakan token dan membaca JSON
// body boleh object biasa (dikirim sebagai JSON) atau FormData (untuk upload foto)
export async function apiFetch(path, { method = "GET", body } = {}) {
  const token = getToken();
  const isForm = body instanceof FormData;

  const headers = {};
  if (body && !isForm) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server.", 0);
  }

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    // Token kedaluwarsa atau tidak valid: hapus sesi lalu kembali ke login sesuai role
    if (response.status === 401 && token && !path.startsWith("/auth/login")) {
      const role = getSession()?.user.role;
      clearSession();
      window.location.href = roleLogin(role);
    }
    throw new ApiError(
      result.message || "Terjadi kesalahan pada server.",
      response.status,
      result.errors,
    );
  }

  return result;
}
