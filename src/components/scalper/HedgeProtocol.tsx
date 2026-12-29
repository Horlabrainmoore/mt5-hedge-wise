import { HEDGE_RULES } from "@/lib/scalper/playbook";
import { MicroLabel, Panel } from "./primitives";

const WHEN_NOT = [
  "Before or after a high-impact release — be flat, not hedged. The spread blow-out is the worst price to open the hedge.",
  "Inside module C, where a 0.8R fade against noise does not justify a second commission.",
  "In the last 30 minutes of any window — there is no time left for the release to do its job.",
  "When the original entry had no signal. A hedge cannot fix a trade that should never have been opened.",
  "While spread is above $0.25 or the ATR regime is above 3× median — manage only.",
];

const HedgeProtocol = () => (
  <div className="grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
    <Panel className="p-4">
      <h3 className="text-sm font-semibold text-foreground">Lock · release · break-even</h3>
      <p className="mt-1 text-pretty text-xs leading-relaxed text-muted-foreground">
        The hedge opens against the primary only after the trade is already wrong, and it never grows into a ladder.
        It reshapes the loss tail: continuation paths lose less, whipsaw paths pay a small insurance premium, and no
        path loses more than the original stop plus one commission.
      </p>
      <ol className="mt-4 space-y-0">
        {HEDGE_RULES.map((rule, index) => (
          <li key={rule.step} className="relative pl-9">
            <span className="absolute left-0 top-0 flex h-6 w-6 items-center justify-center rounded-full border border-accent/40 bg-accent/10 font-mono text-[10px] text-accent">
              {rule.step}
            </span>
            {index < HEDGE_RULES.length - 1 ? (
              <span className="absolute left-3 top-6 h-[calc(100%-1.5rem)] w-px bg-border" aria-hidden="true" />
            ) : null}
            <div className="pb-4">
              <h4 className="text-xs font-semibold text-foreground">{rule.title}</h4>
              <p className="mt-0.5 text-pretty text-xs leading-relaxed text-foreground/85">{rule.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </Panel>

    <div className="space-y-3">
      <Panel className="p-4">
        <MicroLabel>When not to hedge</MicroLabel>
        <ul className="mt-2 space-y-1.5">
          {WHEN_NOT.map((item) => (
            <li key={item} className="flex gap-2 text-xs leading-relaxed text-foreground/90">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <span className="text-pretty">{item}</span>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel className="border-accent/30 bg-accent/5 p-4">
        <MicroLabel className="text-accent">What the lock cannot do</MicroLabel>
        <p className="mt-1 text-pretty text-xs leading-relaxed text-foreground/90">
          A hedge does not turn a losing trade into a winner on average; it trades whipsaw cost for a smaller tail. Run
          the hedge engine off first, then on, and compare net expectancy after commissions on at least 200 trades
          before letting it trade live.
        </p>
      </Panel>
    </div>
  </div>
);

export default HedgeProtocol;
