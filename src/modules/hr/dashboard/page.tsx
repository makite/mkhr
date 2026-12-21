import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  FileSpreadsheet,
  Users,
  UserPlus,
  Calendar,
  TrendingUp,
  Briefcase,
  GraduationCap,
  Clock,
  CheckCircle,
  AlertTriangle,
  FileText,
  Building,
  ArrowUpRight,
} from "lucide-react";
import { useNavigate } from "react-router";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useCompanyBranding } from "@/services/company-branding";
import { Skeleton } from "@/components/ui/skeleton";

export default function HRDashboard() {
  const navigate = useNavigate();
  const branding = useCompanyBranding();
  const { loading, stats, activities, departments, upcomingEvents } =
    useDashboardData("hr");

  const quickActions = [
    {
      title: "Data Import Hub",
      description: "Bulk import employees and lifecycle actions via Excel",
      icon: FileSpreadsheet,
      action: () => navigate("/hr/import"),
      color: "bg-emerald-600",
    },
    {
      title: "Add Employee",
      description: "Register a new employee record",
      icon: UserPlus,
      action: () => navigate("/hr/employees/new"),
      color: "bg-blue-600",
    },
    {
      title: "HR Approvals",
      description: "Review and approve HR lifecycle actions",
      icon: Calendar,
      action: () => navigate("/hr/actions-approval"),
      color: "bg-teal-600",
    },
    {
      title: "Employee Directory",
      description: "View and manage all employees",
      icon: Users,
      action: () => navigate("/hr/employees"),
      color: "bg-violet-600",
    },
    {
      title: "HR Reports",
      description: "Headcount, turnover, and audit reports",
      icon: FileText,
      action: () => navigate("/hr/reports"),
      color: "bg-amber-600",
    },
  ];

  const hrStats = [
    {
      title: "Total Employees",
      value: stats.totalEmployees.toLocaleString(),
      change: "+5.2%",
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-500/10 ring-1 ring-blue-500/20",
    },
    {
      title: "New Hires",
      value: stats.newHires.toString(),
      change: "+8",
      icon: UserPlus,
      color: "text-emerald-600",
      bgColor: "bg-emerald-500/10 ring-1 ring-emerald-500/20",
    },
    {
      title: "Open Positions",
      value: stats.openPositions.toString(),
      change: "-3",
      icon: Briefcase,
      color: "text-amber-600",
      bgColor: "bg-amber-500/10 ring-1 ring-amber-500/20",
    },
    {
      title: "Training Programs",
      value: stats.trainingPrograms.toString(),
      change: "+2",
      icon: GraduationCap,
      color: "text-violet-600",
      bgColor: "bg-violet-500/10 ring-1 ring-violet-500/20",
    },
  ];

  const getEventIcon = (type: string) => {
    switch (type) {
      case "review":
        return FileText;
      case "training":
        return GraduationCap;
      case "meeting":
        return Users;
      default:
        return Calendar;
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "success":
        return CheckCircle;
      case "warning":
        return Clock;
      case "alert":
        return AlertTriangle;
      default:
        return FileText;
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
              <Users className="w-3.5 h-3.5 text-emerald-300" />
              <span>{branding.companyName} · Human Resources</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              HR Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-white/80 max-w-xl">
              Manage workforce records, onboarding, maker-checker approvals, and department analytics.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate("/hr/reports")}
              className="bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-xs cursor-pointer"
            >
              <FileText className="w-4 h-4 mr-1.5" />
              Generate Report
            </Button>
            <Button
              size="sm"
              onClick={() => navigate("/hr/employees/new")}
              className="bg-white text-slate-900 hover:bg-white/90 font-semibold shadow-xs cursor-pointer"
            >
              <UserPlus className="w-4 h-4 mr-1.5" />
              Add Employee
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {hrStats.map((stat, index) => (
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
                    <span className="text-slate-400 font-normal">this month</span>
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
                : activities.map((activity) => {
                    const Icon = getActivityIcon(activity.type);
                    return (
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
                                : activity.type === "alert"
                                  ? "bg-rose-500/10"
                                  : "bg-blue-500/10"
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 ${
                              activity.type === "success"
                                ? "text-emerald-600"
                                : activity.type === "warning"
                                  ? "text-amber-600"
                                  : activity.type === "alert"
                                    ? "text-rose-600"
                                    : "text-blue-600"
                            }`}
                          />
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
                    );
                  })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Events */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-bold text-slate-800">
            Upcoming Events
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {loading
              ? Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="border rounded-xl p-4">
                    <Skeleton className="h-5 w-5 mb-2" />
                    <Skeleton className="h-4 w-full mb-1" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                ))
              : upcomingEvents.map((event) => {
                  const EventIcon = getEventIcon(event.type);
                  return (
                    <div
                      key={event.id}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <EventIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-800 truncate">
                            {event.title}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {event.date}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {event.participants}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
          </div>
        </CardContent>
      </Card>

      {/* Department Overview */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-bold text-slate-800">
            Department Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {loading
              ? Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="border rounded-xl p-4">
                    <Skeleton className="h-5 w-5 mb-2" />
                    <Skeleton className="h-8 w-16 mb-1" />
                    <Skeleton className="h-3 w-12" />
                  </div>
                ))
              : departments.map((dept, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 hover:bg-white hover:border-primary/25 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500 truncate">
                          {dept.name}
                        </p>
                        <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                          {dept.count}
                        </p>
                        <p className="text-xs font-semibold text-emerald-600 mt-0.5">
                          {dept.growth}
                        </p>
                      </div>
                      <div className="h-10 w-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center shrink-0">
                        <Building className="w-5 h-5" />
                      </div>
                    </div>
                  </div>
                ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
