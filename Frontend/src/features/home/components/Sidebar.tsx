import type { OrganizationItemDTO } from "../types/organization";
import { isManagerRole, getRoleLabel } from "../types/organization";
import { Icon, Divider } from "../../../components/ui";

interface SidebarProps {
  organizations: OrganizationItemDTO[];
  isOpen: boolean;
  onCloseMobile: () => void;
  selectedOrgId: number | null;
  onSelectOrg: (id: number | null) => void;
  activeView: "all" | "requests" | "invites" | "settings" | "profile";
  onSelectView: (view: "all" | "requests" | "invites" | "settings" | "profile") => void;
  totalPendingRequests?: number;
  totalPendingInvites?: number;
}

export function Sidebar({
  organizations,
  isOpen,
  onCloseMobile,
  selectedOrgId,
  onSelectOrg,
  activeView,
  onSelectView,
  totalPendingRequests: _totalPendingRequests,
  totalPendingInvites = 0,
}: SidebarProps) {
  const managedOrgs = organizations.filter((org) => isManagerRole(org.user_role));
  const joinedOrgs = organizations.filter((org) => org.user_role === "MEMBER");

  const getThemeBgColor = (theme?: OrganizationItemDTO["theme_color"]) => {
    switch (theme) {
      case "emerald":
        return "bg-[#0f6d3d]";
      case "blue":
        return "bg-[#006399]";
      case "indigo":
        return "bg-[#3e5aa9]";
      case "purple":
        return "bg-[#7c4d7e]";
      case "amber":
        return "bg-[#875200]";
      case "teal":
        return "bg-[#006a6a]";
      default:
        return "bg-[#4f6354]";
    }
  };

  const renderOrgItem = (org: OrganizationItemDTO) => {
    const isSelected = selectedOrgId === org.id && activeView === "all";
    const initials = org.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();

    return (
      <button
        key={org.id}
        type="button"
        onClick={() => {
          onSelectOrg(org.id);
          onSelectView("all");
        }}
        title={`${org.name} (${org.code}) - ${getRoleLabel(org.user_role)}`}
        className={`group mx-2 flex w-[calc(100%-1rem)] items-center gap-3 rounded-full py-2.5 px-3.5 text-left transition-colors duration-150 ${
          isSelected
            ? "bg-[#d2f6dc] text-[#00210d] font-semibold shadow-xs"
            : "text-[#414942] hover:bg-[#191c19]/8 hover:text-[#191c19]"
        }`}
      >
        {/* Circle with initial letters */}
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs ${getThemeBgColor(
            org.theme_color
          )}`}
        >
          {initials}
        </div>

        {/* Text info: Name & Schema properties */}
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm leading-snug group-hover:text-[#191c19]">
            {org.name}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#717971]">
            <span className="font-mono text-[11px] font-semibold text-[#414942]">
              [{org.code}]
            </span>
            <span>•</span>
            <span className="truncate">{getRoleLabel(org.user_role)}</span>
          </div>
        </div>

        {/* Pending Requests Badge */}
        {org.pending_requests_count && org.pending_requests_count > 0 ? (
          <span
            title={`${org.pending_requests_count} yêu cầu tham gia chờ duyệt`}
            className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ba1a1a] px-1.5 text-[10px] font-bold text-white shadow-xs"
          >
            {org.pending_requests_count}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <>
      {/* Mobile Backdrop overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Navigation Drawer */}
      <aside
        className={`fixed top-16 bottom-0 left-0 z-40 w-72 transform overflow-y-auto border-r border-[#c1c9be]/40 bg-[#f8faf8] transition-transform duration-200 ease-in-out lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:translate-x-0 ${
          isOpen ? "translate-x-0 shadow-2xl lg:shadow-none" : "-translate-x-full lg:hidden"
        }`}
      >
        <div className="flex flex-col py-3">
          {/* Main system nav items */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onSelectOrg(null);
                onSelectView("all");
              }}
              className={`mx-2 flex w-[calc(100%-1rem)] items-center gap-3.5 rounded-full py-2.5 px-4 text-sm font-medium transition-colors ${
                activeView === "all" && selectedOrgId === null
                  ? "bg-[#d2f6dc] text-[#00210d] font-semibold shadow-xs"
                  : "text-[#414942] hover:bg-[#191c19]/8 hover:text-[#191c19]"
              }`}
            >
              <Icon
                name="home"
                className={`text-[20px] ${
                  activeView === "all" && selectedOrgId === null ? "text-[#0f6d3d]" : "text-[#717971]"
                }`}
              />
              <span>Trang chủ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectOrg(null);
                onSelectView("invites");
              }}
              className={`mx-2 flex w-[calc(100%-1rem)] items-center justify-between rounded-full py-2.5 px-4 text-sm font-medium transition-colors ${
                activeView === "invites"
                  ? "bg-[#d2f6dc] text-[#00210d] font-semibold shadow-xs"
                  : "text-[#414942] hover:bg-[#191c19]/8 hover:text-[#191c19]"
              }`}
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <Icon
                  name="mail"
                  className={`text-[20px] ${
                    activeView === "invites" ? "text-[#0f6d3d]" : "text-[#717971]"
                  }`}
                />
                <span className="truncate">Lời mời tham gia</span>
              </span>
              {totalPendingInvites > 0 && (
                <span
                  title={`${totalPendingInvites} lời mời đang chờ phản hồi`}
                  className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0f6d3d] px-1.5 text-[10px] font-bold text-white shadow-xs"
                >
                  {totalPendingInvites}
                </span>
              )}
            </button>
          </div>

          <div className="my-2 px-3">
            <Divider />
          </div>

          {/* Section: Đang quản lý */}
          <div className="py-1">
            <div className="flex items-center justify-between px-5 py-1.5 text-xs font-semibold tracking-wider text-[#717971] uppercase">
              <span>Đang quản lý</span>
              <span className="rounded-full bg-[#ecefe9] px-2 py-0.5 text-[10px] text-[#414942] font-bold">
                {managedOrgs.length}
              </span>
            </div>

            <div className="mt-1 space-y-0.5">
              {managedOrgs.length > 0 ? (
                managedOrgs.map(renderOrgItem)
              ) : (
                <div className="px-5 py-2 text-xs text-[#717971] italic">
                  Chưa quản lý tổ chức nào
                </div>
              )}
            </div>
          </div>

          <div className="my-2 px-3">
            <Divider />
          </div>

          {/* Section: Đã tham gia */}
          <div className="py-1">
            <div className="flex items-center justify-between px-5 py-1.5 text-xs font-semibold tracking-wider text-[#717971] uppercase">
              <span>Đã tham gia</span>
              <span className="rounded-full bg-[#ecefe9] px-2 py-0.5 text-[10px] text-[#414942] font-bold">
                {joinedOrgs.length}
              </span>
            </div>

            <div className="mt-1 space-y-0.5">
              {joinedOrgs.length > 0 ? (
                joinedOrgs.map(renderOrgItem)
              ) : (
                <div className="px-5 py-2 text-xs text-[#717971] italic">
                  Chưa tham gia tổ chức nào
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
