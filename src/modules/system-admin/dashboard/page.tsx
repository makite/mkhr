import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FileSpreadsheet,
  Users,
  Building,
  Settings,
  TrendingUp,
  Calendar,
  UserCheck,
  AlertTriangle,
  Activity,
  FileText,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { useNavigate } from "react-router";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useCompanyBranding } from "@/services/company-branding";
import { Skeleton } from "@/components/ui/skeleton";

export default function SystemAdminDashboard() {
  const navigate = useNavigate();
  const branding = useCompanyBranding();
  const { loading, stats, activities, systemStatus } =
    useDashboardData("system-admin");

  const quickActions = [
    {
      title: "Data Import Hub",
      description: "Bulk import employees and lifecycle actions via Excel",
      icon: FileSpreadsheet,
      action: () => navigate("/system-admin/import"),
      color: "bg-emerald-600",
    },
    {
      title: "User Management",
      description: "Add, edit, and manage user accounts",
      icon: Users,
      action: () => navigate("/system-admin/users"),
      color: "bg-blue-600",
    },
    {
      title: "Role Management",
      description: "Configure user roles and permissions",
      icon: Settings,
      action: () => navigate("/system-admin/roles"),
      color: "bg-violet-600",
    },
    {
      title: "Company Settings",
      description: "Manage company profile and branding",
      icon: Building,
      action: () => navigate("/system-admin/company-profile"),
      color: "bg-teal-600",
    },
    {
      title: "Activities Report",
      description: "Audit log report (filter & export)",
      icon: FileText,
      action: () => navigate("/system-admin/reports/activities"),
      color: "bg-slate-700",
    },
    {
      title: "Branch Management",
      description: "Configure organizational branches",
      icon: Building,
      action: () => navigate("/system-admin/branches"),
      color: "bg-amber-600",
    },
  ];

  const systemStats = [
    {
      title: "Total Users",
      value: stats.totalUsers.toLocaleString(),
      change: "+12%",
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-500/10 ring-1 ring-blue-500/20",
    },
    {
      title: "Active Branches",
      value: stats.activeBranches.toString(),
      change: "+2",
      icon: Building,
      color: "text-emerald-600",
      bgColor: "bg-emerald-500/10 ring-1 ring-emerald-500/20",
    },
    {
      title: "System Health",
      value: `${stats.systemHealth}%`,
      change: "+0.5%",
      icon: Activity,
      color: "text-teal-600",
      bgColor: "bg-teal-500/10 ring-1 ring-teal-500/20",
    },
    {
      title: "Pending Approvals",
      value: stats.pendingApprovals.toString(),
      change: "-5",
      icon: UserCheck,
      color: "text-amber-600",
      bgColor: "bg-amber-500/10 ring-1 ring-amber-500/20",
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "healthy":
      case "online":
        return "bg-emerald-500/10 text-emerald-700 border-emerald-200";
      case "good":
        return "bg-blue-500/10 text-blue-700 border-blue-200";
      default:
        return "bg-rose-500/10 text-rose-700 border-rose-200";
    }
  };

  return (
    <div className="max-w-7xl w-full mx-auto space-y-5">
      {/* Branded Hero Header */}
      <div
        className="relative overflow-hidden rounded-2xl p-5 sm:p-6 text-white shadow-sm border border-black/10"
        style={{
          background: `linear-gradient(135deg, ${branding.primaryColor || "#015896"} 0%, #001f36 100%)`,
        }}
      >
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-white/90">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              <span>{branding.companyName} · System Administration</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              System Administration
            </h1>
            <p className="text-xs sm:text-sm text-white/80 max-w-xl">
              Manage users, roles, menu access, company branding, and live system health from one workspace.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate("/system-admin/reports/activities")}
              className="bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-xs cursor-pointer"
            >
              <Calendar className="w-4 h-4 mr-1.5" />
              Activities Report
            </Button>
            <Button
              size="sm"
              onClick={() => navigate("/system-admin/company-profile")}
              className="bg-white text-slate-900 hover:bg-white/90 font-semibold shadow-xs cursor-pointer"
            >
              <Settings className="w-4 h-4 mr-1.5" />
              Company Settings
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {systemStats.map((stat, index) => (
          <Card
            key={index}
            className="hover:border-primary/30 hover:shadow-sm transition-all duration-150"
          >
            <CardContent className="px-5 py-1">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {stat.title}
                  </p>
                  <p className="text-2xl font-bold text-slate-900 tabular-nums truncate">
                    {loading ? <Skeleton className="h-8 w-20" /> : stat.value}
                  </p>
                  <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>{stat.change}</span>
                    <span className="text-slate-400 font-normal">vs last month</span>
                  </p>
                </div>
                <div
                  className={`h-11 w-11 rounded-xl ${stat.bgColor} flex items-center justify-center shrink-0`}
                >
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Quick Actions */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-slate-800">
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {quickActions.map((action, index) => (
                <button
                  type="button"
                  key={index}
                  onClick={action.action}
                  className="text-left rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 hover:bg-white hover:border-primary/30 hover:shadow-xs transition-all duration-150 cursor-pointer group"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`h-9 w-9 rounded-lg ${action.color} flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform`}
                    >
                      <action.icon className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h3 className="text-sm font-bold text-slate-800 group-hover:text-primary truncate">
                          {action.title}
                        </h3>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                        {action.description}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activities */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-slate-800">
              Recent Activities
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3.5 max-h-80 overflow-y-auto pr-1">
              {loading
                ? Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <Skeleton className="w-8 h-8 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-full mb-2" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                    </div>
                  ))
                : activities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-start gap-3 p-2 rounded-xl hover:bg-slate-50/80 transition-colors"
                    >
                      <div
                        className={`p-1.5 rounded-lg shrink-0 ${
                          activity.type === "success"
                            ? "bg-emerald-500/10"
                            : activity.type === "warning"
                              ? "bg-amber-500/10"
                              : "bg-blue-500/10"
                        }`}
                      >
                        {activity.type === "success" && (
                          <UserCheck className="w-4 h-4 text-emerald-600" />
                        )}
                        {activity.type === "warning" && (
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                        )}
                        {activity.type === "info" && (
                          <Settings className="w-4 h-4 text-blue-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-700 leading-relaxed">
                          <span className="font-semibold text-slate-900">
                            {activity.user}
                          </span>{" "}
                          {activity.action}{" "}
                          <span className="font-semibold text-slate-900">
                            {activity.target}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {activity.time}
                        </p>
                      </div>
                    </div>
                  ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Status */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-bold text-slate-800">
            System Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {systemStatus.map((status, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {status.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {status.responseTime || status.usage}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={`font-semibold text-[11px] ${getStatusColor(status.status)}`}
                >
                  {status.status}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
