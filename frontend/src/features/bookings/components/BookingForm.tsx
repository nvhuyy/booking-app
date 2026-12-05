import { useState } from "react";
import { Loader2, CalendarDays, Clock, CheckCircle2, Info } from "lucide-react";
import { toast } from "sonner";

import type { CreateBookingDto, ServiceDto } from "@/api/generated/models";

import { useBookingsCreate } from "@/api/generated/endpoints/bookings/bookings";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface BookingFormProps {
  service: ServiceDto;
}

function getLocalDateTime() {
  const now = new Date();
  now.setMinutes(now.getMinutes() + 1);

  const offset = now.getTimezoneOffset() * 60000;

  return new Date(now.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

export default function BookingForm({ service }: BookingFormProps) {
  // const navigate = useNavigate();

  const [startTime, setStartTime] = useState("");
  const [numBookingSlot, setNumBookingSlot] = useState(1);
  const [note, setNote] = useState("");

  const createBookingMutation = useBookingsCreate();

  const totalPrice = service.basePrice * numBookingSlot;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!startTime) {
      toast.error("Vui lòng chọn thời gian đặt lịch.");
      return;
    }

    const selectedDate = new Date(startTime);

    if (Number.isNaN(selectedDate.getTime()) || selectedDate <= new Date()) {
      toast.error("Thời gian đặt lịch phải ở trong tương lai.");
      return;
    }

    if (
      numBookingSlot < 1 ||
      numBookingSlot > 100 ||
      numBookingSlot > service.capacity
    ) {
      toast.error(
        `Số lượt đặt phải từ 1 đến ${Math.min(100, service.capacity)}.`,
      );
      return;
    }

    const payload: CreateBookingDto = {
      serviceId: service.id,
      startTime: selectedDate.toISOString(),
      numBookingSlot,
      note: note.trim() || undefined,
    };

    try {
      await createBookingMutation.mutateAsync({
        data: payload,
      });

      setStartTime("");
      setNumBookingSlot(1);
      setNote("");

      toast.success("Đặt lịch thành công! Vui lòng thanh toán trong 15 phút.");

      // Điều hướng về danh sách dịch vụ bằng React Router (không reload trang).
      // navigate("/");
    } catch (error) {
      const apiMessage =
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response &&
        error.response.data &&
        typeof error.response.data === "object" &&
        "message" in error.response.data &&
        typeof error.response.data.message === "string"
          ? error.response.data.message
          : "Không thể tạo lịch đặt. Vui lòng kiểm tra lại thông tin và thử lại.";

      toast.error(apiMessage);
    }
  };

  return (
    <Card className="h-fit">
      <CardHeader className="space-y-2">
        <CardTitle className="flex items-center gap-3 text-2xl font-semibold">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
            <CalendarDays className="size-6" />
          </div>
          <span>Đặt lịch</span>
        </CardTitle>

        <p className="text-sm text-muted-foreground">
          Điền thông tin bên dưới để tiến hành đặt lịch.
        </p>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Booking date */}
          <div className="space-y-2">
            <Label htmlFor="startTime">
              Thời gian bắt đầu
              <span className="ml-1 text-destructive">*</span>
            </Label>

            <div className="relative">
              <Clock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                id="startTime"
                type="datetime-local"
                min={getLocalDateTime()}
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                className="pl-10"
                required
              />
            </div>
          </div>

          {/* Number of slots */}
          <div className="space-y-2">
            <Label htmlFor="numBookingSlot">
              Số lượt đặt
              <span className="ml-1 text-destructive">*</span>
            </Label>

            <Input
              id="numBookingSlot"
              type="number"
              min={1}
              max={Math.min(100, service.capacity)}
              value={numBookingSlot}
              onChange={(event) => {
                const value = Number(event.target.value);

                setNumBookingSlot(
                  Number.isNaN(value) ? 1 : value,
                );
              }}
              required
            />

            <p className="text-xs text-muted-foreground">
              Tối đa {Math.min(100, service.capacity)} lượt.
            </p>
          </div>

          {/* Note */}
          <div className="space-y-2">
            <Label htmlFor="note">Ghi chú</Label>

            <Textarea
              id="note"
              placeholder="Nhập yêu cầu hoặc ghi chú nếu có..."
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={1000}
              rows={4}
            />

            <p className="text-right text-xs text-muted-foreground">
              {note.length}/1000
            </p>
          </div>

          {/* Price summary */}
          <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Giá mỗi lượt
              </span>

              <span>{vndFormatter.format(service.basePrice)}</span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Số lượt
              </span>

              <span>× {numBookingSlot}</span>
            </div>

            <div className="border-t pt-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Tổng cộng</span>

                <span className="text-xl font-bold text-amber-600">
                  {vndFormatter.format(totalPrice)}
                </span>
              </div>
            </div>
          </div>

          {/* Submit */}
          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={createBookingMutation.isPending}
          >
            {createBookingMutation.isPending ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Đang xử lý...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 size-4" />
                Xác nhận
              </>
            )}
          </Button>

          <div className="flex items-start gap-2 text-sm text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" />

            <p>
              Sau khi đặt lịch, bạn cần hoàn tất thanh toán trong
              thời gian 15 phút để giữ chỗ.
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
