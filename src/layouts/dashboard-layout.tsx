import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  SidebarInset,
  SidebarProvider,
  useSidebar,
} from "@/components/ui/sidebar";
import api from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useCurrentProfile, useMyNavigation } from "@/hooks/use-queries";
import { clearCachedNavigation } from "@/services/navigation-service";
import { queryClient } from "@/lib/query-client";
import { queryKeys } from "@/lib/query-keys";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  LogOut,
  Menu,
  Search,
  User as UserIcon,
  X,
} from "lucide-react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  getCompanyLogoUrl,
  useCompanyBranding,
} from "@/services/company-branding";

type NavItem = {
  id?: string;
  title?: string | null;
  path?: string | null;
  isActive?: boolean | null;
  children?: NavItem[] | null;
};

const DEFAULT_SIDEBAR_WIDTH = 272;
const MIN_SIDEBAR_WIDTH = 220;
const MAX_SIDEBAR_WIDTH = 440;

function HeaderCollapseButton() {
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";

  return (
    <>
      {/* Mobile Menu Trigger */}
      <button
        type="button"
        onClick={toggleSidebar}
        className="md:hidden p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
        aria-label="Toggle navigation menu"
      >
        <Menu className="w-4 h-4" />
      </button>

      {/* Desktop Quick Collapse / Expand Toggle (ECDMS style) */}
      <button
        type="button"
        onClick={toggleSidebar}
        title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="hidden md:flex h-8 w-8 rounded-lg items-center justify-center border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer shrink-0"
      >
        {isCollapsed ? (
          <ChevronRight className="w-4 h-4" />
        ) : (
          <ChevronLeft className="w-4 h-4" />
        )}
      </button>
    </>
  );
}

function CollapsedBrandPill({
  logoUrl,
  companyName,
  primaryColor,
}: {
  logoUrl: string;
  companyName: string;
  primaryColor?: string;
}) {
  const { state } = useSidebar();
  if (state !== "collapsed") return null;

  return (
    <Link
      to="/system-admin/dashboard"
      className="hidden md:inline-flex items-center px-2 py-1 rounded-lg shadow-2xs shrink-0"
      style={{
        background: `linear-gradient(135deg, ${primaryColor || "#015896"} 0%, #001f36 100%)`,
      }}
      title={companyName}
    >
      <img
        src={logoUrl}
        alt={companyName}
        className="h-5 w-auto object-contain bg-white/95 rounded px-1 py-0.5"
      />
    </Link>
  );
}

