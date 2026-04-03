import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/api";

export default function Profile() {
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const fileInputRef = useRef(null);

  const [user, setUser] = useState(null);
  const [accountCount, setAccountCount] = useState(0);
  const [form, setForm] = useState({
    username: "",
    fullname: "",
    email: "",
    password: "",
  });
  const [profileImage, setProfileImage] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchProfile = async () => {
    try {
      const res = await api.get("/api/profile");
      const userData = res.data.user || res.data;
      const totalAccounts = res.data.account_count ?? 0;

      setUser(userData);
      setAccountCount(totalAccounts);

      localStorage.setItem("user", JSON.stringify(userData));

      setForm({
        username: userData.username || "",
        fullname: userData.fullname || "",
        email: userData.email || "",
        password: "",
      });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch profile.");

      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      }
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };

    if (menuOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    try {
      await api.post("/api/logout");
    } catch (_) {
      //
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/login");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      setLoading(true);

      const data = new FormData();
      data.append("username", form.username);
      data.append("fullname", form.fullname);
      data.append("email", form.email);

      if (form.password) {
        data.append("password", form.password);
      }

      if (profileImage) {
        data.append("profile_image", profileImage);
      }

      data.append("_method", "PUT");

      const res = await api.post("/api/profile", data, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const updatedUser = res.data.user;

      setMessage(res.data.message || "Profile updated successfully.");
      setUser(updatedUser);
      setAccountCount(res.data.account_count ?? accountCount);

      localStorage.setItem("user", JSON.stringify(updatedUser));

      setForm({
        username: updatedUser.username || "",
        fullname: updatedUser.fullname || "",
        email: updatedUser.email || "",
        password: "",
      });

      setProfileImage(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div style={{ padding: 24, fontFamily: "Arial, sans-serif" }}>
        Loading profile...
      </div>
    );
  }

  const initial = user.fullname?.charAt(0)?.toUpperCase() || "U";

  return (
    <>
      <style>{stylesText}</style>

      <div className="profile-page">
        <div className="profile-layout">
          <aside className="sidebar">
            <div className="brand-row">
              <div className="brand-icon">A</div>
              <div>
                <h2 className="brand-title">Account Vault</h2>
              </div>
            </div>

            <div className="sidebar-section">
              <Link to="/profile" className="sidebar-link active">
                👤 Profile
              </Link>
              <Link to="/accounts" className="sidebar-link">
                🗂️ Accounts
              </Link>
            </div>

            <div className="sidebar-bottom">
              <button type="button" className="sidebar-btn" onClick={handleLogout}>
                🚪 Logout
              </button>
            </div>
          </aside>

          <main className="main-content">
            <div className="topbar" ref={menuRef}>
              <div className="topbar-left">
                <h1>Welcome, {user.fullname}</h1>
                <p>Manage your profile, saved accounts, and security details.</p>
              </div>

              <div className="topbar-right">
                <div
                  className="avatar-chip"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  title="Open profile menu"
                >
                  {user.profile_image ? (
                    <img
                      src={
                        user.profile_image.startsWith("http")
                          ? user.profile_image
                          : `${import.meta.env.VITE_API_URL}${user.profile_image}`
                      }
                      alt="Avatar"
                    />
                  ) : (
                    initial
                  )}
                </div>

                {menuOpen && (
                  <div className="profile-menu">
                    <div className="profile-menu-top">
                      <p className="profile-menu-email">{user.email}</p>

                      <div className="profile-menu-avatar">
                        {user.profile_image ? (
                          <img
                            src={
                              user.profile_image.startsWith("http")
                                ? user.profile_image
                                : `${import.meta.env.VITE_API_URL}${user.profile_image}`
                            }
                            alt="Profile"
                          />
                        ) : (
                          initial
                        )}
                      </div>

                      <h3 className="profile-menu-name">Hi, {user.fullname}!</h3>
                    </div>

                    <div className="profile-menu-actions">
                      <Link
                        to="/accounts"
                        className="profile-menu-link"
                        onClick={() => setMenuOpen(false)}
                      >
                        🗂️ Accounts
                      </Link>

                      <button
                        type="button"
                        className="profile-menu-btn"
                        onClick={handleLogout}
                      >
                        🚪 Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <section className="hero-banner">
              <div className="hero-text">
                <h2>Keep your profile updated and secure</h2>
                <p>
                  This dashboard gives you a cleaner workspace for managing your
                  user profile, checking account status, and updating your
                  account information in one place.
                </p>
              </div>

              <div className="hero-badge">AM</div>
            </section>

            <section className="cards-grid">
              <div className="stat-card">
                <div className="stat-card-top blue">
                  <h3>Saved Account Items</h3>
                  <p>Monitor how many account records you currently have.</p>
                  <div className="stat-circle">{accountCount}</div>
                </div>
                <div className="stat-card-body">
                  You currently have {accountCount} saved accounts in your vault.
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-card-top green">
                  <h3>Verification Status</h3>
                  <p>Check whether your account email has already been verified.</p>
                  <div className="stat-circle">{user.is_verified ? "✓" : "!"}</div>
                </div>
                <div className="stat-card-body">
                  {user.is_verified
                    ? "Your account is verified and ready for secure access."
                    : "Your account is not verified yet."}
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-card-top orange">
                  <h3>Current Login Identity</h3>
                  <p>Your active username and registered email information.</p>
                  <div className="stat-circle">@</div>
                </div>
                <div className="stat-card-body">
                  <strong>{user.username}</strong>
                  <br />
                  {user.email}
                </div>
              </div>
            </section>

            <section className="profile-grid">
              <div className="summary-card">
                <h2>Profile Summary</h2>

                <div className="summary-avatar-wrap">
                  {user.profile_image ? (
                    <img
                      src={
                        user.profile_image.startsWith("http")
                          ? user.profile_image
                          : `${import.meta.env.VITE_API_URL}${user.profile_image}`
                      }
                      alt="Profile"
                      className="summary-avatar"
                    />
                  ) : (
                    <div className="summary-avatar summary-avatar-fallback">
                      {initial}
                    </div>
                  )}
                </div>

                <h3 className="summary-name">{user.fullname}</h3>
                <p className="summary-email">{user.email}</p>

                <div className="summary-badges">
                  <div className="summary-badge">
                    <span>Username</span>
                    <strong>{user.username}</strong>
                  </div>
                  <div className="summary-badge">
                    <span>Status</span>
                    <strong>{user.is_verified ? "Verified" : "Pending"}</strong>
                  </div>
                </div>
              </div>

              <div className="form-card">
                <div className="section-title-row">
                  <h2>Update Profile</h2>
                </div>

                <form className="profile-form" onSubmit={handleSubmit}>
                  <div className="form-group">
                    <label className="form-label">Username</label>
                    <input
                      className="form-input"
                      value={form.username}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, username: e.target.value }))
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input
                      className="form-input"
                      value={form.fullname}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, fullname: e.target.value }))
                      }
                    />
                  </div>

                  <div className="form-group full">
                    <label className="form-label">Email</label>
                    <input
                      className="form-input"
                      type="email"
                      value={form.email}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                    />
                  </div>

                  <div className="form-group full">
                    <label className="form-label">New Password (optional)</label>
                    <div className="password-field">
                      <input
                        className="form-input"
                        type={showPassword ? "text" : "password"}
                        value={form.password}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, password: e.target.value }))
                        }
                        placeholder="Enter new password"
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() => setShowPassword((prev) => !prev)}
                      >
                        {showPassword ? "🙈" : "👁️"}
                      </button>
                    </div>
                  </div>

                  <div className="form-group full">
                    <label className="form-label">Profile Picture</label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="file-input"
                      onChange={(e) => setProfileImage(e.target.files[0])}
                    />
                  </div>

                  {error && (
                    <div className="form-group full">
                      <div className="message-error">{error}</div>
                    </div>
                  )}

                  {message && (
                    <div className="form-group full">
                      <div className="message-success">{message}</div>
                    </div>
                  )}

                  <div className="form-group full">
                    <button type="submit" className="submit-btn" disabled={loading}>
                      {loading ? "Updating Profile..." : "Update Profile"}
                    </button>
                  </div>
                </form>
              </div>
            </section>
          </main>
        </div>
      </div>
    </>
  );
}

