import { useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { Plus } from "lucide-react";

import {
  useListServices,
  useListManagedServices,
} from "@/api/generated/endpoints/services/services";

import type { ListServicesParams } from "@/api/generated/models";
import {
  ListServicesSortBy,
  ListServicesSortDir,
} from "@/api/generated/models";

import ServiceFilters, {
  type ServiceFilterValues,
} from "../components/ServiceFilters";

import ServiceGrid from "../components/ServiceGrid";
import ServicePagination from "../components/ServicePagination";
import { useUsersMe } from "@/api/generated/endpoints";
import { Button } from "@/components/ui/button";
import ServiceFormDialog from "../components/ServiceFormDialog";

const DEFAULT_FILTERS: ServiceFilterValues = {
  search: "",
  minPrice: "",
  maxPrice: "",
  minSessionMinutes: "",
  maxSessionMinutes: "",
  // minCapacity: "",
  sortBy: "name",
  sortDir: "ASC",
};

const DEFAULT_LIMIT = 9;

function toNumber(value: string): number | undefined {
  if (value.trim() === "") return undefined;

  const number = Number(value);

  return Number.isFinite(number) ? number : undefined;
}

function buildParams(
  filters: ServiceFilterValues,
  page: number,
): ListServicesParams {
  return {
    search: filters.search.trim() || undefined,

    minPrice: toNumber(filters.minPrice),
    maxPrice: toNumber(filters.maxPrice),

    minSessionMinutes: toNumber(
      filters.minSessionMinutes,
    ),
    maxSessionMinutes: toNumber(
      filters.maxSessionMinutes,
    ),

    // minCapacity: toNumber(filters.minCapacity),

    page,
    limit: DEFAULT_LIMIT,

    sortBy: filters.sortBy as ListServicesSortBy,
    sortDir: filters.sortDir as ListServicesSortDir,
  };
}

export default function ServicesPage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const { data: currentUser } = useUsersMe({
    query: {
      retry: false,
    },
  });
  const isAdmin = currentUser?.roles.includes("ADMIN") ?? false;
  // Filter đang được chỉnh sửa
  const [draftFilters, setDraftFilters] =
    useState<ServiceFilterValues>(DEFAULT_FILTERS);

  // Filter đang thực sự được áp dụng
  const [appliedFilters, setAppliedFilters] =
    useState<ServiceFilterValues>(DEFAULT_FILTERS);

  // Current page
  const [page, setPage] = useState(1);

  // API params
  const params = buildParams(appliedFilters, page);

  // Fetch services
  const publicServicesQuery = useListServices(params, {
    query: {
      enabled: !isAdmin,
      placeholderData: keepPreviousData,
    },
  });
  const managedServicesQuery = useListManagedServices(params, {
    query: {
      enabled: isAdmin,
      placeholderData: keepPreviousData,
    },
  });
  const servicesQuery = isAdmin ? managedServicesQuery : publicServicesQuery;
  const { data, isLoading, isFetching, isError } = servicesQuery;

  const handleApplyFilters = () => {
    setAppliedFilters({ ...draftFilters });
    setPage(1);
  };

  const handleResetFilters = () => {
    setDraftFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const services = data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Danh sách dịch vụ
          </h1>

          {!currentUser && (
            <p className="text-sm text-muted-foreground">
              Hãy đăng nhập và lựa chọn dịch vụ phù hợp với nhu cầu của bạn.
            </p>
          )}
        </div>
        {isAdmin && (
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="size-4" />
            Thêm dịch vụ
          </Button>
        )}
      </div>

      {/* Search shortcut */}
      {/* <div className="relative">
        <Search className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />

        <Input
          placeholder="Bạn đang tìm kiếm dịch vụ nào?"
          value={draftFilters.search}
          onChange={(e) =>
            setDraftFilters((prev) => ({
              ...prev,
              search: e.target.value,
            }))
          }
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              handleApplyFilters();
            }
          }}
          className="h-12 bg-white pl-10 text-base"
        />
      </div> */}

      {/* Main content */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Sidebar filters */}
        <aside className="lg:sticky lg:top-20">
          <ServiceFilters
            values={draftFilters}
            onChange={setDraftFilters}
            onSubmit={handleApplyFilters}
            onReset={handleResetFilters}
          />
        </aside>

        {/* Service list */}
        <section className="min-w-0 space-y-5">
          {/* Result heading */}
          {/* <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {data
                ? `${data.total} dịch vụ được tìm thấy`
                : "Đang tải dữ liệu..."
              }
            </p>
          </div> */}

          {/* Grid */}
          <ServiceGrid
            services={services}
            isLoading={isLoading}
            isError={isError}
            isFetching={isFetching && !isLoading}
          />

          {/* Pagination */}
          {data && (
            <ServicePagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              limit={data.limit}
              onPageChange={handlePageChange}
            />
          )}
        </section>
      </div>

      <ServiceFormDialog
        isOpen={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
      />
    </div>
  );
}