export default function DashboardLayout() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const branding = useCompanyBranding();

  const { data: me = null, isLoading: meLoading } = useCurrentProfile();
  const [logoUrl, setLogoUrl] = useState<string>("/mk_logo.png");

  const { data: navItems = [], isLoading: navLoading } = useMyNavigation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [pwdOpen, setPwdOpen] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdForm, setPwdForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Resizable Sidebar state (ECDMS style)
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [isResizing, setIsResizing] = useState(false);
  const sidebarWidthRef = useRef(DEFAULT_SIDEBAR_WIDTH);
  const dragStateRef = useRef<{
    startX: number;
    startWidth: number;
  } | null>(null);

  useEffect(() => {
    try {
      const savedWidth = localStorage.getItem("mkhr_sidebar_width");
      if (savedWidth !== null) {
        const parsed = Number(savedWidth);
        if (!Number.isNaN(parsed)) {
          const clamped = Math.min(
            MAX_SIDEBAR_WIDTH,
            Math.max(MIN_SIDEBAR_WIDTH, parsed),
          );
          setSidebarWidth(clamped);
          sidebarWidthRef.current = clamped;
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistSidebarWidth = useCallback((width: number) => {
    try {
      localStorage.setItem("mkhr_sidebar_width", String(width));
    } catch {
      // ignore
    }
  }, []);

  const startResizing = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    dragStateRef.current = {
      startX: e.clientX,
      startWidth: sidebarWidthRef.current,
    };
    setIsResizing(true);
  }, []);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dragState = dragStateRef.current;
      const rawWidth = dragState
        ? dragState.startWidth + (e.clientX - dragState.startX)
        : e.clientX;
      const nextWidth = Math.min(
        MAX_SIDEBAR_WIDTH,
        Math.max(MIN_SIDEBAR_WIDTH, Math.round(rawWidth)),
      );
      sidebarWidthRef.current = nextWidth;
      setSidebarWidth(nextWidth);
    };

    const handleStopResizing = () => {
      dragStateRef.current = null;
      setIsResizing(false);
      persistSidebarWidth(sidebarWidthRef.current);
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleStopResizing);
    window.addEventListener("blur", handleStopResizing);

    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleStopResizing);
      window.removeEventListener("blur", handleStopResizing);
    };
  }, [isResizing, persistSidebarWidth]);

  const resetSidebarWidth = useCallback(() => {
    sidebarWidthRef.current = DEFAULT_SIDEBAR_WIDTH;
    setSidebarWidth(DEFAULT_SIDEBAR_WIDTH);
    persistSidebarWidth(DEFAULT_SIDEBAR_WIDTH);
  }, [persistSidebarWidth]);

  const handleResizeKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        const next = Math.min(MAX_SIDEBAR_WIDTH, sidebarWidth + 16);
        sidebarWidthRef.current = next;
        setSidebarWidth(next);
        persistSidebarWidth(next);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const next = Math.max(MIN_SIDEBAR_WIDTH, sidebarWidth - 16);
        sidebarWidthRef.current = next;
        setSidebarWidth(next);
        persistSidebarWidth(next);
      } else if (e.key === "Home" || e.key === "Enter") {
        e.preventDefault();
        resetSidebarWidth();
      }
    },
    [sidebarWidth, persistSidebarWidth, resetSidebarWidth],
  );

  useEffect(() => {
    const updateLogo = () => setLogoUrl(getCompanyLogoUrl("/mk_logo.png"));
    updateLogo();
    window.addEventListener("company-branding-updated", updateLogo);
    return () => window.removeEventListener("company-branding-updated", updateLogo);
  }, []);

  useEffect(() => {
    const invalidateNav = () => {
      clearCachedNavigation();
      void queryClient.invalidateQueries({ queryKey: queryKeys.navigation.all });
    };
    window.addEventListener("company-branding-updated", invalidateNav);
    return () => {
      window.removeEventListener("company-branding-updated", invalidateNav);
    };
  }, []);

  const handleLogout = () => {
    (async () => {
      try {
        await api.post("/auth/logout");
      } catch {
        // ignore
      } finally {
        clearCachedNavigation();
        queryClient.clear();
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        localStorage.removeItem("user");
        window.location.href = "/";
      }
    })();
  };

  const displayName =
    [me?.firstName, me?.lastName].filter(Boolean).join(" ") ||
    me?.email ||
    "User";

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "U";
    if (parts.length === 1) return (parts[0][0] || "U").toUpperCase();
    return `${parts[0][0] || "U"}${parts[1][0] || ""}`.toUpperCase();
  };

  const openProfile = () => navigate("/my-profile");

  const normalizePath = (path: string): string => {
    if (!path) return "/";
    if (!path.startsWith("/")) return `/${path}`;
    return path.replace(/^\/+/, "/");
  };

  const flattenNav = (items: NavItem[]): Array<{ title: string; path: string }> => {
    const out: Array<{ title: string; path: string }> = [];
    const walk = (arr: NavItem[]) => {
      for (const it of arr || []) {
        if (!it) continue;
        if (it.isActive === false) continue;
        const title = String(it.title ?? "").trim();
        const path = String(it.path ?? "").trim();
        if (title && path) out.push({ title, path: normalizePath(path) });
        if (Array.isArray(it.children) && it.children.length) walk(it.children);
      }
    };
    walk(items);
    return out;
  };

  const navFlat = flattenNav(navItems);
  const activeRouteTitle =
    navFlat.find((i) => location.pathname === i.path)?.title ||
    navFlat
      .filter((i) => i.path !== "/" && location.pathname.startsWith(i.path + "/"))
      .sort((a, b) => b.path.length - a.path.length)[0]?.title ||
    "Dashboard";

  const searchText = searchQuery.trim().toLowerCase();
  const searchResults = searchText
    ? navFlat
        .filter(
          (i) =>
            i.title.toLowerCase().includes(searchText) ||
            i.path.toLowerCase().includes(searchText),
        )
        .slice(0, 10)
    : [];

  const goToResult = (path: string) => {
    const p = normalizePath(path);
    setSearchOpen(false);
    setSearchQuery("");
    navigate(p);
  };

  const submitSearch = () => {
    if (searchResults.length > 0) {
      goToResult(searchResults[0].path);
    }
  };

  const openChangePassword = () => {
    setPwdForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    setPwdOpen(true);
  };

  const savePassword = async () => {
    if (!pwdForm.oldPassword || !pwdForm.newPassword) {
      toast({ title: "Error", description: "Please fill all fields", variant: "destructive" });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast({ title: "Error", description: "Passwords do not match", variant: "destructive" });
      return;
    }
    try {
      setPwdSaving(true);
      await api.post("/auth/change-password", {
        oldPassword: pwdForm.oldPassword,
        newPassword: pwdForm.newPassword,
      });
      toast({ title: "Success", description: "Password changed", variant: "success" });
      setPwdOpen(false);
    } catch (e) {
      toast({
        title: "Error",
        description: (e as { message?: string })?.message || "Failed to change password",
        variant: "destructive",
      });
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": `${sidebarWidth}px`,
          "--sidebar-width-icon": "5rem",
        } as React.CSSProperties
      }
    >
      <AppSidebar
        user={me}
        logoUrl={logoUrl}
        onLogout={handleLogout}
        sidebarWidth={sidebarWidth}
        minWidth={MIN_SIDEBAR_WIDTH}
        maxWidth={MAX_SIDEBAR_WIDTH}
        isResizing={isResizing}
        onStartResizing={startResizing}
        onResetWidth={resetSidebarWidth}
        onKeyDownResize={handleResizeKeyDown}
      />

      <SidebarInset className="w-full min-w-0 bg-slate-50/70">
        {/* TOP NAVBAR (ECDMS sticky light glass header) */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: Collapse Toggle + Collapsed Brand Pill + Active Portal Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <HeaderCollapseButton />

            <CollapsedBrandPill
              logoUrl={logoUrl}
              companyName={branding.companyName}
              primaryColor={branding.primaryColor}
            />

            <div className="flex items-center gap-2 min-w-0">
              <span className="hidden sm:inline text-xs text-slate-400 truncate">
                {branding.companyName} /
              </span>
              <span className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                {activeRouteTitle}
              </span>
            </div>
          </div>

          {/* Right: Search + Status + Notifications + Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Desktop Search */}
            <div className="hidden md:block w-56 lg:w-72 relative">
              <InputGroup>
                <InputGroupInput
                  placeholder="Search menus..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      submitSearch();
                    }
                  }}
                  className="h-9 text-xs bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus-visible:bg-white"
                />

                <InputGroupAddon className="text-slate-400">
                  <Search size={15} />
                </InputGroupAddon>

                {(navLoading || searchText) && (
                  <InputGroupAddon
                    align="inline-end"
                    className="text-slate-400 text-[11px]"
                  >
                    {navLoading
                      ? "…"
                      : searchText
                        ? `${searchResults.length}`
                        : ""}
                  </InputGroupAddon>
                )}
              </InputGroup>

              {searchText && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 rounded-xl border border-slate-200 bg-white text-foreground shadow-lg overflow-hidden">
                  {searchResults.map((r) => (
                    <button
                      key={`${r.path}-${r.title}`}
                      type="button"
                      onClick={() => goToResult(r.path)}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <span className="font-medium text-slate-800">{r.title}</span>
                      <span className="text-[11px] text-slate-400 truncate">
                        {r.path}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Mobile search trigger */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden h-8 w-8 text-slate-600 hover:bg-slate-100"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              title="Search"
            >
              <Search className="w-4 h-4" />
            </Button>

            {me?.role && (
              <Badge
                variant="secondary"
                className="hidden lg:inline-flex text-[11px] font-semibold uppercase"
              >
                {me.role}
              </Badge>
            )}

            {/* Notifications */}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-slate-600 hover:bg-slate-100 relative"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
            </Button>

            {/* User Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="flex items-center gap-2 h-9 px-2 text-slate-700 hover:bg-slate-100 rounded-xl"
                >
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold ring-1 ring-primary/20">
                      {getInitials(displayName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden xl:flex flex-col items-start leading-tight">
                    <span className="text-xs font-semibold text-slate-800">
                      {meLoading ? "Loading..." : displayName}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {me?.email || ""}
                    </span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="space-y-0.5">
                  <div className="text-sm font-medium">{displayName}</div>
                  <div className="text-xs text-muted-foreground">{me?.email || ""}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={openProfile}>
                  <UserIcon className="size-4" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={openChangePassword}>
                  <KeyRound className="size-4" />
                  Change Password
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={handleLogout}>
                  <LogOut className="size-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Mobile search dialog */}
        <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Search</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Search menus..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      submitSearch();
                    }
                  }}
                  autoFocus
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    setSearchQuery("");
                  }}
                  aria-label="Clear search"
                  title="Clear"
                >
                  <X className="size-4" />
                </Button>
              </div>

              {searchText && (
                <div className="text-sm text-muted-foreground">
                  {navLoading ? "Loading..." : `${searchResults.length} results`}
                </div>
              )}

              <div className="max-h-[45vh] overflow-auto rounded-md border">
                {searchText && searchResults.length === 0 ? (
                  <div className="p-3 text-sm text-muted-foreground">
                    No results
                  </div>
                ) : (
                  searchResults.map((r) => (
                    <button
                      key={`${r.path}-${r.title}`}
                      type="button"
                      onClick={() => goToResult(r.path)}
                      className="w-full text-left px-3 py-2 hover:bg-muted flex flex-col gap-0.5"
                    >
                      <span className="font-medium">{r.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {r.path}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Change password dialog */}
        <Dialog open={pwdOpen} onOpenChange={setPwdOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Change password</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pwd-old">Current password</Label>
                <Input
                  id="pwd-old"
                  type="password"
                  value={pwdForm.oldPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, oldPassword: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pwd-new">New password</Label>
                <Input
                  id="pwd-new"
                  type="password"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pwd-confirm">Confirm new password</Label>
                <Input
                  id="pwd-confirm"
                  type="password"
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPwdOpen(false)} disabled={pwdSaving}>
                Cancel
              </Button>
              <Button onClick={savePassword} disabled={pwdSaving}>
                {pwdSaving ? "Saving..." : "Update password"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* PAGE CONTENT */}
        <main className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
