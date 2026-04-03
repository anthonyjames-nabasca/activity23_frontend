import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/api";

const initialForm = {
  site: "",
  account_username: "",
  account_password: "",
};

export default function Accounts() {
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const fileInputRef = useRef(null);

  const [user] = useState(JSON.parse(localStorage.getItem("user") || "null"));
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [accountImage, setAccountImage] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchAccounts = async () => {
    try {
      setError("");
      const res = await api.get("/api/account");
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setItems([]);
      setError(err.response?.data?.message || "Failed to fetch account items.");

      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      }
    }
  };

  useEffect(() => {
    fetchAccounts();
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

  const resetForm = () => {
    setForm(initialForm);
    setAccountImage(null);
    setEditingId(null);
    setShowPassword(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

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

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleEdit = (item) => {
    setMessage("");
    setError("");
    setEditingId(item.account_id);

    setForm({
      site: item.site || "",
      account_username: item.account_username || "",
      account_password: item.account_password || "",
    });

    setAccountImage(null);
    setShowPassword(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    const ok = window.confirm("Are you sure you want to delete this account item?");
    if (!ok) return;

    setMessage("");
    setError("");

    try {
      const res = await api.delete(`/api/account/${id}`);
      setMessage(res.data.message || "Account item deleted successfully.");

      if (editingId === id) {
        resetForm();
      }

      fetchAccounts();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete account item.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      setLoading(true);

      let res;

      // CREATE or UPDATE WITH IMAGE
      if (accountImage) {
        const data = new FormData();
        data.append("site", form.site);
        data.append("account_username", form.account_username);
        data.append("account_password", form.account_password);
        data.append("account_image", accountImage);

        if (editingId) {
          data.append("_method", "PUT");
          res = await api.post(`/api/account/${editingId}`, data, {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          });
        } else {
          res = await api.post("/api/account", data, {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          });
        }
      } else {
        // CREATE or UPDATE WITHOUT IMAGE
        const payload = {
          site: form.site,
          account_username: form.account_username,
          account_password: form.account_password,
        };

        if (editingId) {
          res = await api.put(`/api/account/${editingId}`, payload);
        } else {
          res = await api.post("/api/account", payload);
        }
      }

      setMessage(
        res.data.message ||
          (editingId
            ? "Account item updated successfully."
            : "Account item created successfully.")
      );

      resetForm();
      fetchAccounts();
    } catch (err) {
      setError(err.response?.data?.message || "Request failed.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div style={{ padding: 24, fontFamily: "Arial, sans-serif" }}>
        Loading accounts...
      </div>
    );
  }

  const initial = user.fullname?.charAt(0)?.toUpperCase() || "U";

  return (
    <>
      <style>{stylesText}</style>

      <div className="accounts-page">
        <div className="accounts-layout">
          <aside className="sidebar">
            <div className="brand-row">
              <div className="brand-icon">A</div>
              <div>
                <h2 className="brand-title">Account Vault</h2>
              </div>
            </div>

            <div className="sidebar-section">
              <Link to="/profile" className="sidebar-link">
                👤 Profile
              </Link>
              <Link to="/accounts" className="sidebar-link active">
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
                <p>Save, edit, and organize your account records in one place.</p>
              </div>

              <div className="topbar-right">
                <div
                  className="avatar-chip"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  title="Open profile menu"
                >
                  {user.profile_image ? (
                    <img src={user.profile_image} alt="Avatar" />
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
                          <img src={user.profile_image} alt="Profile" />
                        ) : (
                          initial
                        )}
                      </div>

                      <h3 className="profile-menu-name">Hi, {user.fullname}!</h3>
                    </div>

                    <div className="profile-menu-actions">
                      <Link
                        to="/profile"
                        className="profile-menu-link"
                        onClick={() => setMenuOpen(false)}
                      >
                        👤 Profile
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
                <h2>Manage saved account items cleanly</h2>
                <p>
                  Add new account records, edit existing ones, upload account images,
                  and review saved details in a cleaner card-based layout.
                </p>
              </div>

              <div className="hero-badge">{items.length}</div>
            </section>

            <section className="form-card">
              <div className="section-title-row">
                <h2>{editingId ? "Edit Account Item" : "Add Account Item"}</h2>
                <p>
                  Fill in the account details below and save them securely to your
                  vault.
                </p>
              </div>

              <form className="account-form" onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Site</label>
                  <input
                    name="site"
                    className="form-input"
                    value={form.site}
                    onChange={handleChange}
                    placeholder="e.g. gmail.com"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Account Username</label>
                  <input
                    name="account_username"
                    className="form-input"
                    value={form.account_username}
                    onChange={handleChange}
                    placeholder="Enter account username"
                  />
                </div>

                <div className="form-group full">
                  <label className="form-label">Account Password</label>
                  <div className="password-field">
                    <input
                      name="account_password"
                      className="form-input"
                      type={showPassword ? "text" : "password"}
                      value={form.account_password}
                      onChange={handleChange}
                      placeholder="Enter account password"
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
                  <label className="form-label">Account Image</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="file-input"
                    onChange={(e) => setAccountImage(e.target.files[0])}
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
                  <div className="form-actions">
                    <button type="submit" className="primary-btn" disabled={loading}>
                      {loading
                        ? editingId
                          ? "Updating..."
                          : "Saving..."
                        : editingId
                        ? "Update Account"
                        : "Save Account"}
                    </button>

                    {editingId && (
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={resetForm}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </section>

            <section className="cards-grid">
              {items.length === 0 ? (
                <div className="empty-box">No account items found.</div>
              ) : (
                items.map((item) => (
                  <div key={item.account_id} className="account-card">
                    {item.account_image ? (
                      <img
                        src={item.account_image}
                        alt={item.site}
                        className="account-card-image"
                      />
                    ) : (
                      <div className="account-card-placeholder">No Image</div>
                    )}

                    <div className="account-card-body">
                      <h3>{item.site}</h3>
                      <p>
                        <strong>Username:</strong> {item.account_username}
                      </p>
                      <p>
                        <strong>Password:</strong> {item.account_password}
                      </p>
                      <p className="account-card-meta">
                        Created:{" "}
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString()
                          : "-"}
                      </p>
                    </div>

                    <div className="account-card-actions">
                      <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => handleEdit(item)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="danger-btn"
                        onClick={() => handleDelete(item.account_id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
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
.accounts-page {
  min-height: 100vh;
  background: #f6f8fc;
  font-family: Arial, Helvetica, sans-serif;
  color: #202124;
}
.accounts-layout {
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
  width: 42px;
  height: 42px;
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
  top: 56px;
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
.form-card {
  background: #ffffff;
  border-radius: 24px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.04);
  padding: 24px;
  margin-bottom: 22px;
}
.section-title-row h2 {
  margin: 0;
  font-size: 22px;
}
.section-title-row p {
  margin: 8px 0 0;
  color: #6b7280;
  font-size: 14px;
}
.account-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px 20px;
  margin-top: 22px;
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
.form-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}
.primary-btn,
.secondary-btn,
.danger-btn {
  border: none;
  border-radius: 14px;
  padding: 14px 18px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
.primary-btn {
  background: linear-gradient(135deg, #2563eb, #1d4ed8);
  color: #ffffff;
  box-shadow: 0 10px 20px rgba(37, 99, 235, 0.25);
}
.secondary-btn {
  background: #eef2ff;
  color: #1e3a8a;
}
.danger-btn {
  background: #fee2e2;
  color: #b91c1c;
}
.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}
.account-card {
  background: #fff;
  border-radius: 22px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(0,0,0,0.04);
  display: flex;
  flex-direction: column;
}
.account-card-image {
  width: 100%;
  height: 180px;
  object-fit: cover;
}
.account-card-placeholder {
  height: 180px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eef2f7;
  color: #6b7280;
  font-weight: 600;
}
.account-card-body {
  padding: 18px 18px 8px;
}
.account-card-body h3 {
  margin: 0 0 12px;
  font-size: 20px;
}
.account-card-body p {
  margin: 0 0 10px;
  color: #374151;
  font-size: 14px;
}
.account-card-meta {
  color: #6b7280 !important;
  font-size: 12px !important;
}
.account-card-actions {
  display: flex;
  gap: 10px;
  padding: 0 18px 18px;
  margin-top: auto;
}
.empty-box {
  grid-column: 1 / -1;
  background: #fff;
  border-radius: 24px;
  padding: 30px;
  text-align: center;
  color: #6b7280;
  box-shadow: 0 2px 10px rgba(0,0,0,0.04);
}
@media (max-width: 1100px) {
  .cards-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 980px) {
  .accounts-layout {
    flex-direction: column;
  }
  .sidebar {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid #e5e7eb;
  }
  .account-form,
  .cards-grid {
    grid-template-columns: 1fr;
  }
}
`;