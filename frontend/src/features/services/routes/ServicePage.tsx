import { useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { ServiceDto } from "@/api/generated/models";
import {
  getListManagedServicesQueryKey,
  getListServicesQueryKey,
  useServicesSetActive,
} from "@/api/generated/endpoints/services/services";
import { useUsersMe } from "@/api/generated/endpoints/users/users";
import { Button } from "@/components/ui/button";
import { getUserFacingErrorMessage } from "@/lib/error-messages";
import ServiceDetail from "../components/ServiceDetail";
import ServiceBookingList from "../components/ServiceBookingList";
import ServiceFormDialog from "../components/ServiceFormDialog";

interface ServiceLocationState {
  service?: ServiceDto;
}

export default function ServicePage() {
  const { serviceId } = useParams();
  const location = useLocation();
  const queryClient = useQueryClient();
  const state = location.state as ServiceLocationState | null;
  const routeService = state?.service;
  const [editedService, setEditedService] = useState<ServiceDto>();
  const service =
    editedService?.id === serviceId ? editedService : routeService;
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const hasService = Boolean(service && service.id === serviceId);
  const { data: currentUser } = useUsersMe({
    query: {
      retry: false,
    },
  });
  const setActiveMutation = useServicesSetActive();
  const canConfirmBookings = Boolean(
    currentUser?.roles.some((role) => role === "STAFF" || role === "ADMIN"),
  );
  const isAdmin = currentUser?.roles.includes("ADMIN") ?? false;

  const handleToggleActive = async () => {
    if (!service) return;

    const isActive = !service.isActive;
    const action = isActive ? "kích hoạt" : "vô hiệu hóa";
    if (!window.confirm(`Bạn có chắc chắn muốn ${action} dịch vụ "${service.name}"?`)) {
      return;
    }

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
        isActive ? "Đã kích hoạt dịch vụ." : "Đã vô hiệu hóa dịch vụ.",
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
        />
      </aside>
      <ServiceFormDialog
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        service={service}
        onSaved={setEditedService}
      />
    </div>
  );
}
