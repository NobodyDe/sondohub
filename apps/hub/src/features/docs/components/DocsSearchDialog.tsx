import { Command } from "cmdk";
import { ArrowRight, Search, X } from "lucide-react";
import { useEffect } from "react";
import { useNavigate } from "react-router";
import { DOC_GROUPS } from "../docs-nav.ts";

export function DocsSearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      } else if (event.key === "Escape" && open) {
        onOpenChange(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-xs"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Buscar na documentação" className="flex flex-col">
          <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <Command.Input
              autoFocus
              placeholder="Buscar guias, rotas, SSO, MCP federado, SDK..."
              className="w-full bg-transparent text-base text-foreground outline-none md:text-sm placeholder:text-muted-foreground"
            />
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Fechar busca"
              className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-10 text-center text-sm text-muted-foreground">
              Nenhum resultado encontrado na documentação.
            </Command.Empty>

            {DOC_GROUPS.map((group) => (
              <Command.Group
                key={group.id}
                heading={group.label}
                className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Command.Item
                      key={item.slug}
                      value={`${item.title} ${item.description} ${item.keywords.join(" ")}`}
                      onSelect={() => {
                        onOpenChange(false);
                        navigate(`/docs/${item.slug}`);
                      }}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm text-foreground aria-selected:bg-primary-soft aria-selected:text-primary dark:aria-selected:bg-primary/15"
                    >
                      <Icon className="size-4 shrink-0 opacity-75" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{item.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                      <ArrowRight className="size-3.5 shrink-0 opacity-50" />
                    </Command.Item>
                  );
                })}
              </Command.Group>
            ))}
          </Command.List>

          <div className="flex items-center justify-between border-t border-border bg-sunken px-3.5 py-2 text-[11px] text-muted-foreground">
            <span>↑↓ navegar · Enter abrir</span>
            <span>ESC fechar</span>
          </div>
        </Command>
      </div>
    </div>
  );
}
