
import { useState } from "react";
import "./App.css";

function App() {
  const [role, setRole] = useState("borrower");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");

  const handleLogin = (e) => {
    e.preventDefault();
    setMessage("Login interface ready. Backend connection pending.");
  };

  return (
    <div className="login-container">
      <div className="left-panel">
        <div className="brand">◈ LONER</div>

        <div className="hero-content">
          <span className="tag">THE FUTURE OF LENDING</span>

          <h1>
            Smarter Lending.
            <br />
            <span>Stronger Trust.</span>
          </h1>

          <p>
            A secure financial ecosystem powered by
            artificial intelligence, blockchain and
            verified digital identities.
          </p>

          <div className="features">
            <div>✦ AI-Powered Credit Risk Assessment</div>
            <div>◈ Transparent Blockchain Records</div>
            <div>✓ Secure Digital Identity</div>
            <div>▣ Automated Smart Contracts</div>
            <div>☁ Decentralized Document Storage</div>
          </div>
        </div>

        <div className="footer-text">
          Built for a transparent financial future.
        </div>
      </div>

      <div className="right-panel">
        <div className="login-card">
          <span className="secure-label">
            🔒 SECURE ACCESS
          </span>

          <h2>Welcome back</h2>
          <p>Sign in to your LONER account.</p>

          <label>Select your role</label>

          <div className="role-selector">
            <button
              type="button"
              className={role === "borrower" ? "active" : ""}
              onClick={() => setRole("borrower")}
            >
              👤 Borrower
            </button>

            <button
              type="button"
              className={role === "lender" ? "active" : ""}
              onClick={() => setRole("lender")}
            >
              🏦 Lender
            </button>
          </div>

          <form onSubmit={handleLogin}>
            <label>Email address</label>

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label>Password</label>

            <div className="password-box">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <button type="submit" className="login-button">
              Sign in as {role === "borrower" ? "Borrower" : "Lender"} →
            </button>

            {message && <p className="message">{message}</p>}
          </form>

          <div className="security-note">
            🔐 AI • Blockchain • Digital Identity
          </div>

          <div className="demo-note">
            Hackathon prototype — use demo credentials only.
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
