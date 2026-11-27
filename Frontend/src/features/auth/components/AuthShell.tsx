import React from "react";
import { Icon } from "../../../components/ui";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footerLink?: React.ReactNode;
}

const HIGHLIGHTS = [
  {
    icon: "domain",
    title: "Tổ chức & Phòng thí nghiệm",
    desc: "Quản lý đa tổ chức, phân tách không gian công khai hoặc riêng tư theo mã mời.",
  },
  {
    icon: "shield_person",
    title: "Phân quyền theo vai trò",
    desc: "Kiểm soát rõ ràng giữa Chủ sở hữu, Quản lý tổ chức, Quản lý phòng lab và Thành viên.",
  },
  {
    icon: "how_to_reg",
    title: "Phê duyệt & Mời thành viên",
    desc: "Theo dõi yêu cầu gia nhập và phản hồi lời mời tập trung theo thời gian thực.",
  },
];

export function AuthShell({ title, subtitle, children, footerLink }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Left Architectural Brand Panel (Desktop) */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#093620] text-white p-10 xl:p-14 relative overflow-hidden">
        <div className="absolute inset-0 bg-lab-grid pointer-events-none" aria-hidden="true" />
        <div
          className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#15803d]/25 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        {/* Brand Mark */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 border border-white/15 text-emerald-300">
            <Icon name="science" size={24} />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">
              Lab<span className="text-emerald-300">Class</span>
            </span>
            <p className="text-[11px] uppercase tracking-wider text-emerald-200/75 font-medium">
              Laboratory Management System
            </p>
          </div>
        </div>

        {/* Core Value & Concrete Capabilities */}
        <div className="relative z-10 max-w-lg space-y-8 my-auto py-10">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-medium text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" aria-hidden="true" />
              Không gian vận hành phòng thí nghiệm
            </span>
            <h2 className="text-3xl xl:text-4xl font-bold tracking-tight text-white leading-tight text-balance">
              Quản trị tổ chức và phòng thí nghiệm tập trung, chuẩn xác.
            </h2>
            <p className="text-sm text-emerald-100/80 leading-relaxed text-pretty">
              Kết nối giảng viên, kỹ thuật viên và nghiên cứu viên trong một quy trình thống nhất từ phân quyền thành viên đến vận hành phòng lab.
            </p>
          </div>

          <ul className="space-y-4">
            {HIGHLIGHTS.map((item) => (
              <li
                key={item.title}
                className="flex items-start gap-3.5 rounded-xl bg-white/[0.06] border border-white/10 p-3.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-400/15 text-emerald-300">
                  <Icon name={item.icon} size={18} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white">{item.title}</div>
                  <p className="text-xs text-emerald-100/75 mt-0.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Subtle Bottom Meta */}
        <div className="relative z-10 flex items-center justify-between text-xs text-emerald-200/65 border-t border-white/10 pt-5">
          <span>LabClass Workspace</span>
          <span className="font-mono">v1.0</span>
        </div>
      </aside>

      {/* Right Form Column */}
      <main className="flex-1 flex flex-col justify-center items-center px-4 py-8 sm:px-8 lg:px-12">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile/Tablet Brand Header */}
          <header className="text-center lg:text-left space-y-2">
            <div className="inline-flex lg:hidden items-center justify-center gap-2.5 mb-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
                <Icon name="science" size={20} />
              </div>
              <span className="text-lg font-bold tracking-tight text-ink">
                Lab<span className="text-primary">Class</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink text-balance">
              {title}
            </h1>
            <p className="text-sm text-ink-muted text-pretty">{subtitle}</p>
          </header>

          {/* Form Surface */}
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-[var(--shadow-card)]">
            {children}
          </div>

          {footerLink && (
            <div className="text-center text-sm text-ink-muted">{footerLink}</div>
          )}

          <footer className="text-center lg:text-left text-xs text-ink-muted/80 pt-2">
            Hệ thống Quản lý Phòng thí nghiệm LabClass
          </footer>
        </div>
      </main>
    </div>
  );
}
