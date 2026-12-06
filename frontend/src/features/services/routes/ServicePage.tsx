import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { ServiceDto } from "@/api/generated/models";
import {
  getListServicesQueryKey,
  useServicesRemove,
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
  const navigate = useNavigate();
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
  const removeMutation = useServicesRemove();
  const canConfirmBookings = Boolean(
    currentUser?.roles.some((role) => role === "STAFF" || role === "ADMIN"),
  );
  const isAdmin = currentUser?.roles.includes("ADMIN") ?? false;

  const handleDelete = async () => {
    if (!service || !window.confirm(
      `Xóa dịch vụ "${service.name}"? Thao tác này không thể hoàn tác. Dịch vụ đã có lịch đặt sẽ không thể xóa.`,
    )) {
      return;
    }

    try {
      await removeMutation.mutateAsync({ id: service.id });
      await queryClient.invalidateQueries({
        queryKey: getListServicesQueryKey(),
      });
      toast.success("Đã xóa dịch vụ.");
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          "Không thể xóa dịch vụ. Vui lòng thử lại.",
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
          onDelete={() => void handleDelete()}
          isDeleting={removeMutation.isPending}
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
