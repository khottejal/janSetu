import React, { useMemo, useState } from "react";
import { Cpu, Zap, ShieldCheck, AlertOctagon, Search, X } from "lucide-react";
import { PageHeader, StatCard, StatusBadge } from "../../components/ui/Primitives";
import { AI_AUDIT_LOGS, AIAuditLog } from "../../data/mockData";

type StageFilter = "ALL" | AIAuditLog["stage"];
type OutcomeFilter = "ALL" | AIAuditLog["outcome"];

const STAGE_FILTERS: { value: StageFilter; label: string }[] = [
  { value: "ALL", label: "All Stages" },
  { value: "REKOGNITION_GATE", label: "Rekognition" },
  { value: "SEMANTIC_CACHE", label: "Cache" },
  { value: "BEDROCK_CLAUDE", label: "Bedrock Claude" },
  { value: "GEMINI_FAILOVER", label: "Gemini Failover" },
  { value: "GIS_ROUTING", label: "GIS Routing" },
  { value: "AUTO_TWEET_CHECK", label: "Auto-Tweet" },
];

const OUTCOME_FILTERS: { value: OutcomeFilter; label: string }[] = [
  { value: "ALL", label: "All Outcomes" },
  { value: "ROUTED", label: "Routed" },
  { value: "FAILOVER_OK", label: "Failover OK" },
  { value: "CACHE_HIT", label: "Cache Hit" },
  { value: "FLAGGED", label: "Flagged" },
  { value: "OVERRIDDEN", label: "Overridden" },
];

export const AdminAIOversightPage: React.FC = () => {
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<StageFilter>("ALL");
  const [outcomeFilter, setOutcomeFilter] = useState<OutcomeFilter>("ALL");

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return AI_AUDIT_LOGS.filter((l) => {
      if (stageFilter !== "ALL" && l.stage !== stageFilter) return false;
      if (outcomeFilter !== "ALL" && l.outcome !== outcomeFilter) return false;
      if (!q) return true;
      return (
        l.semanticId.toLowerCase().includes(q) ||
        l.stage.toLowerCase().includes(q) ||
        l.model.toLowerCase().includes(q) ||
        l.prediction.toLowerCase().includes(q) ||
        l.outcome.toLowerCase().includes(q)
      );
    });
  }, [query, stageFilter, outcomeFilter]);

  const hasFilters = query.trim().length > 0 || stageFilter !== "ALL" || outcomeFilter !== "ALL";

  const clearFilters = () => {
    setQuery("");
    setStageFilter("ALL");
    setOutcomeFilter("ALL");
  };

  return (
    <div>
      <PageHeader
        title="Agentic AI Oversight & Audit Log"
        subtitle="Rekognition moderation gate, DynamoDB semantic cache, Bedrock Claude Haiku & Gemini 2.0 Flash failover telemetry."
        badge={<StatusBadge variant="indigo" dot>Screen A6 · Live</StatusBadge>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Primary Model" value="Claude 3 Haiku" hint="99.2% uptime" icon={Cpu} tone="blue" />
        <StatCard label="Failover Rate" value="0.8%" delta="Gemini 2.0 Flash" trend="up" icon={Zap} tone="amber" />
        <StatCard label="Cache Hit Rate" value="28.4%" hint="0ms LLM cost" icon={ShieldCheck} tone="emerald" />
        <StatCard label="Flagged / Overrides" value={4} hint="last 24h" icon={AlertOctagon} tone="rose" />
      </div>

      <div className="saas-card overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm font-semibold text-ink">Immutable AI Decision Ledger</h2>
            <StatusBadge variant="slate">{filteredLogs.length} events</StatusBadge>
          </div>
          <span className="text-xs text-ink-muted font-mono">JanSetuMasterTable · Audit Stream</span>
        </div>

        <div className="p-3.5 sm:p-4 border-b border-line bg-canvas/50 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by issue ID, model, stage, or prediction..."
              className="saas-input pl-9 pr-8 w-full bg-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-ink-muted mr-1">Stage:</span>
              {STAGE_FILTERS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStageFilter(opt.value)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap transition ${
                    stageFilter === opt.value
                      ? "bg-primary text-white border-primary"
                      : "bg-white text-ink-variant border-line hover:bg-canvas"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-ink-muted mr-1">Outcome:</span>
              {OUTCOME_FILTERS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setOutcomeFilter(opt.value)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap transition ${
                    outcomeFilter === opt.value
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-ink-variant border-line hover:bg-canvas"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-11 h-11 rounded-full bg-surface-sidebar text-ink-muted mx-auto flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink">No audit events match your filters</h3>
              <p className="text-xs text-ink-muted mt-1">
                Try clearing the search query or selecting a different stage or outcome.
              </p>
            </div>
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="saas-btn-secondary mx-auto">
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left border-collapse text-sm">
              <thead>
                <tr className="bg-canvas text-[11px] uppercase tracking-wider text-ink-muted border-b border-line whitespace-nowrap">
                  <th className="px-4 sm:px-5 py-3">Time</th>
                  <th className="px-4 py-3">Issue ID</th>
                  <th className="px-4 py-3">Stage / Model</th>
                  <th className="px-4 py-3">Prediction</th>
                  <th className="px-4 py-3 text-right">Latency</th>
                  <th className="px-4 py-3 text-right">Conf</th>
                  <th className="px-4 py-3">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {filteredLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-canvas">
                    <td className="px-4 sm:px-5 py-3 font-mono text-xs text-ink-muted whitespace-nowrap">{l.timestamp}</td>
                    <td className="px-4 py-3 whitespace-nowrap"><span className="mono-id">{l.semanticId}</span></td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono text-xs font-medium text-ink">{l.stage}</div>
                      <div className="text-[11px] text-ink-muted">{l.model}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-variant max-w-xs truncate">{l.prediction}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">{l.latencyMs}ms</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">{l.confidence}%</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge
                        variant={
                          l.outcome === "FLAGGED"
                            ? "rose"
                            : l.outcome === "FAILOVER_OK"
                              ? "amber"
                              : l.outcome === "OVERRIDDEN"
                                ? "indigo"
                                : "emerald"
                        }
                      >
                        {l.outcome}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
