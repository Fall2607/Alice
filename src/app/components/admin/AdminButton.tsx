"use client";

import React from "react";
import { Calendar, Loader2, RotateCcw } from "lucide-react";

export const ADMIN_BUTTON_VARIANT = {
  PRIMARY: "primary",
  SUCCESS: "success",
  SECONDARY: "secondary",
  GHOST: "ghost",
  DANGER: "danger",
} as const;

export type AdminButtonVariant =
  (typeof ADMIN_BUTTON_VARIANT)[keyof typeof ADMIN_BUTTON_VARIANT];

export const ADMIN_BUTTON_SIZE = {
  SM: "sm",
  MD: "md",
  LG: "lg",
} as const;

export type AdminButtonSize =
  (typeof ADMIN_BUTTON_SIZE)[keyof typeof ADMIN_BUTTON_SIZE];

const VARIANT_CLASSES: Record<AdminButtonVariant, string> = {
  primary:
    "bg-[#0173b6] hover:bg-[#005f98] text-white border border-[#0173b6] hover:border-[#005f98] shadow-xs disabled:bg-slate-200 disabled:border-slate-200 disabled:text-slate-400",
  success:
    "bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-600 hover:border-emerald-700 shadow-xs disabled:bg-slate-200 disabled:border-slate-200 disabled:text-slate-400",
  secondary:
    "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 hover:border-slate-300 shadow-2xs disabled:bg-slate-100 disabled:text-slate-400",
  ghost:
    "bg-transparent hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-transparent disabled:text-slate-300",
  danger:
    "bg-rose-600 hover:bg-rose-700 text-white border border-rose-600 hover:border-rose-700 shadow-xs disabled:bg-slate-200 disabled:border-slate-200 disabled:text-slate-400",
};

const SIZE_CLASSES: Record<AdminButtonSize, string> = {
  sm: "h-[34px] px-3 text-[11px] rounded-xl gap-1.5",
  md: "h-[38px] px-4 text-xs rounded-xl gap-2",
  lg: "h-[44px] px-5 text-xs rounded-xl gap-2",
};

const SPINNER_SIZE: Record<AdminButtonSize, number> = {
  sm: 13,
  md: 15,
  lg: 16,
};

interface AdminButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: AdminButtonVariant;
  readonly size?: AdminButtonSize;
  readonly icon?: React.ReactNode;
  readonly isLoading?: boolean;
}

/**
 * Tombol aksi terstandar panel admin Alice HRIS.
 * Gunakan ukuran `md` (h-40px) untuk toolbar & sejajar dengan SegmentedToggle.
 */
export function AdminButton({
  variant = ADMIN_BUTTON_VARIANT.PRIMARY,
  size = ADMIN_BUTTON_SIZE.MD,
  icon,
  isLoading = false,
  disabled,
  className = "",
  type = "button",
  children,
  ...rest
}: AdminButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center font-bold whitespace-nowrap transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0173b6]/35 cursor-pointer disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {isLoading ? (
        <Loader2 size={SPINNER_SIZE[size]} className="animate-spin shrink-0" />
      ) : (
        icon && <span className="inline-flex shrink-0">{icon}</span>
      )}
      {children}
    </button>
  );
}

export interface SegmentedToggleOption<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly icon?: React.ReactNode;
}

interface SegmentedToggleProps<T extends string> {
  readonly options: readonly SegmentedToggleOption<T>[];
  readonly value: T;
  readonly onChange: (next: T) => void;
  readonly className?: string;
}

/**
 * Switcher tab horizontal seamless dengan tinggi penuh tepat 38px
 * agar visual & proporsinya identik dengan AdminButton ukuran `md` dan input filter.
 */
export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
  className = "",
}: SegmentedToggleProps<T>) {
  return (
    <div
      className={`inline-flex items-stretch h-[38px] rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden divide-x divide-slate-200/90 ${className}`}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center justify-center h-full px-4 text-xs font-bold gap-2 whitespace-nowrap transition-colors cursor-pointer ${
              isActive
                ? "bg-[#0173b6] text-white"
                : "bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            {opt.icon && <span className="inline-flex shrink-0">{opt.icon}</span>}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

interface CutOffPresetButtonsProps {
  readonly isCurrentActive: boolean;
  readonly isPreviousActive: boolean;
  readonly onSelectCurrent: () => void;
  readonly onSelectPrevious: () => void;
  readonly showReset?: boolean;
  readonly onReset?: () => void;
  readonly className?: string;
}

/**
 * Preset periode baku RSU Avisena (siklus cut-off 26 s/d 25)
 * dengan ikon & ukuran seragam.
 */
export function CutOffPresetButtons({
  isCurrentActive,
  isPreviousActive,
  onSelectCurrent,
  onSelectPrevious,
  showReset = false,
  onReset,
  className = "",
}: CutOffPresetButtonsProps) {
  return (
    <div className={className || "flex items-center gap-2 flex-wrap"}>
      <AdminButton
        size="md"
        variant={isCurrentActive ? "primary" : "secondary"}
        icon={<Calendar size={15} />}
        onClick={onSelectCurrent}
      >
        <span>Bulan Berjalan</span>
      </AdminButton>
      <AdminButton
        size="md"
        variant={isPreviousActive ? "primary" : "secondary"}
        icon={<Calendar size={15} />}
        onClick={onSelectPrevious}
      >
        <span>Bulan Lalu</span>
      </AdminButton>
      {showReset && onReset && (
        <AdminButton
          size="md"
          variant="ghost"
          icon={<RotateCcw size={15} />}
          onClick={onReset}
          className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
        >
          <span>Reset</span>
        </AdminButton>
      )}
    </div>
  );
}
