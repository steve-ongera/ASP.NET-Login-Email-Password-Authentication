import { useEffect, useState } from "react";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import { getProfile, logout } from "./api";

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(localStorage.getItem("accessToken")));

  // If a token is saved, load the profile on page refresh
  useEffect(() => {
    if (!localStorage.getItem("accessToken")) return;
    getProfile()
      .then(setUser)
      .catch(() => logout())
      .finally(() => setChecking(false));
  }, []);

  function handleLogout() {
    logout();
    setUser(null);
  }

  if (checking) {
    return (
      <main className="page">
        <p className="loading">
          <i className="bi bi-arrow-repeat spin"></i> Loading...
        </p>
      </main>
    );
  }

  return (
    <main className="page">
      {user ? (
        <Profile user={user} onUpdate={setUser} onLogout={handleLogout} />
      ) : (
        <Login onLogin={setUser} />
      )}
    </main>
  );
}