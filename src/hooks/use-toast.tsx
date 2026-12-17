// hooks/use-toast.tsx
import { toast as sonnerToast } from "sonner";

interface ToastProps {
  id?: string;
  title?: string;
  description?: string;
  variant?: "default" | "destructive" | "success";
}

function resolveDedupeId(title?: string, description?: string, explicitId?: string) {
  if (explicitId) return explicitId;
  const text = `${title || ""} ${description || ""}`.toLowerCase();
  if (text.includes("insufficient permission") || text.includes("access denied")) {
    return "permission-denied";
  }
  if (text.includes("session expired") || text.includes("session out")) {
    return "session-expired";
  }
  return undefined;
}

export function useToast() {
  const toast = ({ id, title, description, variant }: ToastProps) => {
    const toastId = resolveDedupeId(title, description, id);

    if (variant === "destructive") {
      return sonnerToast.error(title || "Error", {
        id: toastId,
        description,
      });
    }

    if (variant === "success") {
      return sonnerToast.success(title || "Success", {
        id: toastId,
        description,
      });
    }

    return sonnerToast(title || "Notification", {
      id: toastId,
      description,
    });
  };

  return { toast };
}
