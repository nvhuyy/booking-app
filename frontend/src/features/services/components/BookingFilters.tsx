import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BOOKING_STATUS_OPTIONS,
  type BookingFilters,
} from "../utils/booking-filters";

interface BookingFiltersProps {
  values: BookingFilters;
  onChange: (values: BookingFilters) => void;
  onApply: () => void;
  onReset: () => void;
}

export default function BookingFiltersPanel({
  values,
  onChange,
  onApply,
  onReset,
}: BookingFiltersProps) {
  return (
    <form
      className="rounded-xl border bg-white px-4 py-2 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="booking-status">
            Trạng thái
          </label>
          <Select
            value={values.status}
            onValueChange={(value) => {
              const status =
                value === "ALL"
                  ? "ALL"
                  : BOOKING_STATUS_OPTIONS.find(
                      (option) => option.value === value,
                    )?.value;

              if (status) {
                onChange({ ...values, status });
              }
            }}
          >
            <SelectTrigger id="booking-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả</SelectItem>
              {BOOKING_STATUS_OPTIONS.map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  {status.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="booking-from">
            Từ ngày
          </label>
          <Input
            id="booking-from"
            type="date"
            value={values.from}
            onChange={(event) =>
              onChange({ ...values, from: event.target.value })
            }
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="booking-to">
            Đến ngày
          </label>
          <Input
            id="booking-to"
            type="date"
            value={values.to}
            onChange={(event) =>
              onChange({ ...values, to: event.target.value })
            }
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="submit">Áp dụng</Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="text-muted-foreground"
        >
          Xóa bộ lọc
        </Button>
      </div>
    </form>
  );
}
