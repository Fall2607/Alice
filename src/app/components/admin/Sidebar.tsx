/** Path: app/components/admin/Sidebar.tsx
 * Deskripsi: Sidebar dinamis dengan desain "Sharp & Premium".
 * Perbaikan: Mengembalikan animasi dropdown dan ikon pada sub-menu item.
 * Skema Warna: Kustom Primary (#0173b6).
 */

"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import * as LucideIcons from "lucide-react";
import {
  LogOut,
  Search,
  ChevronDown,
  Loader2,
  HelpCircle,
  X,
  ArrowRight,
  CornerDownLeft,
} from "lucide-react";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getSafeImageUrl } from "@/app/utils/imageUrl";

// --- INTERFACES ---
export interface MenuItem {
  id?: string;
  href?: string;
  icon: string;
  label: string;
  subItems?: MenuItem[];
}

interface LoggedInUser {
  name: string;
  role: string;
  role_id?: string;
  karyawan_id?: string;
  jenis_kelamin?: string;
  pas_foto_url?: string | null;
}

interface SidebarProps {
  isCollapsed: boolean;
  openLogoutModal: () => void;
  closeLogoutModal: () => void;
  isLogoutModalOpen: boolean;
  user: LoggedInUser | null;
}

const DynamicIcon = ({
  name,
  className,
  size = 18,
}: {
  name: string;
  className?: string;
  size?: number;
}) => {
  const IconComponent = (LucideIcons as any)[name];
  if (!IconComponent) return <HelpCircle className={className} size={size} />;
  return <IconComponent className={className} size={size} />;
};

interface SearchableMenuEntry {
  readonly label: string;
  readonly href: string;
  readonly icon: string;
  readonly group: string;
}

