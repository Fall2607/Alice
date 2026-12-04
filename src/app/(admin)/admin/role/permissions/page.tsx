"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  AlertTriangle,
  CheckCheck,
  ChevronLeft,
  FolderOpen,
  Loader2,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { showErrorToast, showSuccessToast } from "@/app/components/admin/Alert";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

interface Role {
  readonly id: string;
  readonly nama_role: string;
}

interface MenuPermission {
  readonly menu_id: string;
  readonly nama_menu: string;
  readonly path: string;
  readonly parent_id?: string | null;
  readonly icon?: string | null;
  readonly urutan?: number | null;
  readonly can_view: boolean;
  readonly can_create: boolean;
  readonly can_edit: boolean;
  readonly can_delete: boolean;
}

interface MenuGroup {
  readonly parent: MenuPermission | null;
  readonly items: readonly MenuPermission[];
}

type PermissionField = "can_view" | "can_create" | "can_edit" | "can_delete";
type AccessFilter = "all" | "allowed" | "denied";

export default function RolePermissionsPage() {
  const containerRef = useRef<HTMLDivElement>(null);

  const [roles, setRoles] = useState<readonly Role[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [permissions, setPermissions] = useState<readonly MenuPermission[]>([]);
  const [initialPermissions, setInitialPermissions] = useState<readonly MenuPermission[]>([]);

  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [isPermissionsLoading, setIsPermissionsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [accessFilter, setAccessFilter] = useState<AccessFilter>("all");

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

  const fetchRoles = useCallback(async () => {
    setIsLoadingRoles(true);
    setError(null);
    try {
      const response = await fetch(`${baseUrl}/roles`, { cache: "no-store" });
      if (!response.ok) throw new Error("Gagal memuat daftar role.");
      const data: Role[] = await response.json();
      setRoles(data);
      if (data.length > 0) {
        setSelectedRoleId((prev) => prev || data[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan koneksi.");
    } finally {
      setIsLoadingRoles(false);
    }
  }, [baseUrl]);

  const fetchPermissions = useCallback(
    async (roleId: string) => {
      setIsPermissionsLoading(true);
      setApiError(null);
      try {
        const response = await fetch(`${baseUrl}/auth/role-access/${roleId}`, {
          cache: "no-store",
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || data.message || "Gagal mengambil matriks hak akses.");
        }
        const rows: MenuPermission[] = Array.isArray(data) ? data : [];
        setPermissions(rows);
        setInitialPermissions(rows);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Gagal memuat data.";
        setApiError(msg);
        showErrorToast(msg);
        setPermissions([]);
        setInitialPermissions([]);
      } finally {
        setIsPermissionsLoading(false);
      }
    },
    [baseUrl]
  );

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  useEffect(() => {
    if (selectedRoleId) {
      fetchPermissions(selectedRoleId);
    }
  }, [selectedRoleId, fetchPermissions]);

  // Entrance GSAP animations scoped to containerRef
  useGSAP(
    () => {
      gsap.fromTo(
        ".gsap-perm-header",
        { opacity: 0, y: -10 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", clearProps: "all" }
      );
      gsap.fromTo(
        ".gsap-perm-panel",
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.08, ease: "power2.out", clearProps: "all" }
      );
    },
    { scope: containerRef, dependencies: [] }
  );

  // Subtle row entrance when switching role
  useGSAP(
    () => {
      if (isPermissionsLoading || permissions.length === 0) return;
      gsap.fromTo(
        ".gsap-perm-row",
        { opacity: 0, x: -6 },
        { opacity: 1, x: 0, duration: 0.22, stagger: 0.015, ease: "power2.out", clearProps: "all" }
      );
    },
    { scope: containerRef, dependencies: [selectedRoleId, isPermissionsLoading] }
  );

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || null,
    [roles, selectedRoleId]
  );

  const changedCount = useMemo(() => {
    const initialMap = new Map(initialPermissions.map((p) => [p.menu_id, p]));
    let diff = 0;
    for (const curr of permissions) {
      const prev = initialMap.get(curr.menu_id);
      if (!prev) continue;
      if (
        prev.can_view !== curr.can_view ||
        prev.can_create !== curr.can_create ||
        prev.can_edit !== curr.can_edit ||
        prev.can_delete !== curr.can_delete
      ) {
        diff++;
      }
    }
    return diff;
  }, [permissions, initialPermissions]);

  const stats = useMemo(() => {
    const total = permissions.length;
    const viewCount = permissions.filter((p) => p.can_view).length;
    const fullCount = permissions.filter(
      (p) => p.can_view && p.can_create && p.can_edit && p.can_delete
    ).length;
    return { total, viewCount, fullCount };
  }, [permissions]);

  const handleToggleField = (menuId: string, field: PermissionField) => {
    setPermissions((prev) =>
      prev.map((item) => {
        if (item.menu_id !== menuId) return item;
        const nextVal = !item[field];
        // Otomatis aktifkan Lihat jika Create/Edit/Delete diaktifkan
        if (field !== "can_view" && nextVal) {
          return { ...item, [field]: true, can_view: true };
        }
        return { ...item, [field]: nextVal };
      })
    );
  };

  const handleToggleRowAll = (menuId: string) => {
    setPermissions((prev) =>
      prev.map((item) => {
        if (item.menu_id !== menuId) return item;
        const isAllChecked =
          item.can_view && item.can_create && item.can_edit && item.can_delete;
        const target = !isAllChecked;
        return {
          ...item,
          can_view: target,
          can_create: target,
          can_edit: target,
          can_delete: target,
        };
      })
    );
  };

  const handleToggleGroupView = (groupMenuIds: readonly string[], enable: boolean) => {
    const idSet = new Set(groupMenuIds);
    setPermissions((prev) =>
      prev.map((item) => {
        if (!idSet.has(item.menu_id)) return item;
        return enable
          ? { ...item, can_view: true }
          : {
              ...item,
              can_view: false,
              can_create: false,
              can_edit: false,
              can_delete: false,
            };
      })
    );
  };

  const handleBulkAction = (mode: "all_view" | "all_full" | "reset_none" | "revert") => {
    if (mode === "revert") {
      setPermissions(initialPermissions);
      return;
    }
    setPermissions((prev) =>
      prev.map((item) => {
        if (mode === "all_view") {
          return { ...item, can_view: true };
        }
        if (mode === "all_full") {
          return {
            ...item,
            can_view: true,
            can_create: true,
            can_edit: true,
            can_delete: true,
          };
        }
        return {
          ...item,
          can_view: false,
          can_create: false,
          can_edit: false,
          can_delete: false,
        };
      })
    );
  };

  const groupedMenus = useMemo<readonly MenuGroup[]>(() => {
    const q = searchQuery.trim().toLowerCase();

    const matchesFilter = (item: MenuPermission) => {
      if (accessFilter === "allowed" && !item.can_view) return false;
      if (accessFilter === "denied" && item.can_view) return false;
      if (q) {
        const hay = `${item.nama_menu} ${item.path}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    };

    const parentMap = new Map<string, MenuPermission>();
    const childrenByParent = new Map<string, MenuPermission[]>();

    for (const item of permissions) {
      if (!item.parent_id) {
        parentMap.set(item.menu_id, item);
      } else {
        const list = childrenByParent.get(item.parent_id) || [];
        list.push(item);
        childrenByParent.set(item.parent_id, list);
      }
    }

    const groups: MenuGroup[] = [];
    const standaloneItems: MenuPermission[] = [];

    for (const item of permissions) {
      if (item.parent_id) continue;
      const children = childrenByParent.get(item.menu_id) || [];
      if (children.length > 0) {
        const visibleChildren = children.filter(matchesFilter);
        if (visibleChildren.length > 0 || matchesFilter(item)) {
          groups.push({
            parent: item,
            items: visibleChildren,
          });
        }
      } else if (matchesFilter(item)) {
        standaloneItems.push(item);
      }
    }

    if (standaloneItems.length > 0) {
      groups.unshift({
        parent: null,
        items: standaloneItems,
      });
    }

    return groups;
  }, [permissions, searchQuery, accessFilter]);

  const handleSave = async () => {
    if (!selectedRoleId) return;
    setIsSaving(true);
    try {
      const response = await fetch(`${baseUrl}/auth/role-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role_id: selectedRoleId,
          permissions,
        }),
      });

      const resData = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(resData.message || "Gagal menyimpan perubahan.");
      }

      setInitialPermissions(permissions);

      // Bersihkan cache menu di sessionStorage agar sidebar langsung sinkron
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("alice_auth_menus");
        sessionStorage.removeItem("alice_auth_role");
      }

      showSuccessToast(
        `Hak akses role ${selectedRole?.nama_role || ""} berhasil diperbarui!`
      );
    } catch (err) {
      showErrorToast(err instanceof Error ? err.message : "Gagal menyimpan data.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div ref={containerRef} className="p-6 sm:p-8 font-sans min-h-screen bg-slate-50/50 space-y-6">
      {/* Header */}
      <div className="gsap-perm-header flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-5 border-b border-slate-200">
        <div>
          <Link
            href="/admin/role"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0173b6] hover:underline mb-2"
          >
            <ChevronLeft size={14} />
            <span>Kembali ke Daftar Role</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#05445e] tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="text-[#0173b6]" size={26} />
            <span>Manajemen Hak Akses (RBAC)</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Atur izin akses menu dan aksi CRUD per role pengguna secara terpusat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
          {changedCount > 0 && (
            <span className="badge badge-warning font-mono tabular-nums font-bold text-xs py-3 px-3">
              {changedCount} perubahan belum disimpan
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !selectedRoleId || isPermissionsLoading}
            className="btn min-h-[44px] bg-[#0173b6] hover:bg-[#05445e] disabled:bg-slate-300 text-white border-0 rounded-xl font-bold text-xs px-6 gap-2 shadow-sm active:scale-[0.98] transition-all"
          >
            {isSaving ? (
              <Loader2 className="animate-spin" size={16} />
            ) : (
              <Save size={16} />
            )}
            <span>Simpan Perubahan</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error rounded-2xl text-xs font-bold">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Panel Kiri: Daftar Role */}
        <div className="gsap-perm-panel lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 space-y-3 lg:sticky lg:top-6">
          <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-100">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Pilih Role
            </span>
            <span className="font-mono tabular-nums text-xs font-bold text-[#0173b6]">
              {roles.length} Role
            </span>
          </div>

          {isLoadingRoles ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="animate-spin text-[#0173b6]" size={22} />
            </div>
          ) : (
            <ul className="menu p-0 gap-1.5 w-full">
              {roles.map((role) => {
                const isSelected = selectedRoleId === role.id;
                return (
                  <li key={role.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedRoleId(role.id)}
                      className={`min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all active:scale-[0.98] ${
                        isSelected
                          ? "bg-[#0173b6] text-white shadow-xs"
                          : "bg-slate-50/70 text-slate-700 hover:bg-sky-50 hover:text-[#0173b6]"
                      }`}
                    >
                      <span>{role.nama_role}</span>
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-white" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Panel Kanan: Toolbar + Matriks Hak Akses */}
        <div className="gsap-perm-panel lg:col-span-9 space-y-4">
          {/* Ringkasan & Quick Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-slate-900 uppercase tracking-tight">
                  Matriks Akses — {selectedRole?.nama_role || "..."}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  {stats.viewCount}/{stats.total} menu aktif (Lihat) • {stats.fullCount} akses penuh
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleBulkAction("all_view")}
                  disabled={isPermissionsLoading || permissions.length === 0}
                  className="btn btn-xs min-h-[36px] btn-outline border-sky-200 text-[#0173b6] hover:bg-sky-50 rounded-xl font-bold gap-1.5"
                >
                  <CheckCheck size={14} />
                  <span>Izinkan Semua Lihat</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkAction("all_full")}
                  disabled={isPermissionsLoading || permissions.length === 0}
                  className="btn btn-xs min-h-[36px] btn-outline border-emerald-200 text-emerald-700 hover:bg-emerald-50 rounded-xl font-bold gap-1.5"
                >
                  <ShieldCheck size={14} />
                  <span>Akses Penuh</span>
                </button>
                {changedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleBulkAction("revert")}
                    className="btn btn-xs min-h-[36px] btn-ghost text-slate-600 rounded-xl font-bold gap-1"
                  >
                    <RotateCcw size={13} />
                    <span>Batalkan</span>
                  </button>
                )}
              </div>
            </div>

            {/* Search & Filter */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
              <div className="relative md:col-span-7">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama menu atau path (misal: lembur, cuti, pegawai)..."
                  className="w-full pl-10 pr-4 py-2 min-h-[42px] bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#0173b6] outline-none"
                />
              </div>

              <div className="md:col-span-5 flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                <SlidersHorizontal size={14} className="text-slate-400 ml-2 shrink-0" />
                {(
                  [
                    { key: "all", label: "Semua" },
                    { key: "allowed", label: "Diizinkan" },
                    { key: "denied", label: "Nonaktif" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setAccessFilter(tab.key)}
                    className={`flex-1 min-h-[34px] rounded-lg text-xs font-bold transition-all ${
                      accessFilter === tab.key
                        ? "bg-white text-[#0173b6] shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {apiError && (
            <div className="alert alert-warning rounded-2xl text-xs font-bold">
              <AlertTriangle size={16} />
              <span>{apiError}</span>
            </div>
          )}

          {/* Tabel Matriks */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#05445e] text-white text-xs font-semibold uppercase tracking-wider">
                    <th className="px-6 py-4">Menu / Modul Sistem</th>
                    <th className="px-3 py-4 text-center">Lihat</th>
                    <th className="px-3 py-4 text-center">Buat</th>
                    <th className="px-3 py-4 text-center">Ubah</th>
                    <th className="px-3 py-4 text-center">Hapus</th>
                    <th className="px-4 py-4 text-center">Semua</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {isPermissionsLoading ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                        <Loader2 size={22} className="animate-spin mx-auto text-[#0173b6] mb-2" />
                        Memuat matriks hak akses...
                      </td>
                    </tr>
                  ) : groupedMenus.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-slate-400 font-semibold">
                        Tidak ada menu yang sesuai filter pencarian.
                      </td>
                    </tr>
                  ) : (
                    groupedMenus.map((group, gIdx) => {
                      const groupIds = [
                        ...(group.parent ? [group.parent.menu_id] : []),
                        ...group.items.map((i) => i.menu_id),
                      ];
                      const allGroupView =
                        groupIds.length > 0 &&
                        groupIds.every((id) =>
                          permissions.find((p) => p.menu_id === id)?.can_view
                        );

                      return (
                        <React.Fragment key={group.parent?.menu_id || `standalone-${gIdx}`}>
                          {/* Baris Parent Group */}
                          {group.parent && (
                            <tr className="gsap-perm-row bg-slate-100/80 hover:bg-slate-100 transition-colors">
                              <td className="px-6 py-3.5">
                                <div className="flex items-center gap-2.5">
                                  <FolderOpen size={15} className="text-[#0173b6] shrink-0" />
                                  <div>
                                    <span className="font-black text-slate-900 uppercase tracking-tight">
                                      {group.parent.nama_menu}
                                    </span>
                                    <span className="ml-2 font-mono text-[10px] text-slate-400">
                                      ({group.items.length} submenu)
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={group.parent.can_view}
                                  onChange={() =>
                                    handleToggleField(group.parent!.menu_id, "can_view")
                                  }
                                  className="checkbox checkbox-sm checkbox-primary"
                                />
                              </td>
                              <td colSpan={3} className="px-3 py-3.5 text-center text-[11px] text-slate-400 font-medium">
                                Menu Induk Navigasi
                              </td>
                              <td className="px-4 py-3.5 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleGroupView(groupIds, !allGroupView)
                                  }
                                  className="btn btn-xs min-h-[28px] btn-ghost text-[#0173b6] font-bold"
                                >
                                  {allGroupView ? "Lepas Grup" : "Centang Grup"}
                                </button>
                              </td>
                            </tr>
                          )}

                          {/* Baris Item Menu */}
                          {group.items.map((item) => {
                            const isRowAll =
                              item.can_view &&
                              item.can_create &&
                              item.can_edit &&
                              item.can_delete;

                            return (
                              <tr
                                key={item.menu_id}
                                className={`gsap-perm-row hover:bg-sky-50/40 transition-colors ${
                                  item.can_view ? "bg-white" : "bg-slate-50/40"
                                }`}
                              >
                                <td className={`px-6 py-3.5 ${group.parent ? "pl-11" : ""}`}>
                                  <p className="font-bold text-slate-800">{item.nama_menu}</p>
                                  <p className="font-mono text-[11px] text-slate-400 mt-0.5">
                                    {item.path}
                                  </p>
                                </td>
                                <td className="px-3 py-3.5 text-center">
                                  <input
                                    type="checkbox"
                                    checked={item.can_view}
                                    onChange={() => handleToggleField(item.menu_id, "can_view")}
                                    className="checkbox checkbox-sm checkbox-primary"
                                  />
                                </td>
                                <td className="px-3 py-3.5 text-center">
                                  <input
                                    type="checkbox"
                                    checked={item.can_create}
                                    onChange={() => handleToggleField(item.menu_id, "can_create")}
                                    className="checkbox checkbox-sm checkbox-success"
                                  />
                                </td>
                                <td className="px-3 py-3.5 text-center">
                                  <input
                                    type="checkbox"
                                    checked={item.can_edit}
                                    onChange={() => handleToggleField(item.menu_id, "can_edit")}
                                    className="checkbox checkbox-sm checkbox-warning"
                                  />
                                </td>
                                <td className="px-3 py-3.5 text-center">
                                  <input
                                    type="checkbox"
                                    checked={item.can_delete}
                                    onChange={() => handleToggleField(item.menu_id, "can_delete")}
                                    className="checkbox checkbox-sm checkbox-error"
                                  />
                                </td>
                                <td className="px-4 py-3.5 text-center">
                                  <input
                                    type="checkbox"
                                    checked={isRowAll}
                                    onChange={() => handleToggleRowAll(item.menu_id)}
                                    title="Aktifkan/Nonaktifkan Semua Aksi"
                                    className="checkbox checkbox-sm"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
