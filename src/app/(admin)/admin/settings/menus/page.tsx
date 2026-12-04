"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  AlertTriangle,
  Edit3,
  FolderOpen,
  Layers,
  ListTree,
  Loader2,
  PlusCircle,
  Save,
  Search,
  Settings2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import * as LucideIcons from "lucide-react";
import SearchableSelect from "@/app/components/admin/SearchableSelect";
import { showErrorToast, showSuccessToast } from "@/app/components/admin/Alert";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

interface MenuRecord {
  readonly id: string;
  readonly parent_id: string | null;
  readonly nama_menu: string;
  readonly path: string;
  readonly icon: string;
  readonly urutan: number;
  readonly is_active: boolean;
  readonly parent_name?: string | null;
}

type FormOption = { value: string | number; label: string };

const ICON_SUGGESTIONS: FormOption[] = [
  { value: "LayoutDashboard", label: "LayoutDashboard" },
  { value: "Users", label: "Users" },
  { value: "User", label: "User" },
  { value: "CalendarCheck", label: "CalendarCheck" },
  { value: "CalendarClock", label: "CalendarClock" },
  { value: "Clock", label: "Clock" },
  { value: "Timer", label: "Timer" },
  { value: "CheckSquare", label: "CheckSquare" },
  { value: "FileText", label: "FileText" },
  { value: "ShieldCheck", label: "ShieldCheck" },
  { value: "Settings", label: "Settings" },
  { value: "Briefcase", label: "Briefcase" },
  { value: "Building2", label: "Building2" },
  { value: "ClipboardList", label: "ClipboardList" },
  { value: "Circle", label: "Circle" },
];

function DynamicIcon({ name }: { readonly name: string }) {
  const iconMap = LucideIcons as unknown as Record<
    string,
    React.ComponentType<{ size?: number; className?: string }>
  >;
  const IconComp = iconMap[name] || LucideIcons.Circle;
  return <IconComp size={16} />;
}

