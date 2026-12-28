import type { AdminApp, AppLevel } from "@sondohub/contracts";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import AppIcon from "./AppIcon.tsx";

const DEFAULT_SKELETON_ROWS = 10;
const NAME_WIDTHS = ["w-32", "w-40", "w-28", "w-36", "w-32"];
const URL_WIDTHS = ["w-48", "w-56", "w-44", "w-52", "w-48"];
const LEVEL_COUNTS = [3, 2, 3, 2, 4];
const LEVEL_WIDTHS = ["w-14", "w-16", "w-20", "w-14"];
const PEOPLE_WIDTHS = ["w-16", "w-20", "w-16", "w-18", "w-20"];

type AppsTableProps = {
  apps: AdminApp[];
  isLoading?: boolean;
  skeletonRows?: number;
};

export default function AppsTable({
  apps,
  isLoading = false,
  skeletonRows = DEFAULT_SKELETON_ROWS,
}: AppsTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line-subtle bg-sidebar">
      <table className="w-full border-collapse text-left max-md:table-fixed md:min-w-[720px]">
        <thead>
          <tr className="border-b border-line-divider text-xs font-bold tracking-wider text-ink-label uppercase">
            <th className="px-3 py-3 md:px-5 md:py-3.5 font-bold">Aplicativo</th>
            <th className="px-3 py-3 md:px-5 md:py-3.5 font-bold max-md:hidden">Níveis</th>
            <th className="px-3 py-3 md:px-5 md:py-3.5 font-bold max-md:hidden">Pessoas</th>
            <th className="px-3 py-3 md:px-5 md:py-3.5 font-bold max-md:w-24">Status</th>
            <th className="w-11 px-3 py-3 md:w-12 md:px-5 md:py-3.5">
              <span className="sr-only">Abrir</span>
            </th>
          </tr>
        </thead>
        <tbody
          aria-busy={isLoading || undefined}
          aria-label={isLoading ? "Carregando aplicativos" : undefined}
        >
          {isLoading
            ? Array.from({ length: skeletonRows }, (_, index) => (
                <AppRowSkeleton key={index} index={index} />
              ))
            : apps.map((app) => <AppRow key={app.id} app={app} />)}
        </tbody>
      </table>

      {!isLoading && apps.length === 0 && (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">
          Nenhum aplicativo ainda. Cadastre o primeiro em “Novo aplicativo”.
        </p>
      )}
    </div>
  );
}

function AppRow({ app }: { app: AdminApp }) {
  return (
    <tr className="relative border-b border-line-divider/60 transition-colors last:border-b-0 hover:bg-card">
      <td className="px-3 py-3 md:px-5 md:py-3.5">
        <div
          className={cn(
            "flex items-center gap-3",
            !app.isActive && "opacity-60",
          )}
        >
          <AppIcon
            name={app.name}
            src={app.iconUrl}
            className="size-9 rounded-[10px] text-[13px]"
          />
          <div className="flex min-w-0 flex-col gap-0.5">
            {/* O ::after estica o link pela linha inteira: clicar em qualquer ponto abre o app. */}
            <Link
              to={`/admin/aplicativos/${app.id}`}
              className="text-sm font-semibold text-foreground no-underline outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
            >
              {app.name}
            </Link>
            <span className="truncate text-[13px] text-muted-foreground">
              {app.url}
            </span>
          </div>
        </div>
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5 max-md:hidden">
        <LevelsSummary levels={app.levels} />
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5 text-[13px] text-ink-body max-md:hidden">
        {app.userCount === 1 ? "1 pessoa" : `${app.userCount} pessoas`}
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5">
        <span className="flex items-center gap-2 text-[13px] text-ink-body">
          <span
            className={cn(
              "size-2 rounded-full",
              app.isActive ? "bg-online" : "bg-ink-placeholder",
            )}
            aria-hidden
          />
          {app.isActive ? "Ativo" : "Inativo"}
        </span>
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5 text-ink-placeholder">
        <ChevronRight className="size-[18px]" aria-hidden />
      </td>
    </tr>
  );
}

/** Os rótulos do menor para o maior nível: lê como a escada que são. */
function LevelsSummary({ levels }: { levels: AppLevel[] }) {
  return (
    <ol className="flex flex-wrap gap-1">
      {levels.map((option) => (
        <li
          key={option.level}
          className="rounded-md border border-line-subtle px-2 py-0.5 text-xs font-semibold text-ink-body"
        >
          {option.label}
        </li>
      ))}
    </ol>
  );
}

/** Linha skeleton com as mesmas alturas e colunas de AppRow para evitar salto de layout. */
function AppRowSkeleton({ index }: { index: number }) {
  const levelCount = LEVEL_COUNTS[index % LEVEL_COUNTS.length];

  return (
    <tr className="border-b border-line-divider/60 last:border-b-0">
      <td className="px-3 py-3 md:px-5 md:py-3.5">
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 shrink-0 rounded-[10px]" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex h-5 items-center">
              <Skeleton
                className={cn("h-3.5", NAME_WIDTHS[index % NAME_WIDTHS.length])}
              />
            </div>
            <div className="flex h-[19.5px] items-center">
              <Skeleton
                className={cn("h-3", URL_WIDTHS[index % URL_WIDTHS.length])}
              />
            </div>
          </div>
        </div>
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5 max-md:hidden">
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: levelCount }, (_, levelIndex) => (
            <Skeleton
              key={levelIndex}
              className={cn(
                "h-[22px] rounded-md",
                LEVEL_WIDTHS[(index + levelIndex) % LEVEL_WIDTHS.length],
              )}
            />
          ))}
        </div>
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5 max-md:hidden">
        <Skeleton
          className={cn("h-3.5", PEOPLE_WIDTHS[index % PEOPLE_WIDTHS.length])}
        />
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5">
        <div className="flex items-center gap-2">
          <Skeleton className="size-2 rounded-full" />
          <Skeleton className="h-3.5 w-11" />
        </div>
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5">
        <Skeleton className="size-[18px] rounded" />
      </td>
    </tr>
  );
}
