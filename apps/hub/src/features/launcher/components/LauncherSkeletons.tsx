import type { CSSProperties } from "react";
import { Skeleton } from "../../../components/ui/skeleton.tsx";
import { cn } from "../../../lib/utils.ts";
import { usePreferencesStore } from "../../../stores/preferences-store.ts";
import { SIDEBAR_COLLAPSED_WIDTH } from "../sidebar-width.ts";
import Header from "./Header.tsx";

const SKELETON_CARD_COUNT = 4;
const SKELETON_NAV_COUNT = 3;

/** Grade de skeletons com o mesmo tamanho dos AppCards para evitar salto de layout. */
export function AppsGridSkeleton() {
  return (
    <ul
      className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4"
      aria-busy="true"
      aria-label="Carregando aplicativos"
    >
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
        <AppCardSkeleton key={index} />
      ))}
    </ul>
  );
}

function AppCardSkeleton() {
  return (
    <li className="dash-card flex min-h-44 flex-col gap-4 border border-border p-5">
      <div className="flex items-center gap-3.5">
        <Skeleton className="size-13 shrink-0 rounded-[14px]" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Skeleton className="h-[22px] w-32" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="size-9 shrink-0 rounded-[10px]" />
        <Skeleton className="size-9 shrink-0 rounded-[10px]" />
      </div>

      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>

      <Skeleton className="mt-auto h-4 w-28" />
    </li>
  );
}

type LauncherPageSkeletonProps = {
  query: string;
  onQueryChange: (query: string) => void;
};

/** Esqueleto completo da página enquanto o perfil do usuário carrega. */
export function LauncherPageSkeleton({
  query,
  onQueryChange,
}: LauncherPageSkeletonProps) {
  return (
    <div
      className="flex min-h-svh flex-col md:flex-row"
      aria-busy="true"
      aria-label="Carregando página"
    >
      <SidebarSkeleton />

      <main className="min-w-0 flex-1 px-6 pt-10 pb-16 md:px-12">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-8">
          <Header query={query} onQueryChange={onQueryChange} />
          <AppsGridSkeleton />
          <BannerSkeleton />
        </div>
      </main>
    </div>
  );
}

function SidebarSkeleton() {
  const width = usePreferencesStore((state) => state.sidebarWidth);
  const collapsed = width === SIDEBAR_COLLAPSED_WIDTH;

  return (
    <aside
      style={{ "--sidebar-w": `${width}px` } as CSSProperties}
      className="relative flex w-full shrink-0 flex-col gap-7 border-sidebar-border bg-sidebar px-4 py-5 text-sidebar-foreground md:sticky md:top-0 md:h-svh md:w-(--sidebar-w) md:border-r"
    >
      <div
        className={cn(
          "flex items-center gap-2.5 px-2 py-1",
          collapsed && "justify-center px-0",
        )}
      >
        <Skeleton className="size-8 shrink-0 rounded-[9px]" />
        {!collapsed && <Skeleton className="h-6 w-24" />}
      </div>

      <div className="flex flex-col gap-1">
        {Array.from({ length: SKELETON_NAV_COUNT }, (_, index) => (
          <Skeleton
            key={index}
            className={cn(
              "h-[42px] rounded-[10px]",
              collapsed ? "mx-auto w-10" : "w-full",
            )}
          />
        ))}
      </div>

      {collapsed ? (
        <div className="mt-auto flex justify-center">
          <Skeleton className="size-10 rounded-full" />
        </div>
      ) : (
        <div className="mt-auto flex items-center gap-3 rounded-xl bg-card p-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
      )}
    </aside>
  );
}

function BannerSkeleton() {
  return (
    <section
      aria-hidden
      className="flex flex-wrap items-center gap-8 rounded-[28px] border border-border bg-card px-6 py-10 md:px-12"
    >
      <div className="flex flex-[1_1_380px] flex-col gap-3.5">
        <Skeleton className="h-7 w-40 rounded-full" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-5 w-full max-w-md" />
      </div>

      <div className="grid flex-[1_1_360px] grid-cols-2 gap-3.5">
        {Array.from({ length: 2 }, (_, index) => (
          <div
            key={index}
            className="flex flex-col gap-3.5 rounded-2xl bg-sunken p-5"
          >
            <Skeleton className="size-[22px] rounded-md" />
            <Skeleton className="h-5 w-28" />
          </div>
        ))}
      </div>
    </section>
  );
}
