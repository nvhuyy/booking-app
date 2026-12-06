import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  BookingStatisticsByDayDto,
  BookingStatisticsByMonthDto,
  BookingStatisticsByServiceDto,
  BookingStatisticsByStatusDto,
} from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatBookingCurrency,
  getBookingStatusClassName,
  getBookingStatusLabel,
} from "@/features/bookings/utils/booking-formatters";
import {
  STATUS_COLOR_MAP,
  formatCompactCurrency,
  formatDayLabel,
  formatMonthLabel,
} from "../utils/statistics-filters";

type PeriodMetric = "bookings" | "revenue" | "slots";

interface StatisticsChartsProps {
  byDay: BookingStatisticsByDayDto[];
  byMonth: BookingStatisticsByMonthDto[];
  byStatus: BookingStatisticsByStatusDto[];
  byService: BookingStatisticsByServiceDto[];
}

function MetricToggle({
  value,
  onChange,
}: {
  value: PeriodMetric;
  onChange: (metric: PeriodMetric) => void;
}) {
  const options: { id: PeriodMetric; label: string }[] = [
    { id: "bookings", label: "Lượt đặt" },
    { id: "revenue", label: "Doanh thu" },
    { id: "slots", label: "Số slot" },
  ];

  return (
    <div className="inline-flex rounded-lg border bg-stone-100 p-0.5">
      {options.map((option) => (
        <Button
          key={option.id}
          type="button"
          size="xs"
          variant={value === option.id ? "default" : "ghost"}
          onClick={() => onChange(option.id)}
          className="text-xs"
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}

function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="flex h-64 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
      {message}
    </div>
  );
}

export default function StatisticsCharts({
  byDay,
  byMonth,
  byStatus,
  byService,
}: StatisticsChartsProps) {
  const [dayMetric, setDayMetric] = useState<PeriodMetric>("bookings");
  const [monthMetric, setMonthMetric] = useState<PeriodMetric>("revenue");

  const dayChartData = byDay.map((item) => ({
    ...item,
    label: formatDayLabel(item.date),
  }));

  const monthChartData = byMonth.map((item) => ({
    ...item,
    label: formatMonthLabel(item.month),
  }));

  const activeStatusData = byStatus
    .filter((item) => item.count > 0)
    .map((item) => ({
      ...item,
      name: getBookingStatusLabel(item.status),
      color: STATUS_COLOR_MAP[item.status],
    }));

  const maxServiceRevenue = Math.max(
    ...byService.map((item) => item.revenue),
    1,
  );

  return (
    <div className="space-y-6">
      {/* Biểu đồ theo ngày */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Thống kê theo ngày</CardTitle>
            <CardDescription>
              Diễn biến lượt đặt, doanh thu và số slot theo ngày bắt đầu lịch hẹn
            </CardDescription>
          </div>
          <MetricToggle value={dayMetric} onChange={setDayMetric} />
        </CardHeader>
        <CardContent>
          {dayChartData.length === 0 ? (
            <EmptyChartState message="Không có dữ liệu theo ngày trong khoảng lọc đã chọn." />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {dayMetric === "bookings" ? (
                  <BarChart
                    data={dayChartData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip
                      labelFormatter={(label, payload) => {
                        const rawDate = payload?.[0]?.payload?.date;
                        return rawDate ? `Ngày ${rawDate}` : String(label);
                      }}
                    />
                    <Legend />
                    <Bar
                      dataKey="paidBookings"
                      name="Đã xác nhận / Hoàn thành"
                      stackId="bookings"
                      fill="#10b981"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="pendingBookings"
                      name="Chờ thanh toán"
                      stackId="bookings"
                      fill="#f59e0b"
                    />
                    <Bar
                      dataKey="cancelledBookings"
                      name="Hủy / Hết hạn / Không đến"
                      stackId="bookings"
                      fill="#f43f5e"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                ) : dayMetric === "revenue" ? (
                  <AreaChart
                    data={dayChartData}
                    margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="dailyRevenueGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#d97706"
                          stopOpacity={0.35}
                        />
                        <stop
                          offset="95%"
                          stopColor="#d97706"
                          stopOpacity={0.02}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis
                      tickFormatter={formatCompactCurrency}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      labelFormatter={(label, payload) => {
                        const rawDate = payload?.[0]?.payload?.date;
                        return rawDate ? `Ngày ${rawDate}` : String(label);
                      }}
                      formatter={(value) => [
                        formatBookingCurrency(Number(value ?? 0)),
                        "Doanh thu",
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="Doanh thu"
                      stroke="#d97706"
                      strokeWidth={2}
                      fill="url(#dailyRevenueGradient)"
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={dayChartData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip
                      labelFormatter={(label, payload) => {
                        const rawDate = payload?.[0]?.payload?.date;
                        return rawDate ? `Ngày ${rawDate}` : String(label);
                      }}
                      formatter={(value) => [
                        `${Number(value ?? 0)} slot`,
                        "Số slot",
                      ]}
                    />
                    <Bar
                      dataKey="totalSlots"
                      name="Số slot"
                      fill="#3b82f6"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Hàng 2: Theo tháng & Theo trạng thái */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Biểu đồ theo tháng */}
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Thống kê theo tháng</CardTitle>
              <CardDescription>
                Tổng hợp hiệu suất đặt lịch theo từng tháng
              </CardDescription>
            </div>
            <MetricToggle value={monthMetric} onChange={setMonthMetric} />
          </CardHeader>
          <CardContent>
            {monthChartData.length === 0 ? (
              <EmptyChartState message="Không có dữ liệu theo tháng trong khoảng lọc đã chọn." />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {monthMetric === "bookings" ? (
                    <BarChart
                      data={monthChartData}
                      margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip
                        labelFormatter={(label) => `Tháng ${String(label)}`}
                      />
                      <Legend />
                      <Bar
                        dataKey="paidBookings"
                        name="Đã xác nhận / Hoàn thành"
                        stackId="monthBookings"
                        fill="#10b981"
                      />
                      <Bar
                        dataKey="pendingBookings"
                        name="Chờ thanh toán"
                        stackId="monthBookings"
                        fill="#f59e0b"
                      />
                      <Bar
                        dataKey="cancelledBookings"
                        name="Hủy / Hết hạn / Không đến"
                        stackId="monthBookings"
                        fill="#f43f5e"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  ) : monthMetric === "revenue" ? (
                    <BarChart
                      data={monthChartData}
                      margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis
                        tickFormatter={formatCompactCurrency}
                        tick={{ fontSize: 12 }}
                      />
                      <Tooltip
                        labelFormatter={(label) => `Tháng ${String(label)}`}
                        formatter={(value) => [
                          formatBookingCurrency(Number(value ?? 0)),
                          "Doanh thu",
                        ]}
                      />
                      <Bar
                        dataKey="revenue"
                        name="Doanh thu"
                        fill="#d97706"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  ) : (
                    <BarChart
                      data={monthChartData}
                      margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip
                        labelFormatter={(label) => `Tháng ${String(label)}`}
                        formatter={(value) => [
                          `${Number(value ?? 0)} slot`,
                          "Số slot",
                        ]}
                      />
                      <Bar
                        dataKey="totalSlots"
                        name="Số slot"
                        fill="#3b82f6"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Biểu đồ theo trạng thái */}
        <Card>
          <CardHeader>
            <CardTitle>Phân bố theo trạng thái</CardTitle>
            <CardDescription>
              Tỷ trọng và tổng giá trị đơn đặt theo từng trạng thái
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeStatusData.length === 0 ? (
              <EmptyChartState message="Không có đơn đặt nào để hiển thị phân bố trạng thái." />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={activeStatusData}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {activeStatusData.map((entry) => (
                        <Cell key={entry.status} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name, item) => {
                        const percentage = item?.payload?.percentage ?? 0;
                        return [
                          `${Number(value ?? 0)} đơn (${percentage}%)`,
                          String(name),
                        ];
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="divide-y rounded-lg border">
              {byStatus.map((item) => (
                <div
                  key={item.status}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: STATUS_COLOR_MAP[item.status] }}
                    />
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${getBookingStatusClassName(item.status)}`}
                    >
                      {getBookingStatusLabel(item.status)}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-right">
                    <span className="font-medium">
                      {item.count} đơn ({item.percentage}%)
                    </span>
                    <span className="min-w-24 text-muted-foreground">
                      {formatBookingCurrency(item.totalAmount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bảng hiệu suất theo dịch vụ */}
      <Card>
        <CardHeader>
          <CardTitle>Thống kê theo dịch vụ</CardTitle>
          <CardDescription>
            So sánh doanh thu và số lượt đặt giữa các dịch vụ trong bộ lọc hiện tại
          </CardDescription>
        </CardHeader>
        <CardContent>
          {byService.length === 0 ? (
            <EmptyChartState message="Chưa có dữ liệu dịch vụ trong khoảng lọc đã chọn." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">Dịch vụ</th>
                    <th className="px-3 py-2 text-right font-medium">
                      Tổng đơn
                    </th>
                    <th className="px-3 py-2 text-right font-medium">
                      Đã thanh toán
                    </th>
                    <th className="px-3 py-2 text-right font-medium">
                      Số slot
                    </th>
                    <th className="py-2 pl-3 text-right font-medium">
                      Doanh thu
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {byService.map((service) => {
                    const widthPct = Math.round(
                      (service.revenue / maxServiceRevenue) * 100,
                    );
                    return (
                      <tr key={service.serviceId}>
                        <td className="py-2.5 pr-4">
                          <div className="font-medium">
                            {service.serviceName}
                          </div>
                          <div className="mt-1 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-stone-100">
                            <div
                              className="h-full rounded-full bg-amber-500"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {service.totalBookings}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {service.paidBookings}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {service.totalSlots}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-semibold">
                          {formatBookingCurrency(service.revenue)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
