import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import UserAvatar from "@/components/UserAvatar.tsx";
import { cn } from "@/lib/utils.ts";
import { ROLES } from "../roles.ts";
import type { AdminUser, AdminUserApp } from "@sondohub/contracts";

const APP_COLORS = ["bg-g-deep", "bg-g-royal", "bg-g-azure"];
const DEFAULT_SKELETON_ROWS = 10;
const NAME_WIDTHS = ["w-36", "w-44", "w-32", "w-40", "w-36"];
const EMAIL_WIDTHS = ["w-48", "w-56", "w-44", "w-52", "w-48"];
const ROLE_WIDTHS = ["w-16", "w-20", "w-24", "w-16", "w-20"];
const APP_ICON_COUNTS = [2, 3, 1, 2, 2];

type UsersTableProps = {
  users: AdminUser[];
  isLoading?: boolean;
  skeletonRows?: number;
  footer?: ReactNode; // ex.: paginação, desenhada dentro da moldura da tabela
};

export default function UsersTable({
  users,
  isLoading = false,
  skeletonRows = DEFAULT_SKELETON_ROWS,
  footer,
}: UsersTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line-subtle bg-sidebar">
      <table className="w-full border-collapse text-left max-md:table-fixed md:min-w-[680px]">
        <thead>
          <tr className="border-b border-line-divider text-xs font-bold tracking-wider text-ink-label uppercase">
            <th className="px-3 py-3 md:px-5 md:py-3.5 font-bold">Usuário</th>
            <th className="px-3 py-3 md:px-5 md:py-3.5 font-bold max-md:hidden">Cargo</th>
            <th className="px-3 py-3 md:px-5 md:py-3.5 font-bold max-md:hidden">Aplicativos</th>
            <th className="px-3 py-3 md:px-5 md:py-3.5 font-bold max-md:w-24">Status</th>
            <th className="w-11 px-3 py-3 md:w-12 md:px-5 md:py-3.5">
              <span className="sr-only">Abrir</span>
            </th>
          </tr>
        </thead>
        <tbody
          aria-busy={isLoading || undefined}
          aria-label={isLoading ? "Carregando usuários" : undefined}
        >
          {isLoading
            ? Array.from({ length: skeletonRows }, (_, index) => (
                <UserRowSkeleton key={index} index={index} />
              ))
            : users.map((user) => <UserRow key={user.id} user={user} />)}
        </tbody>
      </table>

      {!isLoading && users.length === 0 && (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">Nenhum usuário encontrado.</p>
      )}

      {footer && <div className="border-t border-line-divider px-5 py-3">{footer}</div>}
    </div>
  );
}

function UserRow({ user }: { user: AdminUser }) {
  const role = ROLES[user.role];

  return (
    <tr className="relative border-b border-line-divider/60 transition-colors last:border-b-0 hover:bg-card">
      <td className="px-3 py-3 md:px-5 md:py-3.5">
        <div className="flex items-center gap-3">
          <UserAvatar name={user.name} url={user.avatarUrl} className="size-9 text-[13px]" />
          <div className="flex min-w-0 flex-col gap-0.5">
            {/* O ::after estica o link pela linha inteira: clicar em qualquer ponto abre o usuário. */}
            <Link
              to={`/admin/usuarios/${user.id}`}
              className="text-sm font-semibold text-foreground no-underline outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
            >
              {user.name}
            </Link>
            <span className="truncate text-[13px] text-muted-foreground">{user.email}</span>
          </div>
        </div>
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5 max-md:hidden">
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", role.badgeClassName)}>{role.shortLabel}</span>
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5 max-md:hidden">
        <AppsSummary apps={user.apps} />
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5">
        <span className="flex items-center gap-2 text-[13px] text-ink-body">
          <span className={cn("size-2 rounded-full", user.isActive ? "bg-online" : "bg-ink-placeholder")} aria-hidden />
          {user.isActive ? "Ativo" : "Inativo"}
        </span>
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5 text-ink-placeholder">
        <ChevronRight className="size-[18px]" aria-hidden />
      </td>
    </tr>
  );
}

function AppsSummary({ apps }: { apps: AdminUserApp[] }) {
  if (apps.length === 0) return <span className="text-[13px] text-muted-foreground">Nenhum app</span>;

  return (
    <div className="flex items-center gap-2.5">
      <div className="flex">
        {apps.map((app, index) => (
          <span
            key={app.slug}
            title={app.name}
            className={cn(
              "-mr-1.5 flex size-[22px] items-center justify-center rounded-[7px] border-2 border-sidebar text-[10px] font-bold text-white",
              APP_COLORS[index % APP_COLORS.length],
            )}
          >
            {app.name[0]}
          </span>
        ))}
      </div>
      <span className="ml-1.5 text-[13px] text-ink-body">{apps.length === 1 ? "1 app" : `${apps.length} apps`}</span>
    </div>
  );
}

/** Linha skeleton com as mesmas alturas e colunas de UserRow para evitar salto de layout. */
function UserRowSkeleton({ index }: { index: number }) {
  const iconCount = APP_ICON_COUNTS[index % APP_ICON_COUNTS.length];

  return (
    <tr className="border-b border-line-divider/60 last:border-b-0">
      <td className="px-3 py-3 md:px-5 md:py-3.5">
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex h-5 items-center">
              <Skeleton className={cn("h-3.5", NAME_WIDTHS[index % NAME_WIDTHS.length])} />
            </div>
            <div className="flex h-[19.5px] items-center">
              <Skeleton className={cn("h-3", EMAIL_WIDTHS[index % EMAIL_WIDTHS.length])} />
            </div>
          </div>
        </div>
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5 max-md:hidden">
        <Skeleton className={cn("h-6 rounded-full", ROLE_WIDTHS[index % ROLE_WIDTHS.length])} />
      </td>
      <td className="px-3 py-3 md:px-5 md:py-3.5 max-md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex">
            {Array.from({ length: iconCount }, (_, iconIndex) => (
              <Skeleton
                key={iconIndex}
                className="-mr-1.5 size-[22px] rounded-[7px] border-2 border-sidebar"
              />
            ))}
          </div>
          <Skeleton className="ml-1.5 h-3.5 w-12" />
        </div>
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
