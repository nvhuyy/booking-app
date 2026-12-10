import { Clock, Pencil, Power, Trash2, Users } from "lucide-react";

import type { ServiceDto } from "@/api/generated/models";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

interface ServiceDetailProps {
  service: ServiceDto;
  isAdmin?: boolean;
  onEdit?: () => void;
  onToggleActive?: () => void;
  isTogglingActive?: boolean;
  onDelete?: () => void;
  isDeleting?: boolean;
}

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

export default function ServiceDetail({
  service,
  isAdmin,
  onEdit,
  onToggleActive,
  isTogglingActive = false,
  onDelete,
  isDeleting = false,
}: ServiceDetailProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Thông tin dịch vụ
        </h1>
        {isAdmin && (
          <div className="flex gap-2">
            {onEdit && (
              <Button variant="outline" onClick={onEdit}>
                <Pencil className="size-4" />
                Sửa dịch vụ
              </Button>
            )}
            {onToggleActive && (
              <Button
                variant={service.isActive ? "destructive" : "outline"}
                onClick={onToggleActive}
                disabled={isTogglingActive}
              >
                <Power className="size-4" />
                {isTogglingActive
                  ? "Đang cập nhật..."
                  : service.isActive
                    ? "Tạm khóa"
                    : "Kích hoạt"}
              </Button>
            )}
            {onDelete && (
              <Button
                variant="destructive"
                onClick={onDelete}
                disabled={isDeleting}
              >
                <Trash2 className="size-4" />
                {isDeleting ? "Đang xóa..." : "Xóa"}
              </Button>
            )}
          </div>
        )}
      </div>
      {isAdmin && (
        <p
          className={
            service.isActive
              ? "text-sm font-medium text-emerald-700"
              : "text-sm font-medium text-stone-600"
          }
        >
          {service.isActive ? "Hoạt động" : "Đã khóa"}
        </p>
      )}

      <Card className="overflow-hidden gap-0 py-0">
        <div className="aspect-[16/9] overflow-hidden bg-stone-100">
          {service.thumbnailUrl ? (
            <img
              src={service.thumbnailUrl}
              alt={service.name}
              className="size-full object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              Chưa có hình ảnh
            </div>
          )}
        </div>

        <CardContent className="space-y-5 p-6">
          <div>
            <h2 className="text-2xl font-bold">{service.name}</h2>

            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted-foreground">
              {service.description || "Chưa có mô tả cho dịch vụ này."}
            </p>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="size-4" />
                Thời lượng
              </div>

              <p className="font-semibold">
                {service.sessionMinutes} phút
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="size-4" />
                Sức chứa
              </div>

              <p className="font-semibold">
                {service.capacity} người
              </p>
            </div>
          </div>

          <Separator />

          <div className="rounded-lg bg-amber-50 p-4 dark:bg-amber-950/30">
            <p className="text-sm text-muted-foreground">
              Giá mỗi người
            </p>

            <p className="mt-1 text-2xl font-bold text-amber-600">
              {vndFormatter.format(service.basePrice)}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
