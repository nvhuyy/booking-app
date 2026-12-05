import { Link, useLocation, useParams } from "react-router";

import type { ServiceDto } from "@/api/generated/models";
import { useUsersMe } from "@/api/generated/endpoints/users/users";
import { Button } from "@/components/ui/button";
import ServiceDetail from "../components/ServiceDetail";
import ServiceBookingList from "../components/ServiceBookingList";

interface ServiceLocationState {
  service?: ServiceDto;
}

export default function ServicePage() {
  const { serviceId } = useParams();
  const location = useLocation();
  const state = location.state as ServiceLocationState | null;
  const service = state?.service;
  const hasService = Boolean(service && service.id === serviceId);
  const { data: currentUser } = useUsersMe({
    query: {
      retry: false,
    },
  });
  const canConfirmBookings = Boolean(
    currentUser?.roles.some((role) => role === "STAFF" || role === "ADMIN"),
  );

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
        <ServiceDetail service={service} />
      </aside>
    </div>
  );
}
