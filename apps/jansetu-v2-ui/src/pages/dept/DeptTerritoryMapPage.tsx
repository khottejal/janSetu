import React from "react";
import { PageHeader, StatusBadge } from "../../components/ui/Primitives";
import { CivicMap } from "../../components/shared/CivicMap";
import { OFFICES, ISSUES } from "../../data/mockData";

export const DeptTerritoryMapPage: React.FC = () => {
  const pins = [
    ...OFFICES.map((o) => ({
      id: o.id,
      label: `${o.name} (${o.code})`,
      sublabel: `Head: ${o.headName} · SLA ${o.slaCompliance}%`,
      lat: o.lat,
      lng: o.lng,
      color: o.status === "ACTIVE" ? "#2563EB" : "#D97706",
      radius: 10,
    })),
    ...ISSUES.map((i) => ({
      id: i.id,
      label: i.semanticId,
      sublabel: `${i.title} (${i.status})`,
      lat: i.lat,
      lng: i.lng,
      color: i.priority === "CRITICAL" ? "#DC2626" : "#059669",
      radius: 6,
    })),
  ];

  return (
    <div>
      <PageHeader
        title="District Territory & Coverage Map"
        subtitle="In-memory GeoJSON ward boundaries, NHAI highway overrides, and live office coverage."
        badge={<StatusBadge variant="blue">Leaflet + @turf/turf</StatusBadge>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 saas-card p-2 sm:p-3 min-w-0">
          <div className="h-[360px] lg:h-[540px] w-full">
            <CivicMap pins={pins} height="100%" zoom={12} />
          </div>
        </div>
        <div className="saas-card p-4 space-y-4 min-w-0">
          <div>
            <h3 className="text-sm font-semibold text-ink mb-2.5">Map Legend</h3>
            <div className="grid grid-cols-2 sm:grid-cols-1 gap-2.5 text-xs text-ink-variant">
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-primary shrink-0" /> <span>Active Ward Office</span></div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-warning shrink-0" /> <span>On-Watch Office</span></div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-danger shrink-0" /> <span>Critical Issue Pin</span></div>
              <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-success shrink-0" /> <span>Normal Issue Pin</span></div>
            </div>
          </div>
          <div className="border-t border-line pt-4">
            <h3 className="text-sm font-semibold text-ink mb-2">Coverage Zones</h3>
            <div className="space-y-2 lg:max-h-[360px] lg:overflow-y-auto pr-0.5">
              {OFFICES.map((o) => (
                <div key={o.id} className="p-2.5 rounded-lg bg-canvas border border-line text-xs min-w-0">
                  <div className="font-medium text-ink truncate">{o.name}</div>
                  <div className="text-ink-muted mt-0.5 flex items-center justify-between gap-2">
                    <span className="font-mono truncate">{o.code}</span>
                    <span className="whitespace-nowrap tabular-nums">{o.activeIssues} open</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
