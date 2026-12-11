export const API_BASE = "http://localhost:5000";
const API_URL = `${API_BASE}/api`;

async function request(path, options = {}) {
  const token = localStorage.getItem("accessToken");
  const isFormData = options.body instanceof FormData;

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  // Some endpoints return 200 with an empty body, so read text first
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) throw data || { status: res.status, title: `Request failed (${res.status})` };
  return data;
}

// Turns ASP.NET error responses into one readable message
export function errorMessage(err) {
  if (err?.errors) return Object.values(err.errors).flat().join(" ");
  if (err?.status === 401 || err?.title === "Unauthorized") return "Invalid email or password.";
  return err?.detail || err?.title || "Something went wrong.";
}

// Turns "/uploads/profiles/x.jpg" into a full URL
export function imageUrl(path) {
  return path ? `${API_BASE}${path}` : null;
}

// ---------- Auth ----------

export function register(email, password) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function login(email, password) {
  const data = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  localStorage.setItem("accessToken", data.accessToken);
  localStorage.setItem("refreshToken", data.refreshToken);
  return data;
}

export function logout() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
}

// ---------- Profile ----------

export function getProfile() {
  return request("/profile");
}

export function updateProfile({ email, phoneNumber }) {
  return request("/profile", {
    method: "PUT",
    body: JSON.stringify({ email, phoneNumber }),
  });
}

export function uploadPicture(file) {
  const formData = new FormData();
  formData.append("file", file); // must match the IFormFile parameter name
  return request("/profile/picture", { method: "POST", body: formData });
}

export function deletePicture() {
  return request("/profile/picture", { method: "DELETE" });
}