import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface ServicePaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
}

export default function ServicePagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
}: ServicePaginationProps) {
  if (totalPages <= 1) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-col items-center justify-between gap-4 border-t pt-5 sm:flex-row">
      <p className="text-sm text-muted-foreground">
        Hiển thị{" "}
        <span className="font-medium text-foreground">
          {start}-{end}
        </span>{" "}
        trong tổng số{" "}
        <span className="font-medium text-foreground">
          {total}
        </span>{" "}
        dịch vụ
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Trang trước"
        >
          <ChevronLeft className="size-4" />
        </Button>

        <span className="min-w-24 text-center text-sm">
          Trang <strong>{page}</strong> / {totalPages}
        </span>

        <Button
          variant="outline"
          size="icon"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Trang tiếp theo"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