const stylesText = `
* {
  box-sizing: border-box;
}
.profile-page {
  min-height: 100vh;
  background: #f6f8fc;
  font-family: Arial, Helvetica, sans-serif;
  color: #202124;
}
.profile-layout {
  display: flex;
  min-height: 100vh;
}
.sidebar {
  width: 280px;
  background: #f8f9fa;
  border-right: 1px solid #e5e7eb;
  padding: 18px 14px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.brand-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 8px;
}
.brand-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: linear-gradient(135deg, #1a73e8, #4285f4);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 700;
  font-size: 18px;
}
.brand-title {
  font-size: 18px;
  font-weight: 700;
  margin: 0;
}
.sidebar-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.sidebar-link,
.sidebar-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 999px;
  color: #1f2937;
  text-decoration: none;
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 15px;
  text-align: left;
  width: 100%;
}
.sidebar-link.active {
  background: #d2e3fc;
  color: #174ea6;
  font-weight: 700;
}
.sidebar-link:hover,
.sidebar-btn:hover {
  background: #e8f0fe;
}
.sidebar-bottom {
  margin-top: auto;
}
.main-content {
  flex: 1;
  padding: 20px 24px 28px;
  min-width: 0;
}
.topbar {
  background: #ffffff;
  border-radius: 18px;
  padding: 16px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.04);
  margin-bottom: 20px;
  position: relative;
}
.topbar-left h1 {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
}
.topbar-left p {
  margin: 6px 0 0 0;
  color: #5f6368;
  font-size: 14px;
}
.topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
  position: relative;
}
.avatar-chip {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  overflow: hidden;
  background: #d2e3fc;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  color: #174ea6;
  font-size: 18px;
  cursor: pointer;
  border: 2px solid #ffffff;
  box-shadow: 0 2px 8px rgba(0,0,0,0.12);
}
.avatar-chip img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.profile-menu {
  position: absolute;
  top: 64px;
  right: 0;
  width: 320px;
  background: #eef2f7;
  border-radius: 28px;
  box-shadow: 0 18px 40px rgba(0,0,0,0.18);
  padding: 22px 18px 18px;
  z-index: 50;
  border: 1px solid #d9e1ea;
}
.profile-menu-top {
  text-align: center;
  margin-bottom: 18px;
}
.profile-menu-email {
  margin: 0;
  font-size: 14px;
  color: #202124;
  word-break: break-word;
}
.profile-menu-avatar {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  margin: 16px auto 12px;
  overflow: hidden;
  background: #5b2fb4;
  color: #fff;
  font-size: 42px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}
.profile-menu-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.profile-menu-name {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}
.profile-menu-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 18px;
}
.profile-menu-btn,
.profile-menu-link {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 16px;
  border-radius: 999px;
  background: #ffffff;
  color: #202124;
  text-decoration: none;
  border: 1px solid #d9dee7;
  font-weight: 600;
  cursor: pointer;
  font-size: 15px;
}
.profile-menu-btn:hover,
.profile-menu-link:hover {
  background: #f8fbff;
}
.hero-banner {
  background: #dbe8ff;
  border-radius: 28px;
  padding: 24px 28px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  margin-bottom: 22px;
}
.hero-text h2 {
  margin: 0 0 10px 0;
  font-size: 22px;
  font-weight: 700;
}
.hero-text p {
  margin: 0;
  color: #374151;
  max-width: 760px;
  line-height: 1.6;
  font-size: 14px;
}
.hero-badge {
  min-width: 82px;
  height: 82px;
  border-radius: 24px;
  background: linear-gradient(135deg, #1a73e8, #4285f4);
  color: #fff;
  font-weight: 800;
  font-size: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 26px;
}
.stat-card {
  background: #fff;
  border-radius: 24px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(0,0,0,0.04);
}
.stat-card-top {
  padding: 18px 20px 54px;
  color: #fff;
  position: relative;
  min-height: 110px;
}
.stat-card-top.blue {
  background: linear-gradient(135deg, #1a73e8, #4285f4);
}
.stat-card-top.green {
  background: linear-gradient(135deg, #1f9d44, #22c55e);
}
.stat-card-top.orange {
  background: linear-gradient(135deg, #f97316, #fb7185);
}
.stat-card-top h3 {
  margin: 0 0 6px;
  font-size: 16px;
}
.stat-card-top p {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
}
.stat-circle {
  position: absolute;
  right: 18px;
  bottom: -22px;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: #f3f4f6;
  color: #2563eb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  font-weight: 800;
  box-shadow: 0 6px 18px rgba(0,0,0,0.12);
}
.stat-card-body {
  padding: 26px 20px 20px;
  color: #374151;
  font-size: 14px;
  line-height: 1.6;
}
.profile-grid {
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 20px;
}
.summary-card {
  background: #ffffff;
  border-radius: 24px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.04);
  padding: 22px;
  text-align: center;
}
.summary-card h2 {
  margin: 0 0 20px;
  font-size: 18px;
}
.summary-avatar-wrap {
  display: flex;
  justify-content: center;
  margin-bottom: 18px;
}
.summary-avatar {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  object-fit: cover;
  border: 4px solid #eef2ff;
  box-shadow: 0 4px 12px rgba(0,0,0,0.12);
}
.summary-avatar-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1a73e8, #4285f4);
  color: #fff;
  font-size: 34px;
  font-weight: 800;
}
.summary-name {
  margin: 0;
  font-size: 18px;
}
.summary-email {
  margin: 8px 0 18px;
  color: #6b7280;
  word-break: break-word;
}
.summary-badges {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.summary-badge {
  background: #f8fafc;
  border-radius: 16px;
  padding: 12px;
}
.summary-badge span {
  display: block;
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 6px;
}
.summary-badge strong {
  font-size: 14px;
}
.form-card {
  background: #ffffff;
  border-radius: 24px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.04);
  padding: 20px;
}
.section-title-row h2 {
  margin: 0 0 14px;
  font-size: 18px;
}
.profile-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px 16px;
}
.form-group.full {
  grid-column: 1 / -1;
}
.form-label {
  display: block;
  margin-bottom: 8px;
  color: #334155;
  font-size: 14px;
  font-weight: 600;
}
.form-input,
.file-input {
  width: 100%;
  border: 1px solid #dbe3ee;
  background: #f9fbff;
  border-radius: 14px;
  padding: 14px 15px;
  font-size: 14px;
  color: #111827;
  outline: none;
}
.password-field {
  position: relative;
}
.password-toggle-btn {
  position: absolute;
  top: 50%;
  right: 12px;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 18px;
}
.message-error {
  border: 1px solid #fecaca;
  background: #fef2f2;
  color: #b91c1c;
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 14px;
}
.message-success {
  border: 1px solid #a7f3d0;
  background: #ecfdf5;
  color: #047857;
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 14px;
}
.submit-btn {
  border: none;
  border-radius: 14px;
  background: linear-gradient(135deg, #2563eb, #1d4ed8);
  color: #ffffff;
  font-weight: 700;
  font-size: 15px;
  cursor: pointer;
  box-shadow: 0 10px 20px rgba(37, 99, 235, 0.25);
  padding: 14px 18px;
}
@media (max-width: 1100px) {
  .cards-grid {
    grid-template-columns: 1fr;
  }
  .profile-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 980px) {
  .profile-layout {
    flex-direction: column;
  }
  .sidebar {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid #e5e7eb;
  }
  .profile-form {
    grid-template-columns: 1fr;
  }
}
`;