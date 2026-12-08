import { Clock } from "lucide-react";
import { useNavigate } from "react-router";

import type {
  ServiceDto,
  CurrentUserDto,
} from "@/api/generated/models";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface ServiceCardProps {
  service: ServiceDto;
  currentUser?: CurrentUserDto;
}

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

export default function ServiceCard({
  service,
  currentUser,
}: ServiceCardProps) {
  const navigate = useNavigate();

  const isCustomer = currentUser?.roles.includes("CUSTOMER");
  const isAdmin = currentUser?.roles.includes("ADMIN");

  const isStaffOrAdmin = currentUser?.roles.some(
    (role) => role === "STAFF" || role === "ADMIN",
  );

  const handleBooking = () => {
    navigate(`/booking/${service.id}`, {
      state: { service },
    });
  };

  return (
    <Card className="group gap-0 overflow-hidden py-0 transition-all hover:-translate-y-1 hover:shadow-lg">
      <div className="aspect-[16/10] overflow-hidden bg-stone-100">
        {service.thumbnailUrl ? (
          <img
            src={service.thumbnailUrl}
            alt={service.name}
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-sm text-muted-foreground">
            Chưa có hình ảnh
          </div>
        )}
      </div>

      <CardContent className="space-y-4 p-4">
        <h3 className="line-clamp-2 min-h-12 font-semibold leading-6">
          {service.name}
        </h3>
        {isAdmin && !service.isActive && (
          <p className="text-xs font-medium text-stone-500">
            Đã vô hiệu hóa
          </p>
        )}

        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock className="size-4" />
          <span>{service.sessionMinutes} phút/lượt</span>
        </div>

        <div className="flex items-center justify-between gap-2 border-t pt-3">
          <div>
            <p className="text-xs text-muted-foreground">Giá mỗi lượt</p>
            <p className="text-lg font-bold text-amber-600">
              {vndFormatter.format(service.basePrice)}
            </p>
          </div>

          {isCustomer && (
            <Button
              size="sm"
              className="shrink-0"
              onClick={handleBooking}
            >
              Đặt lịch
            </Button>
          )}

          {isStaffOrAdmin && (
            <Button variant="outline" size="sm" className="shrink-0"
              onClick={() => {
                navigate(`/services/${service.id}`, {
                  state: { service },
                });
              }}
            >
              Chi tiết
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
