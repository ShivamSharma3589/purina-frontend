import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  useFilterDispatch,
  useFilters,
  type FilterState,
} from "../../context/FilterContext";

// tab definitions for the main views in the application, used for navigation in the header
const VIEW_TABS: { to: string; label: string }[] = [
  { to: "/overview", label: "Overview" },
  { to: "/intent-overview", label: "Intent" },
  { to: "/global", label: "Markets" },
  { to: "/compare", label: "Brands" },
  { to: "/categories", label: "Categories" },
  { to: "/keywords", label: "\u2630 Signals" },
];

const PERIOD_OPTIONS: { value: FilterState["period"]; label: string }[] = [
  { value: 1, label: "1M" },
  { value: 3, label: "3M" },
  { value: 6, label: "6M" },
  { value: 12, label: "12M" },
];

// Function to generate initials from a name or email, used for user avatar display
function initialsFrom(name?: string | null, email?: string | null): string {
  const src = (name ?? email ?? "").trim();
  if (!src) return "?";
  const parts = src.split(/[\s.@]+/).filter(Boolean);
  return (
    ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() ||
    src[0].toUpperCase()
  );
}

// Header component that renders the main application header, including navigation tabs, user menu, and other UI elements
export default function Header() {
  const navigate = useNavigate();
  const { me, signOut, signOutError } = useAuth();
  const filters = useFilters();
  const dispatchFilters = useFilterDispatch();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const [customOpen, setCustomOpen] = useState(false);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const customRef = useRef<HTMLDivElement | null>(null);

  const customRange = filters.customRange;
  const isCustomActive = Boolean(customRange);
  const customLabel = customRange
    ? (() => {
        const fmt = (iso: string) =>
          new Date(iso).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "2-digit",
          });
        return `${fmt(customRange.start)} \u2013 ${fmt(customRange.end)}`;
      })()
    : null;

  useEffect(() => {
    if (!menuOpen) return;
    function onDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  useEffect(() => {
    if (!customOpen) return;
    function onDown(e: MouseEvent) {
      if (customRef.current && !customRef.current.contains(e.target as Node)) {
        setCustomOpen(false);
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [customOpen]);

  function toggleCustomPicker(e: React.MouseEvent) {
    e.stopPropagation();
    setCustomOpen((open) => {
      const next = !open;
      if (next) {
        const today = new Date();
        const prior = new Date();
        prior.setDate(today.getDate() - 90);
        setCustomTo((v) => v || today.toISOString().slice(0, 10));
        setCustomFrom((v) => v || prior.toISOString().slice(0, 10));
      }
      return next;
    });
  }

  function applyCustomDates() {
    if (!customFrom || !customTo) return;
    const from = new Date(customFrom);
    const to = new Date(customTo);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to)
      return;
    dispatchFilters({
      type: "SET_RANGE",
      range: { start: customFrom, end: customTo },
    });
    setCustomOpen(false);
  }

  function clearCustomRange() {
    dispatchFilters({ type: "SET_RANGE", range: undefined });
    setCustomOpen(false);
  }

  function selectPeriod(value: FilterState["period"]) {
    if (filters.customRange) {
      dispatchFilters({ type: "SET_RANGE", range: undefined });
    }
    if (filters.period !== value) {
      dispatchFilters({ type: "SET_PERIOD", period: value });
    }
  }

  const displayName = me?.name ?? me?.email ?? "Guest";
  const email = me?.email ?? "";
  const role = me?.role ?? "viewer";
  const canManage = role === "owner" || role === "admin";
  const isOwner = role === "owner";

  function openAdmin() {
    setMenuOpen(true);
    navigate("/admin");
  }

  function openArchitecture() {
    setMenuOpen(false);
    navigate("/architecture");
  }

  async function handleSignOut() {
    const ok = await signOut();
    if (ok) setMenuOpen(false);
  }

  return (
    <header id="main-header">
      <div className="hdr-left">
        <div className="hdr-client-logo">
          <img src="/images/nestle-logo-black-and-white.png" alt="Nestlé" />
        </div>
        <div className="hdr-divider"></div>
        <div className="hdr-title">
          <h1>Consumer Intent Modelling</h1>
          <span className="hdr-sub">Cross-platform search signal analysis</span>
        </div>
      </div>

      <div className="hdr-center">
        <div className="period-tabs" id="period-tabs">
          {PERIOD_OPTIONS.map((p) => {
            const active = !isCustomActive && filters.period === p.value;
            return (
              <button
                key={p.value}
                type="button"
                className={`period-tab${active ? " active" : ""}`}
                data-period={p.value}
                onClick={() => selectPeriod(p.value)}
              >
                {p.label}
              </button>
            );
          })}
          <div className="period-custom-wrap" ref={customRef}>
            <button
              type="button"
              className={`period-tab${isCustomActive ? " active" : ""}`}
              id="period-custom-btn"
              onClick={toggleCustomPicker}
            >
              {customLabel ?? "Custom"} &#8964;
            </button>
            <div
              className={`period-custom-dropdown${customOpen ? " open" : ""}`}
              id="period-custom-dropdown"
            >
              <div className="pcd-title">Custom date range</div>
              <div className="pcd-fields">
                <div className="pcd-field">
                  <label>From</label>
                  <input
                    type="date"
                    id="custom-date-from"
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                  />
                </div>
                <div className="pcd-field">
                  <label>To</label>
                  <input
                    type="date"
                    id="custom-date-to"
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                  />
                </div>
              </div>
              <div className="pcd-actions">
                {isCustomActive && (
                  <button
                    type="button"
                    className="pcd-clear"
                    onClick={clearCustomRange}
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  className="pcd-apply"
                  onClick={applyCustomDates}
                >
                  Apply range
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="hdr-right">
        <div className="view-toggle">
          {VIEW_TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              className={({ isActive }) =>
                `view-btn${isActive ? " active" : ""}`
              }
            >
              {t.label}
            </NavLink>
          ))}
        </div>

        <div className="user-menu-wrap" id="user-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="user-avatar-btn"
            id="user-avatar-btn"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <div className="user-avatar" id="user-avatar">
              {initialsFrom(displayName, email)}
            </div>
            <span className="user-display-name" id="user-display-name">
              {displayName}
            </span>
            <span className="user-chevron">&#8964;</span>
          </button>
          <div
            className="user-dropdown"
            id="user-dropdown"
            role="menu"
            style={{ display: menuOpen ? "block" : "none" }}
          >
            <div className="user-dropdown-info">
              <div className="ud-name" id="ud-name">
                {displayName}
              </div>
              <div className="ud-email" id="ud-email">
                {email}
              </div>
              <div className="ud-role" id="ud-role">
                {role.charAt(0).toUpperCase() + role.slice(1)}
              </div>
            </div>
            <div className="user-dropdown-divider"></div>
            {canManage && (
              <button
                type="button"
                className="user-dropdown-item"
                id="admin-btn"
                role="menuitem"
                onClick={openAdmin}
              >
                &#9881; Manage Users
              </button>
            )}
            {isOwner && (
              <button
                type="button"
                className="user-dropdown-item"
                id="arch-tab"
                role="menuitem"
                onClick={openArchitecture}
              >
                &#9781; Data Architecture
              </button>
            )}
            <div className="user-dropdown-divider"></div>
            <button
              type="button"
              className="user-dropdown-item danger"
              role="menuitem"
              onClick={handleSignOut}
            >
              &#8594; Sign out
            </button>
            {signOutError && (
              <div className="login-error" style={{ padding: "8px 12px" }}>
                {signOutError}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