export default function Sidebar({
  isCollapsed,
  openLogoutModal,
  closeLogoutModal,
  isLogoutModalOpen,
  user,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [displayMenus, setDisplayMenus] = useState<MenuItem[]>([]);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const currentPath = pathname.replace(/\/$/, "") || "/admin";

  useEffect(() => {
    setMounted(true);
    if (user?.role_id) {
      const cached = localStorage.getItem(`sidebar_menu_${user.role_id}`);
      if (cached) {
        setDisplayMenus(JSON.parse(cached));
        setIsLoading(false);
      }

      const fetchMenu = async () => {
        try {
          const response = await fetch(`/api/auth/menu?roleId=${user.role_id}&karyawanId=${user.karyawan_id || ""}`);
          if (response.ok) {
            const data = await response.json();
            if (Array.isArray(data)) {
              setDisplayMenus(data);
              localStorage.setItem(
                `sidebar_menu_${user.role_id}`,
                JSON.stringify(data),
              );
            }
          }
        } catch (err) {
          console.error("Gagal sinkronisasi menu:", err);
        } finally {
          setIsLoading(false);
        }
      };
      fetchMenu();
    }
  }, [user?.role_id]);

  useEffect(() => {
    if (displayMenus.length === 0) return;

    const activeParent = displayMenus.find((item) =>
      item.subItems?.some(
        (sub) => currentPath === sub.href?.replace(/\/$/, ""),
      ),
    );

    if (activeParent) {
      setOpenMenu(activeParent.label);
    } else {
      // ⛔ kalau bukan submenu → collapse semua
      setOpenMenu(null);
    }
  }, [currentPath, displayMenus]);

  const toggleSubMenu = (label: string) => {
    setOpenMenu(openMenu === label ? null : label);
  };

  // Flatten seluruh menu & submenu (sesuai izin RBAC user) untuk Global Search
  const searchableMenus = useMemo<SearchableMenuEntry[]>(() => {
    const entries: SearchableMenuEntry[] = [];
    for (const item of displayMenus) {
      if (item.subItems && item.subItems.length > 0) {
        for (const sub of item.subItems) {
          if (sub.href) {
            entries.push({
              label: sub.label,
              href: sub.href,
              icon: sub.icon || item.icon,
              group: item.label,
            });
          }
        }
      } else if (item.href) {
        entries.push({
          label: item.label,
          href: item.href,
          icon: item.icon,
          group: "Menu Utama",
        });
      }
    }
    if (!entries.some((e) => e.href.replace(/\/$/, "") === "/admin/profile")) {
      entries.push({
        label: "Profil Saya",
        href: "/admin/profile",
        icon: "User",
        group: "Akun",
      });
    }
    return entries;
  }, [displayMenus]);

  const searchResults = useMemo<SearchableMenuEntry[]>(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return searchableMenus;
    return searchableMenus.filter(
      (entry) =>
        entry.label.toLowerCase().includes(query) ||
        entry.group.toLowerCase().includes(query) ||
        entry.href.toLowerCase().includes(query)
    );
  }, [searchableMenus, searchTerm]);

  useEffect(() => {
    setActiveIndex(0);
  }, [searchTerm, isSearchOpen]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 20);
      } else if (e.key === "Escape" && isSearchOpen) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [isSearchOpen]);

  const handleOpenSearch = () => {
    setIsSearchOpen(true);
    setTimeout(() => searchInputRef.current?.focus(), 20);
  };

  const handleSelectMenu = (entry: SearchableMenuEntry) => {
    setIsSearchOpen(false);
    setSearchTerm("");
    router.push(entry.href);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (searchResults.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = searchResults[activeIndex] || searchResults[0];
      if (target) handleSelectMenu(target);
    }
  };

  const defaultImg =
    user?.jenis_kelamin === "Perempuan"
      ? "/img/potrait/woman.jpg"
      : "/img/potrait/man.jpg";
  const profileImg = getSafeImageUrl(user?.pas_foto_url, defaultImg);
  const isProfileActive = currentPath === "/admin/profile";

  if (!mounted)
    return (
      <aside
        className={`h-screen bg-white border-r border-slate-100 hidden md:block ${isCollapsed ? "w-20" : "w-64"} shrink-0`}
      />
    );

  return (
    <>
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 flex h-screen flex-col overflow-hidden bg-white transition-all duration-300 border-r border-slate-100 shrink-0 ${isCollapsed ? "-translate-x-full md:translate-x-0 md:w-20" : "translate-x-0 w-[260px] md:w-64"
          }`}
      >
        {/* Brand Section */}
        <div className="p-6 border-b border-slate-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-[#0173b6] rounded-md flex items-center justify-center shrink-0 shadow-lg shadow-blue-100 text-white font-black text-xl italic">
              A
            </div>
            {!isCollapsed && (
              <div className="overflow-hidden animate-in fade-in slide-in-from-left-2">
                <h2 className="text-sm font-black text-slate-800 tracking-tighter leading-none">
                  Alice
                </h2>
                <p className="text-[8px] font-bold text-slate-400 tracking-widest mt-1">
                  HRIS Ecosystem
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Profile Button */}
        <div className={`p-4 ${isCollapsed ? "flex justify-center" : ""}`}>
          <Link
            href="/admin/profile"
            className={`flex items-center gap-3 p-2.5 rounded-md transition-all border group ${isProfileActive
                ? "bg-[#0173b6] border-[#0173b6] shadow-md shadow-blue-100"
                : "hover:bg-slate-50 border-transparent"
              } ${isCollapsed ? "w-10 h-10 justify-center p-0" : "w-full"}`}
          >
            <div className="relative shrink-0">
              <img
                src={profileImg}
                alt="Profile"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = defaultImg;
                }}
                className={`h-8 w-8 rounded-md object-cover border-2 transition-all ${isProfileActive ? "border-white/20" : "border-white shadow-sm"
                  }`}
              />
              <div
                className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-emerald-400 border-2 border-white rounded-full`}
              ></div>
            </div>
            {!isCollapsed && (
              <div className="overflow-hidden flex-1 text-left">
                <p
                  className={`text-[11px] font-black truncate leading-none mb-1 ${isProfileActive ? "text-white" : "text-slate-800"
                    }`}
                >
                  {user?.name || "Administrator"}
                </p>
                <p
                  className={`text-[8px] font-bold truncate ${isProfileActive ? "text-blue-100" : "text-slate-400"
                    }`}
                >
                  {user?.role || "System User"}
                </p>
              </div>
            )}
          </Link>
        </div>

        {/* Global Search Trigger */}
        <div className={`px-4 mb-4 ${isCollapsed ? "flex justify-center" : ""}`}>
          <button
            type="button"
            onClick={handleOpenSearch}
            title="Cari menu cepat (Ctrl+K)"
            className={`flex items-center rounded-md border border-slate-100 bg-slate-50 hover:bg-white hover:border-[#0173b6]/40 text-slate-400 transition-all cursor-pointer ${
              isCollapsed
                ? "w-10 h-10 justify-center p-0"
                : "w-full justify-between py-2 px-3"
            }`}
          >
            <span className="flex items-center gap-2 text-[11px] font-bold">
              <Search size={14} className="text-slate-400 shrink-0" />
              {!isCollapsed && <span>Cari menu...</span>}
            </span>
            {!isCollapsed && (
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[9px] font-mono font-bold text-slate-400">
                Ctrl K
              </kbd>
            )}
          </button>
        </div>

        {/* Navigasi Dinamis */}
        <nav className="flex-1 overflow-y-auto px-3 space-y-1 custom-sidebar-scroll">
          {isLoading && displayMenus.length === 0 ? (
            <div className="py-10 flex flex-col items-center justify-center">
              <Loader2 className="animate-spin text-slate-200" size={24} />
            </div>
          ) : (
            displayMenus.map((item) => {
              const hasSub = !!(item.subItems && item.subItems.length > 0);
              const isActive = hasSub
                ? item.subItems?.some(
                  (sub) => currentPath === sub.href?.replace(/\/$/, ""),
                )
                : currentPath === item.href?.replace(/\/$/, "");
              const isOpen = openMenu === item.label;

              if (hasSub) {
                return (
                  <div key={item.label} className="mb-1">
                    <button
                      onClick={() => toggleSubMenu(item.label)}
                      className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 transition-all group ${isActive
                          ? "bg-blue-50/50 text-[#0173b6]"
                          : "text-slate-500 hover:bg-slate-50"
                        } ${isCollapsed ? "justify-center" : ""}`}
                    >
                      <div className="flex items-center">
                        <DynamicIcon
                          name={item.icon}
                          className={
                            isActive
                              ? "text-[#0173b6]"
                              : "text-slate-400 group-hover:text-[#0173b6]"
                          }
                        />
                        {!isCollapsed && (
                          <span className="ml-3 text-[11px] font-black ">
                            {item.label}
                          </span>
                        )}
                      </div>
                      {!isCollapsed && (
                        <ChevronDown
                          size={12}
                          className={`transition-transform duration-300 opacity-30 ${isOpen ? "rotate-180" : ""}`}
                        />
                      )}
                    </button>

                    {/* DROP DOWN DENGAN ANIMASI */}
                    {!isCollapsed && (
                      <div
                        className={`grid transition-all duration-300 ease-in-out ${isOpen ? "grid-rows-[1fr] opacity-100 mt-1" : "grid-rows-[0fr] opacity-0"}`}
                      >
                        <div className="overflow-hidden">
                          <div className="ml-4 border-l border-slate-100 pl-2 space-y-0.5">
                            {item.subItems?.map((sub) => {
                              const isSubActive =
                                currentPath === sub.href?.replace(/\/$/, "");
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href || "#"}
                                  className={`flex items-center rounded-md px-3 py-2 text-[11px] font-bold transition-all gap-2.5 ${isSubActive
                                      ? "bg-[#0173b6] text-white shadow-sm"
                                      : "text-slate-500 hover:text-[#0173b6] hover:bg-slate-50"
                                    }`}
                                >
                                  {/* ICON SUB ITEM DIKEMBALIKAN */}
                                  <DynamicIcon
                                    name={sub.icon}
                                    size={14}
                                    className={
                                      isSubActive
                                        ? "text-white"
                                        : "text-slate-300"
                                    }
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.label}
                  href={item.href || "#"}
                  className={`flex items-center rounded-md px-3 py-2.5 transition-all group ${isActive
                      ? "bg-[#0173b6] text-white shadow-md shadow-blue-100"
                      : "text-slate-500 hover:bg-slate-50 hover:text-[#0173b6]"
                    } ${isCollapsed ? "justify-center" : ""}`}
                >
                  <DynamicIcon
                    name={item.icon}
                    className={
                      isActive
                        ? "text-white"
                        : "text-slate-400 group-hover:text-[#0173b6]"
                    }
                  />
                  {!isCollapsed && (
                    <span className="ml-3 text-[11px] font-black ">
                      {item.label}
                    </span>
                  )}
                </Link>
              );
            })
          )}
        </nav>

        {/* Footer Secure */}
        <div className="mt-auto p-4 space-y-3 shrink-0">
          <button
            onClick={openLogoutModal}
            className={`flex w-full items-center rounded-md px-3 py-2.5 text-red-500 font-black transition-all hover:bg-red-50 group ${isCollapsed ? "justify-center" : ""
              }`}
          >
            <LogOut
              size={18}
              className="group-hover:scale-110 transition-transform"
            />
            {!isCollapsed && (
              <span className="ml-3 text-[11px] tracking-widest">
                Logout System
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Modal Global Search Menu (Command Palette) */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] px-4 bg-slate-900/45 backdrop-blur-xs"
          onClick={() => setIsSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100">
              <Search size={18} className="text-[#0173b6] shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Ketik nama menu yang ingin dibuka..."
                className="flex-1 bg-transparent text-sm font-semibold text-slate-800 placeholder:text-slate-400 outline-none"
                autoFocus
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="px-2 py-1 rounded-md border border-slate-200 bg-slate-50 text-[10px] font-mono font-bold text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-0.5">
              {searchResults.length > 0 ? (
                searchResults.map((entry, idx) => {
                  const isHighlighted = idx === activeIndex;
                  const isCurrent = currentPath === entry.href.replace(/\/$/, "");
                  return (
                    <button
                      key={`${entry.group}-${entry.href}-${entry.label}`}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectMenu(entry)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                        isHighlighted
                          ? "bg-[#0173b6] text-white"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isHighlighted
                              ? "bg-white/20 text-white"
                              : "bg-blue-50 text-[#0173b6]"
                          }`}
                        >
                          <DynamicIcon name={entry.icon} size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">
                            {entry.label}
                          </p>
                          <p
                            className={`text-[10px] font-medium truncate ${
                              isHighlighted ? "text-sky-100" : "text-slate-400"
                            }`}
                          >
                            {entry.group}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isCurrent && (
                          <span
                            className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                              isHighlighted
                                ? "bg-white/20 text-white"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            Aktif
                          </span>
                        )}
                        {isHighlighted ? (
                          <CornerDownLeft size={14} className="text-white/90" />
                        ) : (
                          <ArrowRight size={14} className="text-slate-300" />
                        )}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="py-10 text-center space-y-1">
                  <p className="text-xs font-bold text-slate-600">
                    Menu tidak ditemukan
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Tidak ada menu yang cocok dengan &ldquo;{searchTerm}&rdquo;.
                  </p>
                </div>
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-[10px] font-medium text-slate-500">
              <span>
                <strong className="font-mono">↑ ↓</strong> navigasi &bull;{" "}
                <strong className="font-mono">Enter</strong> buka halaman
              </span>
              <span className="font-mono tabular-nums">
                {searchResults.length} menu
              </span>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .custom-sidebar-scroll::-webkit-scrollbar {
          width: 0px;
        }
        .custom-sidebar-scroll {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
      `}</style>
    </>
  );
}
