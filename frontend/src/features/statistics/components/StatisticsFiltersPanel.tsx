import type { ServiceDto } from "@/api/generated/models";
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
  STATISTICS_STATUS_OPTIONS,
  type StatisticsFilters,
} from "../utils/statistics-filters";

interface StatisticsFiltersPanelProps {
  values: StatisticsFilters;
  services: ServiceDto[];
  onChange: (values: StatisticsFilters) => void;
  onApply: () => void;
  onReset: () => void;
}

export default function StatisticsFiltersPanel({
  values,
  services,
  onChange,
  onApply,
  onReset,
}: StatisticsFiltersPanelProps) {
  return (
    <form
      className="space-y-4 rounded-xl border bg-white p-4 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="stats-from">
            Từ ngày
          </label>
          <Input
            id="stats-from"
            type="date"
            value={values.from}
            onChange={(event) =>
              onChange({ ...values, from: event.target.value })
            }
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="stats-to">
            Đến ngày
          </label>
          <Input
            id="stats-to"
            type="date"
            value={values.to}
            onChange={(event) =>
              onChange({ ...values, to: event.target.value })
            }
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="stats-month">
            Theo tháng
          </label>
          <Input
            id="stats-month"
            type="month"
            value={values.month}
            onChange={(event) =>
              onChange({ ...values, month: event.target.value })
            }
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="stats-status">
            Trạng thái
          </label>
          <Select
            value={values.status}
            onValueChange={(value) => {
              const matched =
                value === "ALL"
                  ? "ALL"
                  : STATISTICS_STATUS_OPTIONS.find(
                      (option) => option.value === value,
                    )?.value;
              if (matched) {
                onChange({ ...values, status: matched });
              }
            }}
          >
            <SelectTrigger id="stats-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              {STATISTICS_STATUS_OPTIONS.map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  {status.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="stats-service">
            Dịch vụ
          </label>
          <Select
            value={values.serviceId}
            onValueChange={(value) => onChange({ ...values, serviceId: value })}
          >
            <SelectTrigger id="stats-service" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả dịch vụ</SelectItem>
              {services.map((service) => (
                <SelectItem key={service.id} value={service.id}>
                  {service.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit">Áp dụng bộ lọc</Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const now = new Date();
              const currentMonth = `${now.getFullYear()}-${String(
                now.getMonth() + 1,
              ).padStart(2, "0")}`;
              onChange({
                ...values,
                from: "",
                to: "",
                month: currentMonth,
              });
            }}
          >
            Tháng hiện tại
          </Button>
        </div>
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
