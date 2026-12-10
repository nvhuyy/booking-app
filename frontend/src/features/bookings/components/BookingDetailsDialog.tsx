import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  getBookingsFindByServiceQueryKey,
  useBookingsCancel,
  useBookingsConfirmByStaff,
} from "@/api/generated/endpoints/bookings/bookings";
import type { BookingResponseDto } from "@/api/generated/models";

import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getUserFacingErrorMessage } from "@/lib/error-messages";

import {
  formatBookingCurrency,
  formatBookingDateTime,
  getBookingStatusLabel,
} from "../utils/booking-formatters";

interface BookingDetailsDialogProps {
  booking: BookingResponseDto;
  serviceId: string;
  canConfirm: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CONFIRM_FORM_ID = "booking-confirm-form";

export default function BookingDetailsDialog({
  booking,
  serviceId,
  canConfirm,
  open,
  onOpenChange,
}: BookingDetailsDialogProps) {
  const queryClient = useQueryClient();
  const confirmMutation = useBookingsConfirmByStaff();
  const cancelMutation = useBookingsCancel();

  const [transactionId, setTransactionId] = useState("");
  const [amount, setAmount] = useState(String(booking.priceAtBooking));
  const [isCancelConfirmationOpen, setIsCancelConfirmationOpen] = useState(false);

  const canSubmit = canConfirm && booking.status === "PENDING_PAYMENT";
  const canCancel =
    canConfirm &&
    (booking.status === "PENDING_PAYMENT" || booking.status === "CONFIRMED");

  const details: [string, string][] = [
    ["Khách hàng", booking.customer?.email ?? booking.customerId],
    ["Thời gian đặt", formatBookingDateTime(booking.createdAt).toLocaleString()],
    ["Hạn thanh toán", booking.expiresAt ? formatBookingDateTime(booking.expiresAt) : "---"],
    ["Bắt đầu", formatBookingDateTime(booking.startTime)],
    ["Kết thúc", formatBookingDateTime(booking.endTime)],
    ["Số người", `${booking.numBookingSlot} người`],
    ["Thời lượng", `${booking.sessionMinutesAtBooking} phút`],
    ["Tổng giá", formatBookingCurrency(booking.priceAtBooking)],
    ["Mã giao dịch", booking.paymentTransactionId ?? "---"],
    // ["Xác nhận bởi", `${booking.paymentConfirmationSource ?? "-"} - ${booking.confirmedByStaffId ?? "-"}`],
    ["Ghi chú", booking.note?.trim() || "---"],
    ["Trạng thái", getBookingStatusLabel(booking.status)]
  ];

  const handleConfirm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const id = transactionId.trim();
    const paymentAmount = Number(amount);

    if (!id || id.length > 100) {
      toast.error("Mã giao dịch phải có từ 1 đến 100 ký tự.");
      return;
    }

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      toast.error("Vui lòng nhập số tiền thanh toán hợp lệ.");
      return;
    }

    if (paymentAmount !== booking.priceAtBooking) {
      toast.error(
        `Số tiền thanh toán phải đúng ${formatBookingCurrency(booking.priceAtBooking)}.`,
      );
      return;
    }

    try {
      await confirmMutation.mutateAsync({
        id: booking.id,
        data: {
          transactionId: id,
          amount: paymentAmount,
        },
      });

      await queryClient.invalidateQueries({
        queryKey: getBookingsFindByServiceQueryKey(serviceId),
      });

      toast.success("Đã duyệt booking thành công.");
      onOpenChange(false);
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          "Không thể duyệt booking. Vui lòng thử lại.",
        ),
      );
    }
  };

  const handleCancel = async () => {
    try {
      await cancelMutation.mutateAsync({ id: booking.id });

      await queryClient.invalidateQueries({
        queryKey: getBookingsFindByServiceQueryKey(serviceId),
      });

      toast.success("Đã hủy booking thành công.");
      onOpenChange(false);
    } catch (error) {
      toast.error(
        getUserFacingErrorMessage(
          error,
          "Không thể hủy booking. Vui lòng thử lại.",
        ),
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85dvh] w-[calc(100%-1.5rem)] max-w-md flex-col gap-y-1 overflow-hidden py-3">
        {/* Header */}
        <DialogHeader className="shrink-1">
          <DialogTitle className="text-base">Chi tiết đơn đặt lịch</DialogTitle>
        </DialogHeader>

        {/* Content */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-4">
          {/* Booking information */}
          <dl className="divide-y rounded-lg border py-1">
            {details.map(([label, value]) => (
              <div
                key={label}
                className="flex items-start justify-between gap-8 px-3 py-1 text-sm"
              >
                <dt className="shrink-0 text-muted-foreground">{label}</dt>
                <dd className="min-w-0 break-words text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          {/* Payment confirmation */}
          {canSubmit && (
            <section className="space-y-3 space-x-2">
              <div>
                <h3 className="text-sm font-semibold">Xác nhận đã thanh toán</h3>
              </div>

              <form
                id={CONFIRM_FORM_ID}
                onSubmit={handleConfirm}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <div className="space-y-2">
                  <Label htmlFor="booking-transaction-id" className="text-xs">
                    Mã giao dịch
                  </Label>
                  <Input
                    id="booking-transaction-id"
                    className="h-9"
                    value={transactionId}
                    onChange={(event) => setTransactionId(event.target.value)}
                    placeholder="Nhập mã giao dịch"
                    maxLength={100}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="booking-payment-amount" className="text-xs">
                    Số tiền thực nhận (VND)
                  </Label>
                  <Input
                    id="booking-payment-amount"
                    className="h-9"
                    type="number"
                    min={1}
                    step={1}
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    required
                  />
                </div>
              </form>

              <Button
                type="submit"
                form={CONFIRM_FORM_ID}
                size="sm"
                disabled={confirmMutation.isPending}
              >
                {confirmMutation.isPending ? "Đang duyệt..." : "Duyệt"}
              </Button>

              {canCancel && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setIsCancelConfirmationOpen(true)}
                  disabled={cancelMutation.isPending}
                >
                  {cancelMutation.isPending ? "Đang hủy..." : "Hủy lịch"}
                </Button>
              )}
            </section>
          )}
        </div>
      </DialogContent>
      <ConfirmDialog
        open={isCancelConfirmationOpen}
        onOpenChange={setIsCancelConfirmationOpen}
        title="Hủy lịch đặt?"
        description="Bạn có chắc chắn muốn hủy booking này?"
        confirmLabel="Hủy lịch"
        confirmVariant="destructive"
        isPending={cancelMutation.isPending}
        onConfirm={() => {
          setIsCancelConfirmationOpen(false);
          void handleCancel();
        }}
      />
    </Dialog>
  );
}