export default function MenuManagementPage() {
  const containerRef = useRef<HTMLDivElement>(null);

  const [menus, setMenus] = useState<readonly MenuRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<FormOption>({
    value: "all",
    label: "Semua Tipe Menu",
  });
  const [parentFilter, setParentFilter] = useState<FormOption>({
    value: "all",
    label: "Semua Induk",
  });

  const [selectedMenu, setSelectedMenu] = useState<MenuRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    nama_menu: "",
    path: "",
    icon: "Circle",
    parent_id: "",
    urutan: 1,
  });

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

  const clearMenuSessionCache = () => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("alice_auth_menus");
      sessionStorage.removeItem("alice_auth_role");
    }
  };

  const fetchMenus = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${baseUrl}/menus`, { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal mengambil daftar menu.");
      const data: MenuRecord[] = await res.json();
      setMenus(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      showErrorToast("Gagal memuat daftar menu navigasi.");
    } finally {
      setIsLoading(false);
    }
  }, [baseUrl]);

  useEffect(() => {
    fetchMenus();
  }, [fetchMenus]);

  // GSAP entrance animations scoped to containerRef
  useGSAP(
    () => {
      gsap.fromTo(
        ".gsap-menu-header",
        { opacity: 0, y: -10 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", clearProps: "all" }
      );
      gsap.fromTo(
        ".gsap-menu-kpi",
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.32, stagger: 0.06, ease: "power2.out", clearProps: "all" }
      );
    },
    { scope: containerRef, dependencies: [] }
  );

  useGSAP(
    () => {
      if (isLoading || menus.length === 0) return;
      gsap.fromTo(
        ".gsap-menu-row",
        { opacity: 0, x: -6 },
        { opacity: 1, x: 0, duration: 0.2, stagger: 0.012, ease: "power2.out", clearProps: "all" }
      );
    },
    { scope: containerRef, dependencies: [isLoading, menus.length] }
  );

  const parentMenus = useMemo(
    () => menus.filter((m) => !m.parent_id),
    [menus]
  );

  const stats = useMemo(() => {
    const total = menus.length;
    const parentCount = menus.filter((m) => !m.parent_id).length;
    const childCount = menus.filter((m) => Boolean(m.parent_id)).length;
    const activeCount = menus.filter((m) => m.is_active).length;
    return { total, parentCount, childCount, activeCount };
  }, [menus]);

  const parentFilterOptions = useMemo<FormOption[]>(
    () => [
      { value: "all", label: "Semua Induk" },
      { value: "root", label: "Hanya Menu Induk" },
      ...parentMenus.map((p) => ({ value: p.id, label: p.nama_menu })),
    ],
    [parentMenus]
  );

  const typeFilterOptions: FormOption[] = [
    { value: "all", label: "Semua Tipe Menu" },
    { value: "parent", label: "Menu Induk / Kategori" },
    { value: "child", label: "Submenu / Halaman" },
  ];

  const parentSelectOptions = useMemo<FormOption[]>(
    () => [
      { value: "", label: "Tidak Ada (Menu Utama / Induk)" },
      ...parentMenus
        .filter((p) => !selectedMenu || p.id !== selectedMenu.id)
        .map((p) => ({ value: p.id, label: p.nama_menu })),
    ],
    [parentMenus, selectedMenu]
  );

  const orderedAndFilteredMenus = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const matches = (m: MenuRecord) => {
      if (typeFilter.value === "parent" && m.parent_id) return false;
      if (typeFilter.value === "child" && !m.parent_id) return false;
      if (parentFilter.value === "root" && m.parent_id) return false;
      if (
        parentFilter.value !== "all" &&
        parentFilter.value !== "root" &&
        m.parent_id !== parentFilter.value &&
        m.id !== parentFilter.value
      ) {
        return false;
      }
      if (q) {
        const hay = `${m.nama_menu} ${m.path} ${m.parent_name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    };

    // Urutkan Induk diikuti oleh Submenu di bawahnya agar struktur navigasi mudah dibaca
    const childrenMap = new Map<string, MenuRecord[]>();
    for (const m of menus) {
      if (m.parent_id) {
        const list = childrenMap.get(m.parent_id) || [];
        list.push(m);
        childrenMap.set(m.parent_id, list);
      }
    }

    const ordered: MenuRecord[] = [];
    for (const m of menus) {
      if (!m.parent_id) {
        ordered.push(m);
        const subs = childrenMap.get(m.id) || [];
        ordered.push(...subs);
      }
    }
    // Tambahkan item orphan jika ada
    const seen = new Set(ordered.map((o) => o.id));
    for (const m of menus) {
      if (!seen.has(m.id)) ordered.push(m);
    }

    return ordered.filter(matches);
  }, [menus, searchTerm, typeFilter, parentFilter]);

  const handleOpenAdd = () => {
    setSelectedMenu(null);
    setFormData({
      nama_menu: "",
      path: "",
      icon: "Circle",
      parent_id: "",
      urutan: menus.length + 1,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (menu: MenuRecord) => {
    setSelectedMenu(menu);
    setFormData({
      nama_menu: menu.nama_menu,
      path: menu.path,
      icon: menu.icon || "Circle",
      parent_id: menu.parent_id || "",
      urutan: menu.urutan ?? 0,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const method = selectedMenu ? "PATCH" : "POST";
    const url = selectedMenu
      ? `${baseUrl}/menus/${selectedMenu.id}`
      : `${baseUrl}/menus`;

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Gagal menyimpan data menu.");
      }

      clearMenuSessionCache();
      showSuccessToast(
        selectedMenu
          ? `Menu "${formData.nama_menu}" berhasil diperbarui.`
          : `Menu "${formData.nama_menu}" berhasil ditambahkan. Atur izinnya di Hak Akses.`
      );
      setIsModalOpen(false);
      await fetchMenus();
    } catch (err) {
      showErrorToast(err instanceof Error ? err.message : "Gagal menyimpan menu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedMenu) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`${baseUrl}/menus/${selectedMenu.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Gagal menghapus menu.");
      }
      clearMenuSessionCache();
      showSuccessToast(`Menu "${selectedMenu.nama_menu}" berhasil dihapus.`);
      setIsDeleteModalOpen(false);
      await fetchMenus();
    } catch (err) {
      showErrorToast(err instanceof Error ? err.message : "Gagal menghapus menu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div ref={containerRef} className="p-6 sm:p-8 font-sans min-h-screen bg-slate-50/50 space-y-6">
      {/* LAYER 1: Header Halaman */}
      <div className="gsap-menu-header flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1 text-[#0173b6] font-bold uppercase tracking-wider text-xs">
            <Settings2 size={15} />
            <span>Setting Auth &amp; Struktur Navigasi</span>
          </div>
          <h1 className="text-3xl font-bold text-[#05445e] tracking-tight">
            Konfigurasi Menu Sistem
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1 max-w-2xl">
            Kelola hierarki menu, path rute aplikasi, ikon sidebar, dan urutan tampil navigasi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
          <Link
            href="/admin/role/permissions"
            className="btn min-h-[44px] btn-outline border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-xs px-4 gap-2 active:scale-[0.98] transition-all"
          >
            <ShieldCheck size={16} className="text-[#0173b6]" />
            <span>Atur Hak Akses</span>
          </Link>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="btn min-h-[44px] bg-[#0173b6] hover:bg-[#05445e] text-white border-0 rounded-xl font-bold text-xs px-5 gap-2 shadow-xs active:scale-[0.98] transition-all"
          >
            <PlusCircle size={16} />
            <span>Tambah Menu Baru</span>
          </button>
        </div>
      </div>

      {/* LAYER 2: KPI / Summary Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="gsap-menu-kpi bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total Menu
            </p>
            <p className="text-2xl font-black text-slate-800 font-mono tabular-nums mt-0.5">
              {stats.total}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0173b6] flex items-center justify-center">
            <ListTree size={20} />
          </div>
        </div>

        <div className="gsap-menu-kpi bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Menu Induk
            </p>
            <p className="text-2xl font-black text-[#05445e] font-mono tabular-nums mt-0.5">
              {stats.parentCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0173b6] flex items-center justify-center">
            <FolderOpen size={20} />
          </div>
        </div>

        <div className="gsap-menu-kpi bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Submenu / Halaman
            </p>
            <p className="text-2xl font-black text-slate-800 font-mono tabular-nums mt-0.5">
              {stats.childCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Layers size={20} />
          </div>
        </div>

        <div className="gsap-menu-kpi bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Status Aktif
            </p>
            <p className="text-2xl font-black text-emerald-700 font-mono tabular-nums mt-0.5">
              {stats.activeCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShieldCheck size={20} />
          </div>
        </div>
      </div>

      {/* LAYER 3: Filter & Pencarian */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
        <div className="relative lg:col-span-2">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Cari nama menu atau path rute (/admin/...)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#0173b6] outline-none"
          />
        </div>

        <SearchableSelect
          options={typeFilterOptions}
          value={typeFilter}
          onChange={(opt) => opt && setTypeFilter(opt)}
          placeholder="Tipe Menu..."
          isClearable={false}
        />

        <SearchableSelect
          options={parentFilterOptions}
          value={parentFilter}
          onChange={(opt) => opt && setParentFilter(opt)}
          placeholder="Filter Induk..."
          isClearable={false}
        />
      </div>

      {/* LAYER 4: Baris Judul Tabel */}
      <div className="flex items-center justify-between px-1">
        <h2 className="text-lg font-bold text-[#05445e]">
          Daftar Struktur Menu
        </h2>
        <span className="font-mono tabular-nums text-xs font-bold text-slate-500">
          Menampilkan {orderedAndFilteredMenus.length} dari {menus.length} menu
        </span>
      </div>

      {/* LAYER 5: Tabel Data Eksekutif */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#05445e] text-white text-xs font-semibold uppercase tracking-wider">
                <th className="px-6 py-4 w-20 text-center">Urutan</th>
                <th className="px-6 py-4">Nama Menu &amp; Ikon</th>
                <th className="px-6 py-4">Path Rute</th>
                <th className="px-6 py-4">Induk / Kategori</th>
                <th className="px-6 py-4 text-center">Status</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    <Loader2 size={22} className="animate-spin mx-auto text-[#0173b6] mb-2" />
                    Memuat struktur navigasi...
                  </td>
                </tr>
              ) : orderedAndFilteredMenus.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 font-semibold">
                    Tidak ada menu yang sesuai filter.
                  </td>
                </tr>
              ) : (
                orderedAndFilteredMenus.map((menu) => {
                  const isParent = !menu.parent_id;
                  return (
                    <tr
                      key={menu.id}
                      className={`gsap-menu-row transition-colors ${
                        isParent
                          ? "bg-slate-50/90 hover:bg-slate-100/80"
                          : "bg-white hover:bg-sky-50/40"
                      }`}
                    >
                      <td className="px-6 py-4 text-center">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 text-slate-700 font-mono tabular-nums font-bold">
                          {menu.urutan}
                        </span>
                      </td>

                      <td className={`px-6 py-4 ${!isParent ? "pl-10" : ""}`}>
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${
                              isParent
                                ? "bg-sky-50 text-[#0173b6] border-sky-200"
                                : "bg-slate-50 text-slate-600 border-slate-200"
                            }`}
                          >
                            <DynamicIcon name={menu.icon} />
                          </div>
                          <div>
                            <p
                              className={`text-sm ${
                                isParent
                                  ? "font-black text-slate-900"
                                  : "font-bold text-slate-800"
                              }`}
                            >
                              {menu.nama_menu}
                            </p>
                            <p className="text-[10px] font-mono text-slate-400">
                              Icon: {menu.icon || "Circle"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="font-mono text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200/80">
                          {menu.path}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        {isParent ? (
                          <span className="badge badge-sm bg-sky-100 text-[#0173b6] border-sky-200 font-bold text-[10px] uppercase">
                            Menu Induk
                          </span>
                        ) : (
                          <span className="badge badge-sm bg-slate-100 text-slate-700 border-slate-200 font-semibold text-[11px]">
                            {menu.parent_name || "Submenu"}
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-center">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            menu.is_active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {menu.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(menu)}
                            title="Edit Menu"
                            className="btn btn-sm btn-ghost text-[#0173b6] hover:bg-sky-50 rounded-xl min-h-[36px] px-2.5 active:scale-95"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMenu(menu);
                              setIsDeleteModalOpen(true);
                            }}
                            title="Hapus Menu"
                            className="btn btn-sm btn-ghost text-rose-600 hover:bg-rose-50 rounded-xl min-h-[36px] px-2.5 active:scale-95"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TAMBAH / EDIT MENU */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-50 text-[#0173b6]">
                  <Settings2 size={18} />
                </div>
                <h2 className="text-base font-black text-slate-900 uppercase tracking-tight">
                  {selectedMenu ? "Perbarui Data Menu" : "Tambah Menu Baru"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-200/70 rounded-xl text-slate-400 hover:text-slate-700 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <fieldset className="fieldset">
                <legend className="fieldset-legend text-xs font-bold text-slate-700">
                  Nama Menu <span className="text-rose-500">*</span>
                </legend>
                <input
                  type="text"
                  required
                  value={formData.nama_menu}
                  onChange={(e) =>
                    setFormData({ ...formData, nama_menu: e.target.value })
                  }
                  placeholder="Contoh: Persetujuan & Rekap Lembur"
                  className="w-full px-4 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:bg-white focus:border-[#0173b6] outline-none"
                />
              </fieldset>

              <fieldset className="fieldset">
                <legend className="fieldset-legend text-xs font-bold text-slate-700">
                  Path Rute Aplikasi <span className="text-rose-500">*</span>
                </legend>
                <input
                  type="text"
                  required
                  value={formData.path}
                  onChange={(e) => setFormData({ ...formData, path: e.target.value })}
                  placeholder="Contoh: /admin/kehadiran/lembur (atau # untuk menu induk)"
                  className="w-full px-4 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-800 focus:bg-white focus:border-[#0173b6] outline-none"
                />
              </fieldset>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Ikon Lucide
                  </label>
                  <SearchableSelect
                    options={ICON_SUGGESTIONS}
                    value={
                      ICON_SUGGESTIONS.find((i) => i.value === formData.icon) || {
                        value: formData.icon,
                        label: formData.icon,
                      }
                    }
                    onChange={(opt) =>
                      opt && setFormData({ ...formData, icon: String(opt.value) })
                    }
                    placeholder="Pilih ikon..."
                    isClearable={false}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Urutan Tampil
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formData.urutan}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        urutan: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="w-full px-4 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl font-mono tabular-nums font-bold text-slate-800 focus:bg-white focus:border-[#0173b6] outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Menu Induk (Parent)
                </label>
                <SearchableSelect
                  options={parentSelectOptions}
                  value={
                    parentSelectOptions.find((p) => p.value === formData.parent_id) ||
                    parentSelectOptions[0]
                  }
                  onChange={(opt) =>
                    setFormData({
                      ...formData,
                      parent_id: opt ? String(opt.value) : "",
                    })
                  }
                  placeholder="Pilih menu induk..."
                  isClearable={false}
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsModalOpen(false)}
                  className="btn min-h-[42px] btn-ghost text-slate-600 rounded-xl font-bold text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn min-h-[42px] bg-[#0173b6] hover:bg-[#05445e] text-white border-0 rounded-xl font-bold text-xs px-5 gap-2 active:scale-[0.98]"
                >
                  {isSubmitting ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Save size={15} />
                  )}
                  <span>Simpan Konfigurasi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS */}
      {isDeleteModalOpen && selectedMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden p-6 space-y-5 text-center">
            <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto border border-rose-200">
              <AlertTriangle size={28} />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-slate-900">Hapus Menu Navigasi?</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Menu <strong className="text-slate-800">{selectedMenu.nama_menu}</strong> (
                <span className="font-mono">{selectedMenu.path}</span>) akan dihapus dari daftar navigasi dan hak akses.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsDeleteModalOpen(false)}
                className="btn flex-1 min-h-[42px] btn-outline border-slate-200 text-slate-600 rounded-xl font-bold text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleDelete}
                className="btn flex-1 min-h-[42px] bg-rose-600 hover:bg-rose-700 text-white border-0 rounded-xl font-bold text-xs"
              >
                {isSubmitting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
