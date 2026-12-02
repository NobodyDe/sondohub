import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";

export function CodeTabs({
  items,
  defaultValue,
  children,
}: {
  items: string[];
  defaultValue?: string;
  children: ReactNode;
}) {
  const initial = defaultValue ?? items[0] ?? "";

  return (
    <Tabs defaultValue={initial} className="my-5 gap-3">
      <TabsList className="bg-sunken border border-border">
        {items.map((item) => (
          <TabsTrigger key={item} value={item} className="px-3 text-xs">
            {item}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </Tabs>
  );
}

export function CodeTab({
  value,
  children,
}: {
  value: string;
  children: ReactNode;
}) {
  return (
    <TabsContent value={value} className="[&>div]:my-0 [&>pre]:my-0">
      {children}
    </TabsContent>
  );
}
