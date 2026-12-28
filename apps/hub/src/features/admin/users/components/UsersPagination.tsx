import { USER_PAGE_SIZES, type UserPageSize } from "@sondohub/contracts";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";

type UsersPaginationProps = {
  pageNumber: number;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  pageSize: UserPageSize;
  onPageSizeChange: (size: UserPageSize) => void;
  disabled?: boolean;
};

export default function UsersPagination({
  pageNumber,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
  pageSize,
  onPageSizeChange,
  disabled = false,
}: UsersPaginationProps) {
  return (
    <nav aria-label="Paginação" className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <label className="flex items-center gap-2 text-muted-foreground">
        Itens por página
        <select
          value={pageSize}
          disabled={disabled}
          // As opções só têm valores de USER_PAGE_SIZES, então a conversão é segura.
          onChange={(event) => onPageSizeChange(Number(event.target.value) as UserPageSize)}
          className="h-11 rounded-[10px] border border-input bg-card px-2.5 text-base font-semibold text-foreground md:h-9 md:text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          {USER_PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </label>

      <div className="flex items-center gap-2">
        <span className="mr-1 text-muted-foreground">Página {pageNumber}</span>
        <Button
          variant="outline"
          size="icon-lg"
          className="max-md:size-11"
          aria-label="Página anterior"
          disabled={disabled || !hasPrevious}
          onClick={onPrevious}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon-lg"
          className="max-md:size-11"
          aria-label="Próxima página"
          disabled={disabled || !hasNext}
          onClick={onNext}
        >
          <ChevronRight />
        </Button>
      </div>
    </nav>
  );
}
