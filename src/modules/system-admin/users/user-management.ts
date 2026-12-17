/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useCallback, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";
import { queryClient } from "@/lib/query-client";
import { queryKeys } from "@/lib/query-keys";
import { clearCachedNavigation } from "@/services/navigation-service";

export const useUserManagement = () => {
  const { toast } = useToast();

  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [systemRoles, setSystemRoles] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [dialogLoading, setDialogLoading] = useState(false);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });

  const [filters, setFilters] = useState({
    search: "",
    role: "all",
    status: "all",
  });

  const paginationRef = useRef(pagination);
  const filtersRef = useRef(filters);
  paginationRef.current = pagination;
  filtersRef.current = filters;

  const usersFetched = useRef(false);
  const rolesFetched = useRef(false);
  const searchTimeout = useRef<any>(null);

  // Dialog states
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedRoleId, setSelectedRoleId] = useState("");

  /*
  ==============================
  FETCH USERS
  ==============================
  */

  const fetchUsers = useCallback(
    async (params?: {
      page?: number;
      limit?: number;
      search?: string;
      role?: string;
      status?: string;
    }) => {
      setLoading(true);

      try {
        const page = params?.page ?? paginationRef.current.page;
        const limit = params?.limit ?? paginationRef.current.limit;
        const search = params?.search ?? filtersRef.current.search;
        const role = params?.role ?? filtersRef.current.role;
        const status = params?.status ?? filtersRef.current.status;

        const query: any = { page, limit };

        if (search) query.search = search;
        if (role !== "all") query.role = role;
        if (status !== "all") query.isActive = status === "active";

        const response = await api.get("/user", { params: query });
        const usersData = Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response?.data?.users)
            ? response.data.users
            : [];

        const paginationData =
          response?.pagination || response?.data?.pagination || {};

        setUsers(usersData);

        setPagination({
          page: paginationData.page || page,
          limit: paginationData.limit || limit,
          total: paginationData.total ?? usersData.length,
          pages: paginationData.pages || 1,
        });
      } catch (error: any) {
        if (error?.status !== 429) {
          toast({
            title: "Error",
            description: error?.message || "Failed to fetch users",
            variant: "destructive",
          });
        }
      } finally {
        setLoading(false);
      }
    },
    [toast],
  );

  /*
  ==============================
  INITIAL USERS FETCH (ONCE)
  ==============================
  */

  useEffect(() => {
    if (usersFetched.current) return;

    usersFetched.current = true;
    fetchUsers({ page: 1, limit: 10 });
  }, [fetchUsers]);

  /*
  ==============================
  FETCH ROLES (ONCE)
  ==============================
  */

  useEffect(() => {
    if (rolesFetched.current) return;

    rolesFetched.current = true;

    const loadRoles = async () => {
      setRolesLoading(true);

      try {
        const response = await api.get("/role");
        const rolesList =
          response?.data?.roles ||
          response?.roles ||
          (Array.isArray(response?.data) ? response.data : []);
        setRoles(Array.isArray(rolesList) ? rolesList : []);
      } catch (error: any) {
        if (error?.status !== 429) {
          toast({
            title: "Error",
            description: error?.message || "Failed to fetch roles",
            variant: "destructive",
          });
        }
      } finally {
        setRolesLoading(false);
      }
    };

    loadRoles();
  }, [toast]);

  /*
  ==============================
  FETCH SYSTEM ROLE ENUMS (ONCE)
  ==============================
  */
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get<any>("/meta/security");
        const list = res?.data?.roles ?? res?.roles ?? [];
        setSystemRoles(Array.isArray(list) ? list : []);
      } catch {
        setSystemRoles([]);
      }
    })();
  }, []);

  /*
  ==============================
  SEARCH (DEBOUNCE)
  ==============================
  */

  const handleSearch = (value: string) => {
    setFilters((prev) => ({ ...prev, search: value }));

    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    searchTimeout.current = setTimeout(() => {
      fetchUsers({
        page: 1,
        search: value,
        role: filtersRef.current.role,
        status: filtersRef.current.status,
      });
    }, 400);
  };

  /*
  ==============================
  FILTERS
  ==============================
  */

  const handleRoleChange = (value: string) => {
    setFilters((prev) => ({ ...prev, role: value }));

    fetchUsers({
      page: 1,
      role: value,
      search: filtersRef.current.search,
      status: filtersRef.current.status,
    });
  };

  const handleStatusChange = (value: string) => {
    setFilters((prev) => ({ ...prev, status: value }));

    fetchUsers({
      page: 1,
      status: value,
      search: filtersRef.current.search,
      role: filtersRef.current.role,
    });
  };

  /*
  ==============================
  PAGINATION
  ==============================
  */

  const handlePageChange = (page: number) => {
    fetchUsers({
      page,
      search: filtersRef.current.search,
      role: filtersRef.current.role,
      status: filtersRef.current.status,
    });
  };

  const handleLimitChange = (limit: number) => {
    fetchUsers({
      page: 1,
      limit,
      search: filtersRef.current.search,
      role: filtersRef.current.role,
      status: filtersRef.current.status,
    });
  };

  /*
  ==============================
  CRUD ACTIONS
  ==============================
  */

  const handleCreateUser = () => {
    setSelectedUser(null);
    setIsUserDialogOpen(true);
  };

  const handleEditUser = (user: any) => {
    setSelectedUser(user);
    setIsUserDialogOpen(true);
  };

  const handleAssignRole = (user: any) => {
    setSelectedUser(user);
    const existingRoleId =
      user?.roles?.[0]?.roleId ||
      roles.find(
        (r: any) =>
          String(r.name || "").trim().toUpperCase().replace(/[\s-]+/g, "_") ===
          String(user?.role || "").trim().toUpperCase(),
      )?.id ||
      "";
    setSelectedRoleId(existingRoleId);
    setIsRoleDialogOpen(true);
  };

  const handleToggleStatus = async (user: any) => {
    try {
      await api.patch(`/user/${user.id}/toggle-status`);

      toast({
        title: "Success",
        description: `User ${user.isActive ? "deactivated" : "activated"} successfully`,
      });

      fetchUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to update status",
        variant: "destructive",
      });
    }
  };

  const handleDeleteClick = (user: any) => {
    setSelectedUser(user);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedUser) return;

    setDialogLoading(true);

    try {
      await api.delete(`/user/${selectedUser.id}`);

      toast({
        title: "Success",
        description: "User deleted successfully",
      });

      setIsDeleteDialogOpen(false);
      fetchUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to delete user",
        variant: "destructive",
      });
    } finally {
      setDialogLoading(false);
    }
  };

  const handleUserSubmit = async (values: any) => {
    setDialogLoading(true);

    try {
      const payload: Record<string, any> = {
        firstName: values.firstName?.trim(),
        lastName: values.lastName?.trim(),
        email: values.email?.trim(),
        phone: values.phone ? String(values.phone).trim() : "",
        role: values.role,
        isActive: values.isActive ?? true,
      };

      if (selectedUser) {
        await api.put(`/user/${selectedUser.id}`, payload);

        toast({
          title: "Success",
          description: "User updated successfully",
        });
      } else {
        if (!values.password) {
          toast({
            title: "Error",
            description: "Password is required",
            variant: "destructive",
          });
          return;
        }

        payload.password = values.password;
        await api.post("/user", payload);

        toast({
          title: "Success",
          description: "User created successfully",
        });
      }

      setIsUserDialogOpen(false);
      clearCachedNavigation();
      void queryClient.invalidateQueries({ queryKey: queryKeys.navigation.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
      fetchUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Operation failed",
        variant: "destructive",
      });
    } finally {
      setDialogLoading(false);
    }
  };

  const handleRoleAssign = async () => {
    if (!selectedUser || !selectedRoleId) return;

    setDialogLoading(true);

    try {
      await api.post(`/user/${selectedUser.id}/assign-role`, {
        roleId: selectedRoleId,
      });

      toast({
        title: "Success",
        description: "Role assigned successfully",
      });

      setIsRoleDialogOpen(false);
      clearCachedNavigation();
      void queryClient.invalidateQueries({ queryKey: queryKeys.navigation.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
      fetchUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to assign role",
        variant: "destructive",
      });
    } finally {
      setDialogLoading(false);
    }
  };

  const handleExportCsv = () => {
    if (!users.length) {
      toast({
        title: "Info",
        description: "No users available to export",
      });
      return;
    }

    const headers = ["First Name", "Last Name", "Email", "Phone", "Role", "Status"];
    const rows = users.map((u) => [
      u.firstName || "",
      u.lastName || "",
      u.email || "",
      u.phone || "",
      u.role || "",
      u.isActive ? "Active" : "Inactive",
    ]);

    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `users-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const refresh = () => fetchUsers();

  return {
    users,
    roles,
    systemRoles,
    loading,
    rolesLoading,
    dialogLoading,
    pagination,
    filters,
    selectedUser,
    selectedRoleId,

    isUserDialogOpen,
    isRoleDialogOpen,
    isDeleteDialogOpen,

    setIsUserDialogOpen,
    setIsRoleDialogOpen,
    setIsDeleteDialogOpen,
    setSelectedRoleId,

    handleSearch,
    handleRoleChange,
    handleStatusChange,
    handlePageChange,
    handleLimitChange,

    handleCreateUser,
    handleEditUser,
    handleAssignRole,
    handleToggleStatus,
    handleDeleteClick,
    handleDeleteConfirm,

    handleUserSubmit,
    handleRoleAssign,
    handleExportCsv,

    refresh,
  };
};
