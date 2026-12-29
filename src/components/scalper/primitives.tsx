import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionProps {
  id: string;
  step: string;
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}

export const Section = ({ id, step, eyebrow, title, intro, children }: SectionProps) => (
  <section id={id} className="scroll-mt-24 space-y-3" aria-labelledby={`${id}-title`}>
    <header className="space-y-1">
      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        <span className="text-accent">{step}</span>
        <span className="h-px w-5 bg-border" aria-hidden="true" />
        <span>{eyebrow}</span>
      </div>
      <h2 id={`${id}-title`} className="text-balance text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
        {title}
      </h2>
      {intro ? <p className="max-w-3xl text-pretty text-sm leading-relaxed text-muted-foreground">{intro}</p> : null}
    </header>
    {children}
  </section>
);

export const Panel = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn("rounded-lg border border-border bg-card", className)}>{children}</div>
);

export const MicroLabel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn("font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground", className)}>
    {children}
  </span>
);

export const RuleList = ({ items, marker = "dot" }: { items: string[]; marker?: "dot" | "num" }) => (
  <ul className="space-y-1.5">
    {items.map((item, index) => (
      <li key={item} className="flex gap-2 text-xs leading-relaxed text-foreground/90">
        {marker === "num" ? (
          <span className="mt-px font-mono text-[10px] text-accent" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
        ) : (
          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" aria-hidden="true" />
        )}
        <span className="text-pretty">{item}</span>
      </li>
    ))}
  </ul>
);
