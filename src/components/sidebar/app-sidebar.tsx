"use client";

import * as React from "react";
import {
  Building2,
  ChevronDown,
  LayoutDashboard,
  Loader2,
  LogOut,
  Search,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";

import { Link, useLocation } from "react-router";
import { type NavItem } from "@/services/navigation-service";
import { useMyNavigation } from "@/hooks/use-queries";
import { useCompanyBranding } from "@/services/company-branding";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export interface SidebarUser {
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  role?: string | null;
  employee?: {
    department?: { name?: string | null } | null;
    branch?: { name?: string | null } | null;
  } | null;
}

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user?: SidebarUser | null;
  logoUrl?: string;
  onLogout?: () => void;
  sidebarWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  isResizing?: boolean;
  onStartResizing?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onResetWidth?: () => void;
  onKeyDownResize?: (e: React.KeyboardEvent<HTMLDivElement>) => void;
}

export function AppSidebar({
  user,
  logoUrl = "/mk_logo.png",
  onLogout,
  sidebarWidth = 272,
  minWidth = 220,
  maxWidth = 440,
  isResizing = false,
  onStartResizing,
  onResetWidth,
  onKeyDownResize,
  className,
  ...props
}: AppSidebarProps) {
  const { state, setOpenMobile } = useSidebar();
  const branding = useCompanyBranding();
  const [openMenus, setOpenMenus] = React.useState<{ [key: string]: boolean }>(
    {},
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const location = useLocation();

  const isExpanded = state === "expanded";

  const {
    data: navigationItems = [],
    isLoading: navLoading,
    isFetching: navFetching,
  } = useMyNavigation();

  const toggleMenu = (id: string) => {
    setOpenMenus((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const isRouteActive = React.useCallback(
    (path: string): boolean => {
      if (!path) return false;
      return (
        location.pathname === path || location.pathname.startsWith(path + "/")
      );
    },
    [location.pathname],
  );

  // Auto-open parent menu containing the active child route
  React.useEffect(() => {
    if (!isExpanded || navigationItems.length === 0) return;

    const newOpenMenus: { [key: string]: boolean } = {};
    navigationItems.forEach((item) => {
      if (item.children?.some((child) => isRouteActive(child.path))) {
        newOpenMenus[item.id] = true;
      }
    });

    if (Object.keys(newOpenMenus).length > 0) {
      setOpenMenus((prev) => ({ ...prev, ...newOpenMenus }));
    }
  }, [location.pathname, navigationItems, isExpanded, isRouteActive]);

  const filterNavigationItems = (items: NavItem[]) => {
    if (!searchQuery.trim() || !isExpanded) return items;
    const q = searchQuery.toLowerCase();

    return items.filter((item) => {
      const matchesTitle = item.title.toLowerCase().includes(q);
      const matchesChildren = item.children?.some((child) =>
        child.title.toLowerCase().includes(q),
      );
      return matchesTitle || matchesChildren;
    });
  };

  const filteredItems = filterNavigationItems(navigationItems);

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    "User";

  const initials = React.useMemo(() => {
    const parts = displayName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "U";
    if (parts.length === 1) return (parts[0][0] || "U").toUpperCase();
    return `${parts[0][0] || "U"}${parts[1][0] || ""}`.toUpperCase();
  }, [displayName]);

  const departmentOrBranch =
    user?.employee?.department?.name || user?.employee?.branch?.name || null;

  return (
    <Sidebar
      collapsible="icon"
      className={cn(
        "border-r border-slate-200/80 bg-white shadow-xs",
        isResizing ? "transition-none" : "",
        className,
      )}
      {...props}
    >
      {/* Brand Header (ECDMS-style gradient header) */}
      <SidebarHeader
        className={cn(
          "h-16 px-4 text-white border-b border-black/15 flex flex-row items-center shrink-0",
          isExpanded ? "justify-start" : "justify-center px-2",
        )}
        style={{
          background: `linear-gradient(135deg, ${branding.primaryColor || "#015896"} 0%, #001f36 100%)`,
        }}
      >
        <Link
          to="/system-admin/dashboard"
          onClick={() => setOpenMobile(false)}
          className="flex items-center gap-2.5 group min-w-0"
          title={!isExpanded ? branding.companyName : undefined}
        >
          <div className="h-9 w-9 rounded-xl bg-white/95 p-1.5 shadow-xs ring-1 ring-white/25 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <img
              src={logoUrl}
              alt={branding.companyName}
              className="h-full w-full object-contain"
            />
          </div>
          {isExpanded && (
            <div className="min-w-0 flex flex-col">
              <span className="font-bold text-sm tracking-tight text-white truncate leading-tight uppercase">
                {branding.companyName}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-bold tracking-wider uppercase text-white/85">
                  ERP
                </span>
                <span className="text-white/50 text-[10px]">•</span>
                <span className="text-[10px] font-medium text-white/75 truncate">
                  {branding.legalName || "Enterprise Portal"}
                </span>
              </div>
            </div>
          )}
        </Link>
      </SidebarHeader>

      {/* Main Navigation Content */}
      <SidebarContent className="bg-white flex-1 overflow-y-auto px-3 py-3 space-y-2 custom-scrollbar relative">
        {/* Compact Sidebar Search (Expanded only) */}
        {isExpanded && (
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              placeholder="Search menu..."
              className="h-8 pl-8 text-xs bg-slate-50/90 border-slate-200/80 rounded-xl focus-visible:ring-primary/20"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        )}

        {/* TanStack Query Background Sync Overlay Indicator (when cached menu is visible) */}
        {navFetching && !navLoading && isExpanded && (
          <div className="sticky top-0 z-20 flex items-center justify-center pointer-events-none">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/95 border border-primary/20 shadow-xs text-[10px] font-medium text-primary backdrop-blur-xs">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Syncing menu...</span>
            </div>
          </div>
        )}

        <div className="space-y-1.5 relative">
          {navLoading ? (
            <div className="relative space-y-2 pt-1" aria-busy="true" aria-label="Loading navigation menu">
              {isExpanded ? (
                <>
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-slate-200/60 bg-slate-50/60"
                    >
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <Skeleton className="h-7 w-7 rounded-lg shrink-0" />
                        <Skeleton
                          className="h-3.5 rounded-md"
                          style={{ width: `${65 + (idx % 3) * 12}%` }}
                        />
                      </div>
                      <Skeleton className="h-4 w-5 rounded-md shrink-0" />
                    </div>
                  ))}
                  <div className="absolute inset-0 flex items-center justify-center bg-white/40 backdrop-blur-[1px] rounded-xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200 shadow-sm text-xs font-medium text-slate-600">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                      <span>Loading menu...</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-2 py-1">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <Skeleton key={idx} className="h-9 w-9 rounded-xl" />
                  ))}
                </div>
              )}
            </div>
          ) : filteredItems.length > 0 ? (
            filteredItems.map((item) => {
              const Icon = item.icon || LayoutDashboard;
              const isOpen = openMenus[item.id] ?? false;
              const hasChildren = Boolean(item.children && item.children.length > 0);
              const hasActiveChild =
                item.children?.some((child) => isRouteActive(child.path)) ?? false;
              const isActive = isRouteActive(item.path) || hasActiveChild;

              // Collapsed icon-only mode
              if (!isExpanded) {
                const targetPath = hasChildren
                  ? item.children?.[0]?.path || item.path
                  : item.path;
                return (
                  <Link
                    key={item.id}
                    to={targetPath}
                    onClick={() => setOpenMobile(false)}
                    title={item.title}
                    className={cn(
                      "flex items-center justify-center p-2.5 rounded-xl text-xs transition-all duration-150 select-none group",
                      isActive
                        ? "bg-primary/15 text-primary font-bold ring-1 ring-primary/30"
                        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900",
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-4 h-4 transition-transform duration-150",
                        isActive ? "scale-110" : "group-hover:scale-110",
                      )}
                    />
                  </Link>
                );
              }

              // Parent Accordion Card (ECDMS style)
              if (hasChildren && item.children) {
                return (
                  <div key={item.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleMenu(item.id)}
                      className={cn(
                        "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-all duration-150 cursor-pointer select-none group text-left",
                        hasActiveChild
                          ? "bg-primary/8 border-primary/25"
                          : "bg-slate-50/80 border-slate-200/70 hover:bg-slate-100/80",
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            "h-7 w-7 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                            hasActiveChild
                              ? "bg-primary/15 text-primary"
                              : "bg-slate-200/70 text-slate-600 group-hover:bg-primary/10 group-hover:text-primary",
                          )}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-800 truncate">
                            {item.title}
                          </span>
                          {hasActiveChild && !isOpen && (
                            <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0 animate-pulse" />
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-white/80 text-slate-500 border border-slate-200/60">
                          {item.children.length}
                        </span>
                        <ChevronDown
                          className={cn(
                            "w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-transform duration-200",
                            isOpen ? "rotate-0" : "-rotate-90",
                          )}
                        />
                      </div>
                    </button>

                    {isOpen && (
                      <div className="ml-3.5 pl-2.5 border-l-2 border-slate-200/80 space-y-0.5 pt-0.5 pb-1">
                        {item.children.map((child) => {
                          const ChildIcon = child.icon || LayoutDashboard;
                          const isChildActive = isRouteActive(child.path);

                          return (
                            <Link
                              key={child.id}
                              to={child.path}
                              onClick={() => setOpenMobile(false)}
                              className={cn(
                                "flex items-center gap-2.5 py-1.5 px-2.5 rounded-lg text-xs transition-all duration-150 select-none group",
                                isChildActive
                                  ? "bg-primary/12 text-primary font-bold ring-1 ring-primary/25 shadow-2xs"
                                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 font-medium",
                              )}
                            >
                              <ChildIcon
                                className={cn(
                                  "w-3.5 h-3.5 transition-transform duration-150 shrink-0",
                                  isChildActive
                                    ? "scale-110 text-primary"
                                    : "text-slate-400 group-hover:scale-110 group-hover:text-slate-700",
                                )}
                              />
                              <span className="truncate">{child.title}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              // Single Top-Level Link
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  onClick={() => setOpenMobile(false)}
                  className={cn(
                    "flex items-center gap-2.5 py-2 px-2.5 rounded-xl text-xs transition-all duration-150 select-none group",
                    isActive
                      ? "bg-primary/12 text-primary font-bold ring-1 ring-primary/25 shadow-2xs"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 font-semibold",
                  )}
                >
                  <Icon
                    className={cn(
                      "w-4 h-4 shrink-0 transition-transform duration-150",
                      isActive
                        ? "scale-110 text-primary"
                        : "text-slate-400 group-hover:scale-110 group-hover:text-slate-700",
                    )}
                  />
                  <span className="truncate">{item.title}</span>
                </Link>
              );
            })
          ) : (
            <div className="text-center py-8 text-xs text-slate-400">
              No menu items found
            </div>
          )}
        </div>
      </SidebarContent>

      {/* Bottom User Card (ECDMS style) */}
      <SidebarFooter className="p-3 border-t border-slate-100 bg-slate-50/70">
        {isExpanded ? (
          <div className="p-3 rounded-2xl bg-white border border-slate-200/70 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="secondary" className="text-[10px] font-bold uppercase truncate">
                {user?.role || "USER"}
              </Badge>
              <span className="text-[10px] font-semibold text-emerald-600 flex items-center gap-1.5 shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Active
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-primary/20">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {displayName}
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  {user?.email || ""}
                </p>
              </div>
            </div>

            {departmentOrBranch && (
              <div className="text-[10px] text-slate-500 truncate flex items-center gap-1.5 pt-1 border-t border-slate-100">
                <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">{departmentOrBranch}</span>
              </div>
            )}

            {onLogout && (
              <Button
                variant="outline"
                size="sm"
                onClick={onLogout}
                className="w-full text-xs h-8 gap-1.5 border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-1">
            <div
              className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs ring-1 ring-primary/20"
              title={`${displayName}${user?.email ? ` (${user.email})` : ""}`}
            >
              {initials}
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title="Sign Out"
                className="h-8 w-8 rounded-xl bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </SidebarFooter>

      {/* Desktop Mouse Drag-to-Resize Handle (ECDMS style) */}
      {isExpanded && onStartResizing && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          aria-valuenow={sidebarWidth}
          aria-valuemin={minWidth}
          aria-valuemax={maxWidth}
          tabIndex={0}
          title="Drag to resize sidebar (double-click to reset)"
          onMouseDown={onStartResizing}
          onDoubleClick={onResetWidth}
          onKeyDown={onKeyDownResize}
          className="hidden md:flex touch-none absolute top-0 -right-1.5 z-50 h-full w-3 cursor-col-resize items-center justify-center group focus:outline-none"
        >
          <div
            className={cn(
              "h-full w-0.5 transition-colors duration-150",
              isResizing
                ? "w-1 bg-primary"
                : "bg-transparent group-hover:w-1 group-hover:bg-primary/50 group-focus-visible:w-1 group-focus-visible:bg-primary",
            )}
          />
          <div
            className={cn(
              "absolute top-1/2 -translate-y-1/2 h-8 w-1.5 rounded-full transition-opacity duration-150",
              isResizing
                ? "opacity-100 bg-primary shadow-xs"
                : "opacity-0 group-hover:opacity-100 bg-primary/70",
            )}
          />
          {isResizing && (
            <span className="absolute top-1/2 -translate-y-1/2 left-3.5 px-1.5 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-mono shadow-sm pointer-events-none whitespace-nowrap">
              {sidebarWidth}px
            </span>
          )}
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(148, 163, 184, 0.35);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(148, 163, 184, 0.6);
        }
      `}</style>
    </Sidebar>
  );
}
