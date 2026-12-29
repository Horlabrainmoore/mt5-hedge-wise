import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowLeft, Clock, Crosshair } from "lucide-react";
import SessionStrip from "@/components/scalper/SessionStrip";
import ModuleCards from "@/components/scalper/ModuleCards";
import TpSlEngine from "@/components/scalper/TpSlEngine";
import HedgeProtocol from "@/components/scalper/HedgeProtocol";
import TradePlanner, { type PlannerFields } from "@/components/scalper/TradePlanner";
import HedgePlanner from "@/components/scalper/HedgePlanner";
import ExnessNotes from "@/components/scalper/ExnessNotes";
import RiskGovernance from "@/components/scalper/RiskGovernance";
import EaBlueprint from "@/components/scalper/EaBlueprint";
import { Section } from "@/components/scalper/primitives";
import { OVERVIEW_POINTS } from "@/lib/scalper/playbook";
import { buildHedgePlan, buildTradePlan } from "@/lib/scalper/engine";

const NAV = [
  { id: "overview", label: "Method" },
  { id: "sessions", label: "Session map" },
  { id: "modules", label: "Modules" },
  { id: "auto-tp-sl", label: "Auto TP/SL" },
  { id: "hedge", label: "Hedge mode" },
  { id: "planner", label: "Planner" },
  { id: "exness", label: "Exness Zero" },
  { id: "risk", label: "Risk" },
  { id: "ea", label: "EA blueprint" },
];

const HERO_STATS = [
  { label: "Modules", value: "3", note: "Asia fade · London breakout · NY pullback" },
  { label: "Risk / trade", value: "0.25–0.5%", note: "commission counted inside R" },
  { label: "Targets", value: "1R → 1.8–2R", note: "half at TP1, then break-even + $0.13" },
  { label: "Hedge lock", value: "−0.8R", note: "one leg · 0.75R risk / 1.0R reward" },
];

const DEFAULT_FIELDS: PlannerFields = {
  moduleId: "A",
  direction: "long",
  equity: "2000",
  entry: "4072.45",
  atr: "0.80",
  spread: "0.12",
};

