import { MDXProvider } from "@mdx-js/react";
import { KeyRound, Moon, Search, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router";
import { Badge } from "@/components/ui/badge.tsx";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb.tsx";
import { Button } from "@/components/ui/button.tsx";
import { ScrollArea } from "@/components/ui/scroll-area.tsx";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar.tsx";
import { TooltipProvider } from "@/components/ui/tooltip.tsx";
import { useThemeStore } from "@/stores/theme-store.ts";
import { findDocBySlug } from "../docs-nav.ts";
import { DocsPager } from "./DocsPager.tsx";
import { DocsSearchDialog } from "./DocsSearchDialog.tsx";
import { DocsSidebar } from "./DocsSidebar.tsx";
import { mdxComponents } from "./mdx/MdxComponents.tsx";
import { TableOfContents } from "./TableOfContents.tsx";

export function DocsLayout() {
  const { pathname } = useLocation();
  const slug = pathname.replace(/^\/docs\/?/, "").split("/")[0] || "visao-geral";
  const currentDoc = findDocBySlug(slug);
  const [searchOpen, setSearchOpen] = useState(false);

  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  // Rola para o topo sempre que trocar de página da documentação
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [slug]);

  return (
    <TooltipProvider>
      <SidebarProvider className="flex min-h-svh flex-col">
        {/* Topbar fixa */}
        <header className="sticky top-0 z-40 flex h-14 w-full shrink-0 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <SidebarTrigger className="-ml-1 max-md:size-11" aria-label="Alternar menu lateral" />
            <Link
              to="/docs/visao-geral"
              className="flex items-center gap-2 text-foreground no-underline hover:text-foreground"
            >
              <span className="flex size-7 items-center justify-center rounded-lg bg-g-royal text-xs font-extrabold text-white shadow-xs">
                S
              </span>
              <span className="text-sm font-bold tracking-tight">SondoHub</span>
              <Badge
                variant="secondary"
                className="rounded-md px-1.5 py-0 text-[11px] font-semibold"
              >
                Docs
              </Badge>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex size-11 items-center justify-center gap-2 rounded-lg border border-border bg-sunken px-2.5 text-xs text-muted-foreground transition hover:border-line-hover hover:text-foreground sm:h-8 sm:w-64 sm:justify-between"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="size-3.5 shrink-0" />
                <span className="truncate max-sm:sr-only">Buscar na doc…</span>
              </span>
              <kbd className="hidden rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
                Ctrl K
              </kbd>
            </button>

            <Button
              variant="ghost"
              size="sm"
              className="hidden gap-1.5 text-xs text-muted-foreground hover:text-foreground md:inline-flex"
              render={<Link to="/desenvolvedor/chaves" className="no-underline" />}
            >
              <KeyRound className="size-3.5" />
              <span>Chaves de API</span>
            </Button>

            <Button
              variant="ghost"
              size="icon-sm"
              className="max-md:size-11"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Mudar para modo claro" : "Mudar para modo escuro"}
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </div>
        </header>

        {/* Corpo de 3 colunas */}
        <div className="flex flex-1">
          <DocsSidebar activeSlug={slug} />

          <SidebarInset className="min-w-0 flex-1 bg-background">
            <div className="mx-auto flex w-full max-w-[1200px] items-start gap-10 px-5 py-8 sm:px-8 lg:px-10">
              {/* Coluna central */}
              <article
                data-docs-content
                className="docs-prose min-w-0 flex-1 max-w-3xl pb-16"
              >
                {currentDoc && (
                  <div className="mb-7 space-y-3 border-b border-line-divider pb-6">
                    <Breadcrumb>
                      <BreadcrumbList className="text-xs">
                        <BreadcrumbItem>
                          <BreadcrumbLink
                            render={<Link to="/docs/visao-geral" className="no-underline" />}
                          >
                            Docs
                          </BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                          <span className="text-muted-foreground">{currentDoc.section}</span>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                          <BreadcrumbPage>{currentDoc.shortTitle ?? currentDoc.title}</BreadcrumbPage>
                        </BreadcrumbItem>
                      </BreadcrumbList>
                    </Breadcrumb>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                        {currentDoc.title}
                      </h1>
                      {currentDoc.badge && (
                        <Badge className="bg-primary-soft text-primary hover:bg-primary-soft">
                          {currentDoc.badge}
                        </Badge>
                      )}
                    </div>

                    <p className="text-base leading-relaxed text-muted-foreground">
                      {currentDoc.description}
                    </p>
                  </div>
                )}

                <MDXProvider components={mdxComponents}>
                  <Outlet />
                </MDXProvider>

                <DocsPager slug={slug} />
              </article>

              {/* Side panel direito (Table of Contents) */}
              <aside className="sticky top-20 hidden w-56 shrink-0 xl:block">
                <ScrollArea className="max-h-[calc(100svh-7rem)] pr-2">
                  <TableOfContents contentKey={slug} />
                </ScrollArea>
              </aside>
            </div>
          </SidebarInset>
        </div>

        <DocsSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      </SidebarProvider>
    </TooltipProvider>
  );
}
