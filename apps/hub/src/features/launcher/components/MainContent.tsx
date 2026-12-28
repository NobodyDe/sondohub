import { ArrowRight, Star, GripVertical } from "lucide-react";
import { cn } from "../../../lib/utils.ts";
import type { AppView } from "../types/types.ts";
import { usePreferencesStore } from "@/stores/preferences-store.ts";
import { trackAppClick } from "../track-app-click.ts";
import { DragDropProvider } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";
import { move } from "@dnd-kit/helpers";

type MainContentProps = {
  apps: AppView[];
  query: string;
};

export default function MainContent({ apps, query }: MainContentProps) {
  const setAppOrder = usePreferencesStore((state) => state.setAppOrder);
  const isFiltering = query.trim() !== "";
  if (apps.length === 0)
    return (
      <EmptyState
        title="Você não tem acesso a nenhum aplicativo"
        description="Entre em contato com o administrador."
      />
    );

  const visibleApps = filterApps(apps, query);
  if (visibleApps.length === 0)
    return (
      <EmptyState
        title="Nenhum aplicativo encontrado"
        description="Tente buscar por outro nome."
      />
    );

  return (
    <DragDropProvider
      onDragEnd={(event) =>
        setAppOrder(
          move(
            visibleApps.map((app) => app.slug),
            event,
          ),
        )
      }
    >
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3 md:gap-4">
        {visibleApps.map((app, index) => (
          <AppCard
            key={app.slug}
            app={app}
            index={index}
            canDrag={!isFiltering}
          />
        ))}
      </ul>
    </DragDropProvider>
  );
}

type AppCardProps = { app: AppView; index: number; canDrag: boolean };

function AppCard({ app, index, canDrag }: AppCardProps) {
  const toggleFavorite = usePreferencesStore((state) => state.toggleFavorite);
  const { ref, handleRef, isDragging } = useSortable({
    id: app.slug,
    index,
    disabled: !canDrag,
  });

  return (
    <li
      ref={ref}
      className={cn(
        "dash-card flex flex-col gap-3 border border-border p-4 md:min-h-44 md:gap-4 md:p-5 transition hover:-translate-y-0.5 hover:border-line-hover",
        isDragging && "opacity-60",
      )}
    >
      <div className="flex items-center gap-3.5">
        <img src={app.iconUrl} alt="" className="size-11 rounded-xl md:size-13 md:rounded-[14px]" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {/* O ::after estica o link pelo card inteiro; a estrela fica por cima (z-10). */}
          <a
            href={app.url}
            onClick={() => trackAppClick(app.slug)}
            onAuxClick={(event) => event.button === 1 && trackAppClick(app.slug)}
            className="text-base font-bold text-foreground md:text-[17px] no-underline outline-none after:absolute after:inset-0 after:rounded-[14px] focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {app.name}
          </a>
          <span className="text-xs font-semibold text-muted-foreground">
            {app.category}
          </span>
        </div>
        <FavoriteButton
          appName={app.name}
          isFavorite={app.isFavorite}
          onToggle={() => toggleFavorite(app.slug)}
        />
        {canDrag && (
          <button
            ref={handleRef}
            type="button"
            aria-label={`Reordenar ${app.name}`}
            className="relative z-10 flex size-11 shrink-0 md:size-9 cursor-grab items-center justify-center rounded-[10px] text-muted-foreground hover:bg-hover-strong"
          >
            <GripVertical className="size-[18px]" aria-hidden />
          </button>
        )}
      </div>

      {app.description && (
        <p className="text-sm leading-relaxed text-ink-body">
          {app.description}
        </p>
      )}

      <span className="mt-auto flex items-center gap-1.5 text-[13px] font-semibold text-link">
        Abrir aplicativo
        <ArrowRight className="size-4" aria-hidden />
      </span>
    </li>
  );
}

type FavoriteButtonProps = {
  appName: string;
  isFavorite: boolean;
  onToggle: () => void;
};

function FavoriteButton({
  appName,
  isFavorite,
  onToggle,
}: FavoriteButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isFavorite}
      aria-label={
        isFavorite ? `Remover ${appName} dos favoritos` : `Favoritar ${appName}`
      }
      className="group relative z-10 flex size-11 shrink-0 md:size-9 items-center justify-center rounded-[10px] outline-none transition-colors hover:bg-hover-strong focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Star
        strokeWidth={1.8}
        aria-hidden
        className={cn(
          "size-[18px] transition-colors",
          isFavorite
            ? "fill-favorite text-favorite"
            : "text-muted-foreground group-hover:fill-favorite group-hover:text-favorite",
        )}
      />
    </button>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[14px] border border-dashed border-line-dashed px-5 py-10 text-center">
      <p className="text-base font-bold">{title}</p>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

/** Ignora maiúsculas e acentos: "gemeo" encontra "Gêmeo Digital". */
function filterApps(apps: AppView[], query: string) {
  const term = normalize(query);
  if (!term) return apps;
  return apps.filter((app) => normalize(app.name).includes(term));
}

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
}
