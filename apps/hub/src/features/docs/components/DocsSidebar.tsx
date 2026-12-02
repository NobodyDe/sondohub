import { ChevronRight, KeyRound, LayoutGrid } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge.tsx";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible.tsx";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar.tsx";
import { DOC_GROUPS } from "../docs-nav.ts";

export function DocsSidebar({ activeSlug }: { activeSlug: string }) {
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar
      collapsible="offcanvas"
      className="top-14 h-[calc(100svh-3.5rem)] border-r border-sidebar-border bg-sidebar"
    >
      <SidebarHeader className="border-b border-sidebar-border/70 px-3 py-3 md:hidden">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold tracking-tight text-foreground">
            SondoHub
          </span>
          <Badge variant="secondary" className="text-[10px]">
            Docs
          </Badge>
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-1 px-2 py-3">
        {DOC_GROUPS.map((group) => (
          <Collapsible
            key={group.id}
            defaultOpen={group.defaultOpen ?? true}
            className="group/collapsible"
          >
            <SidebarGroup className="py-1.5">
              <SidebarGroupLabel
                render={
                  <CollapsibleTrigger className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground" />
                }
              >
                <span>{group.label}</span>
                <ChevronRight className="size-3.5 transition-transform duration-200 group-data-open/collapsible:rotate-90" />
              </SidebarGroupLabel>

              <CollapsibleContent>
                <SidebarGroupContent className="pt-1">
                  <SidebarMenu className="gap-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = item.slug === activeSlug;

                      return (
                        <SidebarMenuItem key={item.slug}>
                          <SidebarMenuButton
                            isActive={isActive}
                            onClick={() => setOpenMobile(false)}
                            className="h-9 px-2.5 text-[13px] text-sidebar-foreground no-underline hover:text-foreground data-active:bg-primary-soft data-active:font-semibold data-active:text-primary dark:data-active:bg-primary/15"
                            render={<Link to={`/docs/${item.slug}`} />}
                          >
                            <Icon className="size-4 shrink-0 opacity-80" />
                            <span className="truncate">
                              {item.shortTitle ?? item.title}
                            </span>
                            {item.badge && (
                              <span className="ml-auto rounded-full bg-background/80 px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground border border-border/70">
                                {item.badge}
                              </span>
                            )}
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/80 p-2.5">
        <SidebarMenu className="gap-1">
          <SidebarMenuItem>
            <SidebarMenuButton
              className="h-8 px-2.5 text-xs text-muted-foreground no-underline hover:text-foreground"
              render={<Link to="/desenvolvedor/chaves" />}
            >
              <KeyRound className="size-3.5" />
              <span>Chaves de API</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="h-8 px-2.5 text-xs text-muted-foreground no-underline hover:text-foreground"
              render={<Link to="/" />}
            >
              <LayoutGrid className="size-3.5" />
              <span>Voltar ao Hub</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
