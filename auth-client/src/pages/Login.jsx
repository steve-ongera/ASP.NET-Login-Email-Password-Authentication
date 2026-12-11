import { useState } from "react";
import { login, register, getProfile, errorMessage } from "../api";

export default function Login({ onLogin }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      if (mode === "register") {
        await register(email, password);
        setSuccess("Account created. You can now log in.");
        setMode("login");
        setPassword("");
      } else {
        await login(email, password);
        onLogin(await getProfile());
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setMode(mode === "login" ? "register" : "login");
    setError("");
    setSuccess("");
  }

  return (
    <div className="card">
      <div className="card-icon">
        <i className={mode === "login" ? "bi bi-box-arrow-in-right" : "bi bi-person-plus"}></i>
      </div>
      <h2>{mode === "login" ? "Welcome back" : "Create account"}</h2>
      <p className="subtitle">
        {mode === "login" ? "Log in to continue" : "Sign up with your email"}
      </p>

      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <i className="bi bi-envelope input-icon"></i>
          <input
            type="email"
            placeholder="Email address"
            aria-label="Email address"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="input-group">
          <i className="bi bi-lock input-icon"></i>
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            aria-label="Password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            className="toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            <i className={showPassword ? "bi bi-eye-slash" : "bi bi-eye"}></i>
          </button>
        </div>

        {error && (
          <p className="message error">
            <i className="bi bi-exclamation-circle"></i> {error}
          </p>
        )}
        {success && (
          <p className="message success">
            <i className="bi bi-check-circle"></i> {success}
          </p>
        )}

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? (
            <>
              <i className="bi bi-hourglass-split"></i> Please wait...
            </>
          ) : mode === "login" ? (
            <>
              <i className="bi bi-box-arrow-in-right"></i> Log in
            </>
          ) : (
            <>
              <i className="bi bi-person-plus"></i> Register
            </>
          )}
        </button>
      </form>

      <p className="switch">
        {mode === "login" ? "No account?" : "Already have an account?"}{" "}
        <button type="button" className="link" onClick={switchMode}>
          {mode === "login" ? "Register" : "Log in"}
        </button>
      </p>
    </div>
  );
}