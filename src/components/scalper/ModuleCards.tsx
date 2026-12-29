import { MODULE_IDS, MODULES } from "@/lib/scalper/engine";
import { MODULE_PLAYBOOK } from "@/lib/scalper/playbook";
import { MicroLabel, Panel, RuleList } from "./primitives";

const ModuleCards = () => (
  <div className="grid gap-3 lg:grid-cols-3">
    {MODULE_IDS.map((id) => {
      const mod = MODULES[id];
      const book = MODULE_PLAYBOOK[id];
      return (
        <article key={id} className="flex flex-col rounded-lg border border-border bg-card p-4">
          <header className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded border border-accent/40 bg-accent/10 font-mono text-xs font-semibold text-accent">
                  {id}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  {mod.code}
                </span>
              </div>
              <h3 className="mt-2 text-balance text-sm font-semibold text-foreground">{mod.name}</h3>
              <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{mod.window}</p>
            </div>
            <div className="text-right">
              <div className="font-mono text-lg font-semibold tabular-nums text-foreground">{mod.riskPct}%</div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">risk</div>
            </div>
          </header>

          <dl className="mt-3 grid grid-cols-4 gap-px overflow-hidden rounded-md border border-border bg-border text-center">
            <div className="bg-background/70 px-1 py-2">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Stop</dt>
              <dd className="font-mono text-[11px] font-medium tabular-nums text-loss">{mod.slAtr}×ATR</dd>
            </div>
            <div className="bg-background/70 px-1 py-2">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">TP1</dt>
              <dd className="font-mono text-[11px] font-medium tabular-nums text-primary">{mod.tp1R}R</dd>
            </div>
            <div className="bg-background/70 px-1 py-2">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">TP2</dt>
              <dd className="font-mono text-[11px] font-medium tabular-nums text-primary">
                {mod.tp2R > 0 ? `${mod.tp2R}R` : "—"}
              </dd>
            </div>
            <div className="bg-background/70 px-1 py-2">
              <dt className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Hedge</dt>
              <dd className="font-mono text-[11px] font-medium text-foreground">{mod.hedgeAllowed ? "on" : "off"}</dd>
            </div>
          </dl>

          <div className="mt-4 space-y-3">
            <div>
              <MicroLabel>Setup</MicroLabel>
              <div className="mt-1.5">
                <RuleList items={book.setup} />
              </div>
            </div>
            <div>
              <MicroLabel>{id === "C" ? "Entry — short at the high (mirror below)" : "Entry — long (mirror for short)"}</MicroLabel>
              <div className="mt-1.5">
                <RuleList items={book.entry} marker="num" />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div>
                <MicroLabel>Invalidation</MicroLabel>
                <div className="mt-1.5">
                  <RuleList items={book.invalidation} />
                </div>
              </div>
              <div>
                <MicroLabel>Management</MicroLabel>
                <div className="mt-1.5">
                  <RuleList items={book.management} />
                </div>
              </div>
            </div>
          </div>
        </article>
      );
    })}
    <Panel className="p-4 lg:col-span-3">
      <MicroLabel>Reading the three modules</MicroLabel>
      <p className="mt-1.5 max-w-4xl text-pretty text-xs leading-relaxed text-muted-foreground">
        Every rule is written for the long side; flip it for shorts. All three modules share the same engine — the auto
        TP/SL calculator sizes the stop from ATR and the risk budget, and the hedge protocol only changes what happens
        after the trade is already at −0.8R. If a module’s conditions are not met, there is no trade; the session clock
        then simply moves to the next window.
      </p>
    </Panel>
  </div>
);

export default ModuleCards;
