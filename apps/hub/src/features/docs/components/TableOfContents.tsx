import { AlignLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils.ts";

type TocHeading = {
  id: string;
  text: string;
  level: 2 | 3;
};

export function TableOfContents({ contentKey }: { contentKey: string }) {
  const [headings, setHeadings] = useState<TocHeading[]>([]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const container = document.querySelector("[data-docs-content]");
    if (!container) return;

    const collectHeadings = () => {
      const elements = Array.from(
        container.querySelectorAll<HTMLHeadingElement>("h2[id], h3[id]"),
      );
      const parsed: TocHeading[] = elements
        .map((el) => ({
          id: el.id,
          text: (el.textContent ?? "").replace(/#$/, "").trim(),
          level: (el.tagName === "H3" ? 3 : 2) as 2 | 3,
        }))
        .filter((h) => h.id && h.text);

      setHeadings(parsed);
      if (parsed.length > 0) {
        setActiveId((prev) =>
          parsed.some((item) => item.id === prev) ? prev : parsed[0].id,
        );
      }
    };

    collectHeadings();

    const mutationObserver = new MutationObserver(() => {
      collectHeadings();
    });
    mutationObserver.observe(container, { childList: true, subtree: true });

    return () => mutationObserver.disconnect();
  }, [contentKey]);

  useEffect(() => {
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              a.boundingClientRect.top - b.boundingClientRect.top,
          );
        if (visible.length > 0 && visible[0].target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-72px 0px -70% 0px",
        threshold: 0.1,
      },
    );

    for (const heading of headings) {
      const el = document.getElementById(heading.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  return (
    <nav aria-label="Nesta página" className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold tracking-tight text-foreground">
        <AlignLeft className="size-3.5 text-muted-foreground" aria-hidden />
        <span>Nesta página</span>
      </div>

      <ul className="relative space-y-1 border-l border-border text-[13px]">
        {headings.map((heading) => {
          const isActive = heading.id === activeId;
          return (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                onClick={() => setActiveId(heading.id)}
                className={cn(
                  "-ml-px block border-l-2 py-1 pr-2 leading-snug no-underline transition-colors",
                  heading.level === 3 ? "pl-5 text-xs" : "pl-3",
                  isActive
                    ? "border-primary font-medium text-primary"
                    : "border-transparent text-muted-foreground hover:border-line-hover hover:text-foreground",
                )}
              >
                {heading.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
