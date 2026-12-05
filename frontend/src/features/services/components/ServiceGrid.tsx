
import { LoaderCircle } from "lucide-react";
import type { ServiceDto } from "@/api/generated/models";
import { useUsersMe } from "@/api/generated/endpoints";
import ServiceCard from "./ServiceCard";

interface ServiceGridProps {
  services: ServiceDto[];
  isLoading: boolean;
  isError: boolean;
  isFetching?: boolean;
}

export default function ServiceGrid({
  services,
  isLoading,
  isError,
  isFetching = false,
}: ServiceGridProps) {
  const { data: currentUser } = useUsersMe({
    query: {
      retry: false,
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="animate-pulse overflow-hidden rounded-xl border bg-white"
          >
            <div className="aspect-[16/10] bg-stone-200" />
            <div className="space-y-3 p-4">
              <div className="h-5 w-3/4 rounded bg-stone-200" />
              <div className="h-4 w-1/2 rounded bg-stone-200" />
              <div className="h-6 w-2/3 rounded bg-stone-200" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">
        <p className="font-medium text-red-600">
          Không thể tải danh sách dịch vụ.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Vui lòng thử lại sau.
        </p>
      </div>
    );
  }

  if (services.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-12 text-center">
        <p className="font-medium">
          Không tìm thấy dịch vụ phù hợp.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Hãy thử thay đổi điều kiện tìm kiếm.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      {isFetching && (
        <div className="absolute inset-0 z-10 flex justify-center bg-white/40 pt-20">
          <LoaderCircle className="size-8 animate-spin text-amber-600" />
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <ServiceCard
            key={service.id}
            service={service}
            currentUser={currentUser}
          />
        ))}
      </div>
    </div>
  );
}
