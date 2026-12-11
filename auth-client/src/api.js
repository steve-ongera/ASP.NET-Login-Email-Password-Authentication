const API_URL = "http://localhost:5000/api";

async function request(path, options = {}) {
  const token = localStorage.getItem("accessToken");

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  // Register returns 200 with an empty body, so read text first
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) throw data || { title: `Request failed (${res.status})` };
  return data;
}

// Turns ASP.NET error responses into one readable message
export function errorMessage(err) {
  if (err?.errors) return Object.values(err.errors).flat().join(" ");
  if (err?.status === 401 || err?.title === "Unauthorized") return "Invalid email or password.";
  return err?.detail || err?.title || "Something went wrong.";
}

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

export function getMe() {
  return request("/me");
}

export function logout() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
}