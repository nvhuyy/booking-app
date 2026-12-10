import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  getListManagedServicesQueryKey,
  getListServicesQueryKey,
  useServicesCreate,
  useServicesUpdate,
} from "@/api/generated/endpoints/services/services";
import type { ServiceDto } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getUserFacingErrorMessage } from "@/lib/error-messages";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  service?: ServiceDto;
  onSaved?: (service: ServiceDto) => void;
};

type ServiceFormValues = {
  name: string;
  basePrice: string;
  sessionMinutes: string;
  capacity: string;
  thumbnailUrl: string;
  description: string;
};

const emptyValues: ServiceFormValues = {
  name: "",
  basePrice: "0",
  sessionMinutes: "30",
  capacity: "1",
  thumbnailUrl: "",
  description: "",
};

function getFormValues(service?: ServiceDto): ServiceFormValues {
  if (!service) return { ...emptyValues };

  return {
    name: service.name,
    basePrice: String(service.basePrice),
    sessionMinutes: String(service.sessionMinutes),
    capacity: String(service.capacity),
    thumbnailUrl: service.thumbnailUrl ?? "",
    description: service.description ?? "",
  };
}

function ServiceFormContent({
  onClose,
  service,
  onSaved,
}: Omit<Props, "isOpen">) {
  const [values, setValues] = useState(() => getFormValues(service));
  const createMutation = useServicesCreate();
  const updateMutation = useServicesUpdate();
  const queryClient = useQueryClient();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const data = {
      name: values.name.trim(),
      basePrice: Number(values.basePrice),
      sessionMinutes: Number(values.sessionMinutes),
      capacity: Number(values.capacity),
      thumbnailUrl: values.thumbnailUrl.trim() || null,
      description: values.description.trim() || null,
    };

    try {
      const savedService = service
        ? await updateMutation.mutateAsync({
            id: service.id,
            data,
          })
        : await createMutation.mutateAsync({ data });

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: getListServicesQueryKey(),
        }),
        queryClient.invalidateQueries({
          queryKey: getListManagedServicesQueryKey(),
        }),
      ]);
      onSaved?.(savedService);
      toast.success(service ? "Đã cập nhật dịch vụ." : "Đã thêm dịch vụ.");
      onClose();
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          service
            ? "Không thể cập nhật dịch vụ. Vui lòng thử lại."
            : "Không thể thêm dịch vụ. Vui lòng thử lại.",
        ),
      );
    }
  };

  const updateValue = (field: keyof ServiceFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{service ? "Sửa dịch vụ" : "Thêm dịch vụ"}</DialogTitle>
      </DialogHeader>

      <form
        className="space-y-4"
        onSubmit={(event) => void handleSubmit(event)}
      >
        <div className="space-y-1.5">
          <Label htmlFor="service-name">Tên dịch vụ</Label>
          <Input
            id="service-name"
            value={values.name}
            onChange={(event) => updateValue("name", event.target.value)}
            maxLength={200}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="service-base-price">Giá mỗi người (VND)</Label>
            <Input
              id="service-base-price"
              type="number"
              min={0}
              step={1}
              value={values.basePrice}
              onChange={(event) =>
                updateValue("basePrice", event.target.value)
              }
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="service-session-minutes">Thời lượng (phút)</Label>
            <Input
              id="service-session-minutes"
              type="number"
              min={1}
              step={1}
              value={values.sessionMinutes}
              onChange={(event) =>
                updateValue("sessionMinutes", event.target.value)
              }
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="service-capacity">Sức chứa (người)</Label>
            <Input
              id="service-capacity"
              type="number"
              min={1}
              step={1}
              value={values.capacity}
              onChange={(event) =>
                updateValue("capacity", event.target.value)
              }
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="service-thumbnail-url">Đường dẫn hình ảnh</Label>
          <Input
            id="service-thumbnail-url"
            type="url"
            value={values.thumbnailUrl}
            onChange={(event) =>
              updateValue("thumbnailUrl", event.target.value)
            }
            maxLength={500}
            placeholder="https://example.com/image.jpg"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="service-description">Mô tả</Label>
          <Textarea
            id="service-description"
            rows={4}
            value={values.description}
            onChange={(event) =>
              updateValue("description", event.target.value)
            }
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Hủy
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Đang lưu..."
              : service
                ? "Lưu thay đổi"
                : "Thêm dịch vụ"}
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}

export default function ServiceFormDialog({
  isOpen,
  onClose,
  service,
  onSaved,
}: Props) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {isOpen && (
        <ServiceFormContent
          key={service?.id ?? "new"}
          onClose={onClose}
          service={service}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}
