import { useState } from "react";
import { Outlet, NavLink } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import Avatar from "./Avatar";
import ProfileModal from "./ProfileModal";

const NAV_ALL = [
  { to: "/calendar", label: "Calendario", icon: "▦" },
  { to: "/persons", label: "Personas", icon: "👤" },
  { to: "/organizations", label: "Organizaciones", icon: "⬡" },
];
const NAV_ADMIN = { to: "/users", label: "Usuarios", icon: "👤" };

export default function Layout() {
  const { user, logout } = useAuth();
  const [showProfile, setShowProfile] = useState(false);

  const navItems = user?.is_admin ? [...NAV_ALL, NAV_ADMIN] : NAV_ALL;

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <aside className="w-52 shrink-0 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-4 py-4 border-b border-gray-200">
          <span className="text-base font-bold text-gray-800 tracking-tight">
            CRM
          </span>
        </div>

        <nav className="flex-1 p-2 space-y-0.5">
          {navItems.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? "bg-blue-50 text-blue-700 font-medium"
                    : "text-gray-600 hover:bg-gray-100"
                }`
              }
            >
              <span className="text-base leading-none">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 py-3 border-t border-gray-200">
          <button
            onClick={() => setShowProfile(true)}
            className="w-full flex items-center gap-2.5 rounded-lg px-1 py-1.5 hover:bg-gray-100 transition-colors text-left"
          >
            <Avatar name={user?.name} url={user?.avatar_url} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-gray-700 truncate">
                {user?.name}
              </p>
              <p className="text-xs text-gray-400 truncate">{user?.email}</p>
            </div>
          </button>
          <button
            onClick={logout}
            className="mt-1 ml-1 text-xs text-red-500 hover:text-red-700"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto flex flex-col">
        <Outlet />
      </main>

      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
    </div>
  );
}
