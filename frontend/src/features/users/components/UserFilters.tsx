import { Search, X } from "lucide-react";

import { UsersFindAllRole } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type UserFilterValues = {
  search: string;
  role: "ALL" | UsersFindAllRole;
};

type Props = {
  values: UserFilterValues;
  onChange: (values: UserFilterValues) => void;
  onApply: () => void;
  onReset: () => void;
};

export default function UserFilters({ values, onChange, onApply, onReset }: Props) {
  return (
    <form
      className="flex flex-col gap-3 rounded-xl border bg-white p-4 shadow-sm sm:flex-row sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
      }}
    >
      <div className="min-w-0 flex-1 space-y-2">
        <label className="text-sm font-medium" htmlFor="user-search">
          Tìm kiếm
        </label>
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="user-search"
            className="pl-9"
            value={values.search}
            onChange={(event) => onChange({ ...values, search: event.target.value })}
            maxLength={200}
            placeholder="Tìm theo email"
          />
        </div>
      </div>

      <div className="space-y-2 sm:w-44">
        <label className="text-sm font-medium" htmlFor="user-role">
          Vai trò
        </label>
        <Select
          value={values.role}
          onValueChange={(role: UserFilterValues["role"]) =>
            onChange({ ...values, role })
          }
        >
          <SelectTrigger id="user-role" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả</SelectItem>
            <SelectItem value={UsersFindAllRole.ADMIN}>Quản trị viên</SelectItem>
            <SelectItem value={UsersFindAllRole.STAFF}>Nhân viên</SelectItem>
            <SelectItem value={UsersFindAllRole.CUSTOMER}>Khách hàng</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex gap-2">
        <Button type="submit">Áp dụng</Button>
        <Button type="button" variant="outline" onClick={onReset}>
          <X className="size-4" />
          Xóa lọc
        </Button>
      </div>
    </form>
  );
}
