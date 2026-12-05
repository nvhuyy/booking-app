import { Link, useLocation, useParams } from "react-router";

import type { ServiceDto } from "@/api/generated/models";

import BookingForm from "../components/BookingForm";

import { Button } from "@/components/ui/button";
import ServiceDetail from "@/features/services/components/ServiceDetail";

interface BookingLocationState {
  service?: ServiceDto;
}

export default function BookingPage() {
  const { serviceId } = useParams();

  const location = useLocation();

  const state = location.state as BookingLocationState | null;

  const service = state?.service;

  if (!service || service.id !== serviceId) {
    return (
      <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4">
        <h1 className="text-2xl font-bold">
          Không tìm thấy thông tin dịch vụ
        </h1>

        <p className="text-muted-foreground">
          Vui lòng quay lại danh sách dịch vụ và chọn dịch vụ cần đặt.
        </p>

        <Button asChild>
          <Link to="/">Quay lại danh sách dịch vụ</Link>
        </Button>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6 md:px-6 lg:py-7">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Left: Service information */}
          <section>
            <ServiceDetail service={service} />
          </section>

          {/* Right: Booking form */}
          <section className="lg:sticky lg:top-8">
            <BookingForm service={service} />
          </section>
        </div>
      </div>
    </main>
  );
}
