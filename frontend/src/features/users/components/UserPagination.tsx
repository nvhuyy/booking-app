import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

type Props = {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  isFetching: boolean;
  onPageChange: (page: number) => void;
};

export default function UserPagination({
  page,
  totalPages,
  total,
  limit,
  isFetching,
  onPageChange,
}: Props) {
  if (totalPages <= 1) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-col items-center justify-between gap-4 border-t pt-5 sm:flex-row">
      <p className="text-sm text-muted-foreground">
        Hiển thị <span className="font-medium text-foreground">{start}-{end}</span> trong tổng số{" "}
        <span className="font-medium text-foreground">{total}</span> người dùng
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          disabled={page <= 1 || isFetching}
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
          disabled={page >= totalPages || isFetching}
          onClick={() => onPageChange(page + 1)}
          aria-label="Trang tiếp theo"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
