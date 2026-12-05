import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface ServiceFilterValues {
  search: string;
  minPrice: string;
  maxPrice: string;
  minSessionMinutes: string;
  maxSessionMinutes: string;
  // minCapacity: string;
  sortBy: string;
  sortDir: string;
}

interface ServiceFiltersProps {
  values: ServiceFilterValues;
  onChange: (values: ServiceFilterValues) => void;
  onSubmit: () => void;
  onReset: () => void;
}

export default function ServiceFilters({
  values,
  onChange,
  onSubmit,
  onReset,
}: ServiceFiltersProps) {
  const updateField = (
    field: keyof ServiceFilterValues,
    value: string,
  ) => {
    onChange({ ...values, [field]: value });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-4 rounded-xl border bg-white p-4 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold">
          <SlidersHorizontal className="size-4" />
          Bộ lọc
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="text-muted-foreground"
        >
          <X className="mr-1 size-4" />
          Xóa bộ lọc
        </Button>
      </div>

      {/* Search */}
      <div className="space-y-2">
        <label className="text-sm font-medium">
          Tìm kiếm dịch vụ
        </label>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Nhập tên dịch vụ..."
            value={values.search}
            onChange={(e) =>
              updateField("search", e.target.value)
            }
            maxLength={200}
            className="pl-9"
          />
        </div>
      </div>

      {/* Price */}
      <div className="space-y-2">
        <label className="text-sm font-medium">
          Khoảng giá (VNĐ)
        </label>

        <div className="grid grid-cols-2 gap-3">
          <Input
            type="number"
            min={0}
            placeholder="Thấp nhất"
            value={values.minPrice}
            onChange={(e) =>
              updateField("minPrice", e.target.value)
            }
          />

          <Input
            type="number"
            min={0}
            placeholder="Cao nhất"
            value={values.maxPrice}
            onChange={(e) =>
              updateField("maxPrice", e.target.value)
            }
          />
        </div>
      </div>

      {/* Session duration */}
      <div className="space-y-2">
        <label className="text-sm font-medium">
          Thời lượng mỗi lượt (phút)
        </label>

        <div className="grid grid-cols-2 gap-3">
          <Input
            type="number"
            min={1}
            placeholder="Tối thiểu"
            value={values.minSessionMinutes}
            onChange={(e) =>
              updateField("minSessionMinutes", e.target.value)
            }
          />

          <Input
            type="number"
            min={1}
            placeholder="Tối đa"
            value={values.maxSessionMinutes}
            onChange={(e) =>
              updateField("maxSessionMinutes", e.target.value)
            }
          />
        </div>
      </div>

      {/* Capacity */}
      {/* <div className="space-y-2">
        <label className="text-sm font-medium">
          Sức chứa tối thiểu
        </label>

        <Input
          type="number"
          min={1}
          placeholder="Số người"
          value={values.minCapacity}
          onChange={(e) =>
            updateField("minCapacity", e.target.value)
          }
        />
      </div> */}

      {/* Sorting */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <label className="text-sm font-medium">
            Sắp xếp theo
          </label>

          <Select
            value={values.sortBy}
            onValueChange={(value) =>
              updateField("sortBy", value)
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Tiêu chí" />
            </SelectTrigger>

            <SelectContent>
              {/* <SelectItem value="createdAt">
                Ngày tạo
              </SelectItem> */}
              <SelectItem value="name">
                Tên
              </SelectItem>
              <SelectItem value="basePrice">
                Giá
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">
            Thứ tự
          </label>

          <Select
            value={values.sortDir}
            onValueChange={(value) =>
              updateField("sortDir", value)
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Thứ tự" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="ASC">
                Tăng dần
              </SelectItem>
              <SelectItem value="DESC">
                Giảm dần
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button type="submit" className="w-full">
        <Search className="mr-2 size-4" />
        Áp dụng
      </Button>
    </form>
  );
}