const parseNum = (raw: string) => {
  const parsed = Number.parseFloat(raw.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
};

const Scalper = () => {
  const [fields, setFields] = useState<PlannerFields>(DEFAULT_FIELDS);
  const [ratio, setRatio] = useState(0.5);

  const plan = useMemo(
    () =>
      buildTradePlan({
        moduleId: fields.moduleId,
        direction: fields.direction,
        equity: parseNum(fields.equity),
        entry: parseNum(fields.entry),
        atr: parseNum(fields.atr),
        spread: parseNum(fields.spread),
      }),
    [fields],
  );
  const hedge = useMemo(() => buildHedgePlan(plan, ratio), [plan, ratio]);
  const patchFields = (patch: Partial<PlannerFields>) => setFields((prev) => ({ ...prev, ...patch }));

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>
          <div className="flex min-w-0 items-center gap-2">
            <Activity className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate font-mono text-[11px] uppercase tracking-[0.16em] text-foreground">
              XAU M1 Scalper
            </span>
          </div>
          <span className="hidden font-mono text-[10px] uppercase tracking-wider text-muted-foreground sm:inline">
            Exness Zero · MT5
          </span>
        </div>
        <nav aria-label="Playbook sections" className="border-t border-border/70">
          <div className="mx-auto flex max-w-6xl gap-0.5 overflow-x-auto px-3 py-1 sm:px-5">
            {NAV.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="whitespace-nowrap rounded px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 pb-16 pt-5 sm:px-6">
        <section className="relative overflow-hidden rounded-xl border border-border panel-gradient p-5 sm:p-6" aria-labelledby="hero-title">
          <div className="grid-bg pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
          <div className="relative">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-accent">
              BrainPay · strategy playbook
            </p>
            <h1 id="hero-title" className="mt-3 text-balance font-bold leading-none tracking-tight text-foreground">
              <span className="block text-4xl sm:text-5xl">XAUUSD</span>
              <span className="mt-1.5 block text-2xl font-semibold tracking-tight sm:text-3xl">
                <span className="font-mono text-xl font-medium text-muted-foreground sm:text-2xl">M1</span> Session
                Scalper
              </span>
            </h1>
            <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
              One instrument, one timeframe, three session modules. Every entry arrives with an ATR-sized stop, scaled
              targets and a break-even that pays the commission — then a bounded hedge takes over at −0.8R. Built for an
              Exness Zero account on MT5.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href="#planner"
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                Size a trade
              </a>
              <a
                href="#sessions"
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/60 px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Session map
              </a>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
              {HERO_STATS.map((stat) => (
                <div key={stat.label} className="bg-background/80 p-3">
                  <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                    {stat.label}
                  </dt>
                  <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-foreground">{stat.value}</dd>
                  <dd className="mt-0.5 text-pretty text-[11px] leading-snug text-muted-foreground">{stat.note}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <Section
          id="overview"
          step="01"
          eyebrow="Method"
          title="A session-routed scalping system"
          intro="XAUUSD on the one-minute chart behaves like three different markets across the day. The playbook routes each part of the day to the module that fits its volatility, and keeps risk, stops and hedging on one shared engine."
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {OVERVIEW_POINTS.map((point) => (
              <article key={point.title} className="rounded-lg border border-border bg-card p-4">
                <h3 className="text-sm font-semibold text-foreground">{point.title}</h3>
                <p className="mt-1.5 text-pretty text-xs leading-relaxed text-muted-foreground">{point.body}</p>
              </article>
            ))}
          </div>
        </Section>

        <Section
          id="sessions"
          step="02"
          eyebrow="Session clock"
          title="The whole day, in server time"
          intro="Exness runs on UTC all year, so the MT5 chart clock is the UTC clock. Each block of the day has a state: trade, arm, half risk, manage only or stand down. Nothing new is opened outside a trade block."
        >
          <SessionStrip />
        </Section>

        <Section
          id="modules"
          step="03"
          eyebrow="Entry & exit rules"
          title="Three modules, one per volatility regime"
          intro="Module A trades the London open box break, module B buys pullbacks in the New York overlap trend, module C fades the Asian range. Rules are written for the long side; flip every direction for shorts."
        >
          <ModuleCards />
        </Section>

        <Section
          id="auto-tp-sl"
          step="04"
          eyebrow="Automatic TP / SL"
          title="Stops, targets and break-even set by rule"
          intro="The EA computes every level from ATR, spread and the account's stop rules before the order is sent, then manages the position on each tick. No level is ever placed by hand."
        >
          <TpSlEngine />
        </Section>

        <Section
          id="hedge"
          step="05"
          eyebrow="Hedge mode"
          title="A bounded lock, released on structure"
          intro="Hedging is a loss-containment protocol, not a recovery machine. The lock only opens after the trade is already at −0.8R and the structure has broken, and it is capped at one leg per trade."
        >
          <HedgeProtocol />
        </Section>

        <Section
          id="planner"
          step="06"
          eyebrow="Instrument"
          title="Size the trade, then size the lock"
          intro="Two linked calculators: the trade planner turns the current inputs into a full ticket, and the hedge planner shows what a lock does to that same ticket in R terms."
        >
          <div className="space-y-3">
            <TradePlanner fields={fields} onChange={patchFields} plan={plan} />
            <HedgePlanner plan={plan} hedge={hedge} ratio={ratio} onRatioChange={setRatio} />
          </div>
        </Section>

        <Section
          id="exness"
          step="07"
          eyebrow="Account"
          title="Exness Zero: what actually changes"
          intro="A raw-spread account moves the cost from the spread into a commission. The rules that touch money — sizing, break-even, spread gates, hedge margin — all adapt to that one fact."
        >
          <ExnessNotes />
        </Section>

        <Section
          id="risk"
          step="08"
          eyebrow="Governance"
          title="Risk limits and kill switches"
          intro="The system is only as good as the day it is willing to stop. These limits live in the EA and override every signal."
        >
          <RiskGovernance />
        </Section>

        <Section
          id="ea"
          step="09"
          eyebrow="Build & rollout"
          title="MT5 implementation blueprint"
          intro="What the Expert Advisor has to compute, store and refuse to do — plus the path from tester to demo to a live micro lot."
        >
          <EaBlueprint />
        </Section>

        <footer className="border-t border-border pt-5 text-[11px] leading-relaxed text-muted-foreground">
          <p className="max-w-3xl text-pretty">
            BrainPay XAUUSD M1 playbook. A rule-set is a specification, not a promise: backtest with real ticks and the
            Zero commission, forward-test on demo, then start at 0.01 lots. Nothing on this page is financial advice.
          </p>
        </footer>
      </main>
    </div>
  );
};

export default Scalper;
