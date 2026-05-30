// src/components/Layout/Header.tsx
import React, { useState, useEffect, useRef } from "react";
import { FiBell, FiSun, FiMoon, FiMenu, FiLogOut, FiUser, FiSettings } from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";

interface HeaderProps {
  toggleSidebar: () => void;
  /** Pass isDark + toggle from parent so AttendancePage can react to theme changes */
  isDark: boolean;
  onToggleDark: () => void;
}

const Header: React.FC<HeaderProps> = ({ toggleSidebar, isDark, onToggleDark }) => {
  const { user, logout } = useAuth() as any;
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropdownOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const initials = user?.name
    ? user.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : "A";

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap');

    .hdr-root {
      position: fixed;
      top: 0; right: 0; left: 256px;
      height: 64px;
      z-index: 50;
      font-family: 'DM Sans', sans-serif;
      transition: background 0.25s, border-color 0.25s, box-shadow 0.25s;
    }
    .hdr-root.dark {
      background: rgba(6,13,26,0.85);
      border-bottom: 1px solid rgba(255,255,255,0.07);
      box-shadow: 0 1px 32px rgba(0,0,0,0.4);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
    }
    .hdr-root.light {
      background: rgba(255,255,255,0.92);
      border-bottom: 1px solid rgba(0,0,0,0.07);
      box-shadow: 0 1px 20px rgba(0,0,0,0.06);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
    }
    .hdr-inner {
      display: flex; align-items: center; justify-content: space-between;
      height: 100%; padding: 0 24px;
    }
    .hdr-icon-btn {
      width: 36px; height: 36px; border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      background: none; border: none; cursor: pointer;
      transition: background 0.15s, color 0.15s;
      position: relative;
    }
    .hdr-root.dark  .hdr-icon-btn { color: rgba(255,255,255,0.55); }
    .hdr-root.light .hdr-icon-btn { color: rgba(30,30,30,0.55); }
    .hdr-root.dark  .hdr-icon-btn:hover { background: rgba(255,255,255,0.08); color: #fff; }
    .hdr-root.light .hdr-icon-btn:hover { background: rgba(0,0,0,0.05); color: #111; }

    .hdr-notif-dot {
      position: absolute; top: 7px; right: 7px;
      width: 7px; height: 7px; border-radius: 50%;
      background: #f43f5e;
      border: 1.5px solid transparent;
    }
    .hdr-root.dark  .hdr-notif-dot { border-color: #060d1a; }
    .hdr-root.light .hdr-notif-dot { border-color: #fff; }

    /* Avatar button */
    .hdr-avatar-btn {
      display: flex; align-items: center; gap: 10px;
      padding: 4px 10px 4px 4px;
      border-radius: 12px; border: none;
      cursor: pointer; background: none;
      transition: background 0.15s;
    }
    .hdr-root.dark  .hdr-avatar-btn:hover { background: rgba(255,255,255,0.06); }
    .hdr-root.light .hdr-avatar-btn:hover { background: rgba(0,0,0,0.04); }

    .hdr-avatar {
      width: 34px; height: 34px; border-radius: 10px;
      background: linear-gradient(135deg, #3b82f6, #8b5cf6);
      display: flex; align-items: center; justify-content: center;
      color: #fff; font-weight: 800; font-size: 13px;
      flex-shrink: 0;
      box-shadow: 0 2px 10px rgba(59,130,246,0.35);
    }
    .hdr-name {
      font-size: 13px; font-weight: 700; line-height: 1.2;
    }
    .hdr-root.dark  .hdr-name { color: #fff; }
    .hdr-root.light .hdr-name { color: #111; }
    .hdr-role {
      font-size: 11px; line-height: 1;
    }
    .hdr-root.dark  .hdr-role { color: rgba(255,255,255,0.35); }
    .hdr-root.light .hdr-role { color: rgba(0,0,0,0.4); }

    /* Dropdown */
    .hdr-dropdown {
      position: absolute; top: calc(100% + 8px); right: 0;
      min-width: 200px; border-radius: 14px;
      overflow: hidden;
      animation: hdrFadeIn 0.15s ease;
      z-index: 200;
    }
    .hdr-root.dark  .hdr-dropdown {
      background: #0d1929;
      border: 1px solid rgba(255,255,255,0.1);
      box-shadow: 0 16px 48px rgba(0,0,0,0.5);
    }
    .hdr-root.light .hdr-dropdown {
      background: #fff;
      border: 1px solid rgba(0,0,0,0.08);
      box-shadow: 0 8px 32px rgba(0,0,0,0.12);
    }
    @keyframes hdrFadeIn {
      from { opacity: 0; transform: translateY(-6px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .hdr-dd-item {
      display: flex; align-items: center; gap: 10px;
      padding: 11px 16px; width: 100%;
      background: none; border: none;
      font-family: 'DM Sans', sans-serif; font-size: 13px; font-weight: 600;
      cursor: pointer; text-align: left;
      transition: background 0.12s;
    }
    .hdr-root.dark  .hdr-dd-item { color: rgba(255,255,255,0.7); }
    .hdr-root.light .hdr-dd-item { color: rgba(30,30,30,0.8); }
    .hdr-root.dark  .hdr-dd-item:hover { background: rgba(255,255,255,0.06); color: #fff; }
    .hdr-root.light .hdr-dd-item:hover { background: rgba(0,0,0,0.04); color: #111; }
    .hdr-dd-item.danger { color: #f43f5e !important; }
    .hdr-dd-item.danger:hover { background: rgba(244,63,94,0.08) !important; }
    .hdr-dd-divider {
      height: 1px; margin: 4px 0;
    }
    .hdr-root.dark  .hdr-dd-divider { background: rgba(255,255,255,0.06); }
    .hdr-root.light .hdr-dd-divider { background: rgba(0,0,0,0.06); }

    /* Notif panel */
    .hdr-notif-panel {
      position: absolute; top: calc(100% + 8px); right: 0;
      width: 300px; border-radius: 14px; overflow: hidden;
      animation: hdrFadeIn 0.15s ease; z-index: 200;
    }
    .hdr-root.dark  .hdr-notif-panel {
      background: #0d1929;
      border: 1px solid rgba(255,255,255,0.1);
      box-shadow: 0 16px 48px rgba(0,0,0,0.5);
    }
    .hdr-root.light .hdr-notif-panel {
      background: #fff;
      border: 1px solid rgba(0,0,0,0.08);
      box-shadow: 0 8px 32px rgba(0,0,0,0.12);
    }
    .hdr-notif-title {
      padding: 14px 16px 10px;
      font-size: 11px; font-weight: 700;
      letter-spacing: 0.08em; text-transform: uppercase;
    }
    .hdr-root.dark  .hdr-notif-title { color: rgba(255,255,255,0.35); }
    .hdr-root.light .hdr-notif-title { color: rgba(0,0,0,0.35); }
    .hdr-notif-item {
      padding: 11px 16px; display: flex; gap: 12px; align-items: flex-start;
      transition: background 0.12s;
    }
    .hdr-root.dark  .hdr-notif-item:hover { background: rgba(255,255,255,0.04); }
    .hdr-root.light .hdr-notif-item:hover { background: rgba(0,0,0,0.03); }
    .hdr-notif-dot2 {
      width: 8px; height: 8px; border-radius: 50%;
      margin-top: 4px; flex-shrink: 0;
    }
    .hdr-notif-msg { font-size: 13px; font-weight: 600; line-height: 1.4; }
    .hdr-root.dark  .hdr-notif-msg { color: rgba(255,255,255,0.8); }
    .hdr-root.light .hdr-notif-msg { color: rgba(30,30,30,0.85); }
    .hdr-notif-time { font-size: 11px; margin-top: 2px; }
    .hdr-root.dark  .hdr-notif-time { color: rgba(255,255,255,0.3); }
    .hdr-root.light .hdr-notif-time { color: rgba(0,0,0,0.35); }

    @media (max-width: 768px) { .hdr-root { left: 0; } }
  `;

  const notifications = [
    { id: 1, msg: "3 employees checked in late today", time: "5m ago", color: "#f59e0b" },
    { id: 2, msg: "Monthly attendance report ready", time: "1h ago", color: "#3b82f6" },
    { id: 3, msg: "Holiday schedule updated", time: "3h ago", color: "#8b5cf6" },
  ];

  return (
    <>
      <style>{css}</style>
      <header className={`hdr-root ${isDark ? "dark" : "light"}`}>
        <div className="hdr-inner">
          {/* Left: hamburger (mobile) */}
          <button
            className="hdr-icon-btn"
            onClick={toggleSidebar}
            title="Toggle sidebar"
            style={{ display: "flex" }}
          >
            <FiMenu size={18} />
          </button>

          {/* Right controls */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: "auto" }}>
            {/* Dark/light toggle */}
            <button className="hdr-icon-btn" onClick={onToggleDark} title="Toggle theme">
              {isDark ? <FiSun size={16} /> : <FiMoon size={16} />}
            </button>

            {/* Notifications */}
            <div ref={notifRef} style={{ position: "relative" }}>
              <button
                className="hdr-icon-btn"
                onClick={() => { setNotifOpen((o) => !o); setDropdownOpen(false); }}
                title="Notifications"
              >
                <FiBell size={16} />
                <span className="hdr-notif-dot" />
              </button>
              {notifOpen && (
                <div className="hdr-notif-panel">
                  <p className="hdr-notif-title">Notifications</p>
                  {notifications.map((n) => (
                    <div key={n.id} className="hdr-notif-item">
                      <div className="hdr-notif-dot2" style={{ background: n.color }} />
                      <div>
                        <p className="hdr-notif-msg">{n.msg}</p>
                        <p className="hdr-notif-time">{n.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Avatar dropdown */}
            <div ref={dropRef} style={{ position: "relative" }}>
              <button
                className="hdr-avatar-btn"
                onClick={() => { setDropdownOpen((o) => !o); setNotifOpen(false); }}
              >
                <div className="hdr-avatar">{initials}</div>
                <div style={{ textAlign: "left" }}>
                  <p className="hdr-name">{user?.name || "Admin"}</p>
                  <p className="hdr-role">Administrator</p>
                </div>
              </button>
              {dropdownOpen && (
                <div className="hdr-dropdown">
                  <button className="hdr-dd-item"><FiUser size={14} /> Profile</button>
                  <button className="hdr-dd-item"><FiSettings size={14} /> Settings</button>
                  <div className="hdr-dd-divider" />
                  <button
                    className="hdr-dd-item danger"
                    onClick={() => typeof logout === "function" && logout()}
                  >
                    <FiLogOut size={14} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
};

export default Header;