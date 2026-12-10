import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { ServiceDto } from "@/api/generated/models";
import {
  getListManagedServicesQueryKey,
  getListServicesQueryKey,
  useServicesDelete,
  useServicesSetActive,
} from "@/api/generated/endpoints/services/services";
import { useUsersMe } from "@/api/generated/endpoints/users/users";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { getUserFacingErrorMessage } from "@/lib/error-messages";
import ServiceDetail from "../components/ServiceDetail";
import ServiceBookingList from "../components/ServiceBookingList";
import ServiceFormDialog from "../components/ServiceFormDialog";

interface ServiceLocationState {
  service?: ServiceDto;
}

type ServiceConfirmation =
  | { type: "active"; isActive: boolean; serviceName: string }
  | { type: "delete"; serviceName: string };

export default function ServicePage() {
  const { serviceId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const state = location.state as ServiceLocationState | null;
  const routeService = state?.service;
  const [editedService, setEditedService] = useState<ServiceDto>();
  const service =
    editedService?.id === serviceId ? editedService : routeService;
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<ServiceConfirmation>();
  const hasService = Boolean(service && service.id === serviceId);
  const { data: currentUser } = useUsersMe({
    query: {
      retry: false,
    },
  });
  const setActiveMutation = useServicesSetActive();
  const deleteMutation = useServicesDelete();
  const canConfirmBookings = Boolean(
    currentUser?.roles.some((role) => role === "STAFF" || role === "ADMIN"),
  );
  const isAdmin = currentUser?.roles.includes("ADMIN") ?? false;

  const handleToggleActive = () => {
    if (!service) return;

    setConfirmation({
      type: "active",
      isActive: !service.isActive,
      serviceName: service.name,
    });
  };

  const confirmToggleActive = async (isActive: boolean) => {
    if (!service) return;
    try {
      const updatedService = await setActiveMutation.mutateAsync({
        id: service.id,
        data: { isActive },
      });
      setEditedService(updatedService);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: getListServicesQueryKey(),
        }),
        queryClient.invalidateQueries({
          queryKey: getListManagedServicesQueryKey(),
        }),
      ]);
      toast.success(
        isActive ? "Đã kích hoạt dịch vụ." : "Đã khóa dịch vụ.",
      );
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          "Không thể cập nhật trạng thái dịch vụ.",
        ),
      );
    }
  };

  const handleDelete = () => {
    if (!service) return;

    setConfirmation({ type: "delete", serviceName: service.name });
  };

  const confirmDelete = async () => {
    if (!service) return;
    try {
      await deleteMutation.mutateAsync({ id: service.id });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: getListServicesQueryKey(),
        }),
        queryClient.invalidateQueries({
          queryKey: getListManagedServicesQueryKey(),
        }),
      ]);
      toast.success("Đã xóa dịch vụ.");
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(error, "Không thể xóa dịch vụ."),
      );
    }
  };

  if (!hasService || !service || !serviceId) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-bold">
          Không tìm thấy thông tin dịch vụ
        </h1>
        <p className="text-muted-foreground">
          Vui lòng quay lại danh sách dịch vụ và chọn dịch vụ cần xem.
        </p>
        <Button asChild>
          <Link to="/">Quay lại danh sách dịch vụ</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
      <ServiceBookingList
        serviceId={serviceId}
        canConfirmBookings={canConfirmBookings}
      />
      <aside className="lg:sticky lg:top-20">
        <ServiceDetail
          service={service}
          isAdmin={isAdmin}
          onEdit={() => setIsEditDialogOpen(true)}
          onToggleActive={() => void handleToggleActive()}
          isTogglingActive={setActiveMutation.isPending}
          onDelete={() => void handleDelete()}
          isDeleting={deleteMutation.isPending}
        />
      </aside>
      <ServiceFormDialog
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        service={service}
        onSaved={setEditedService}
      />
      <ConfirmDialog
        open={confirmation !== undefined}
        onOpenChange={(open) => {
          if (!open) setConfirmation(undefined);
        }}
        title={
          confirmation?.type === "delete"
            ? "Xóa dịch vụ?"
            : confirmation?.type === "active" && confirmation.isActive
              ? "Kích hoạt dịch vụ?"
              : "Tạm khóa dịch vụ?"
        }
        description={
          confirmation?.type === "delete"
            ? `Xóa vĩnh viễn dịch vụ "${confirmation.serviceName}"? Không thể hoàn tác. Nếu dịch vụ còn lịch đặt liên quan, thao tác sẽ bị từ chối để bảo toàn lịch sử.`
            : confirmation?.type === "active" && confirmation.isActive
              ? `Bạn có chắc chắn muốn kích hoạt dịch vụ "${confirmation?.serviceName}"?`
              : `Bạn có chắc chắn muốn tạm khóa dịch vụ "${confirmation?.serviceName}"?`
        }
        confirmLabel={
          confirmation?.type === "delete"
            ? "Xóa"
            : confirmation?.type === "active" && confirmation.isActive
              ? "Kích hoạt"
              : "Tạm khóa"
        }
        confirmVariant={
          confirmation?.type === "delete" ||
          (confirmation?.type === "active" && !confirmation.isActive)
            ? "destructive"
            : "default"
        }
        isPending={
          confirmation?.type === "delete"
            ? deleteMutation.isPending
            : confirmation?.type === "active" && setActiveMutation.isPending
        }
        onConfirm={() => {
          const action = confirmation;
          setConfirmation(undefined);
          if (action?.type === "delete") {
            void confirmDelete();
          } else if (action?.type === "active") {
            void confirmToggleActive(action.isActive);
          }
        }}
      />
    </div>
  );
}
