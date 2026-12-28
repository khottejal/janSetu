import React, { useState } from "react";
import { PageHeader, StatusBadge } from "../../components/ui/Primitives";
import { CivicMap } from "../../components/shared/CivicMap";
import { FIELD_OFFICERS, ISSUES } from "../../data/mockData";

type MapFilter = "ALL" | "OFFICERS" | "ISSUES";

export const OfficeTerritoryMapPage: React.FC = () => {
  const [filter, setFilter] = useState<MapFilter>("ALL");

  const officerPins = FIELD_OFFICERS.map((f) => ({
    id: f.id,
    label: `${f.name} (${f.role})`,
    sublabel: `${f.status.replace("_", " ")} · ${f.lastLocation}`,
    lat: f.lat,
    lng: f.lng,
    color: "#059669",
    radius: 10,
  }));

  const issuePins = ISSUES.map((i) => ({
    id: i.id,
    label: i.semanticId,
    sublabel: i.title,
    lat: i.lat,
    lng: i.lng,
    color: i.priority === "CRITICAL" ? "#DC2626" : "#2563EB",
    radius: 7,
  }));

  const pins =
    filter === "OFFICERS"
      ? officerPins
      : filter === "ISSUES"
        ? issuePins
        : [...officerPins, ...issuePins];

  return (
    <div>
      <PageHeader
        title="Territory & Live Field Map"
        subtitle="Live GPS positions of assigned JEs overlaid on open Ward K-West civic issues."
        badge={<StatusBadge variant="emerald" dot>Live Telemetry</StatusBadge>}
      />

      <div className="saas-card p-3 sm:p-3.5 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: "ALL", label: `All (${officerPins.length + issuePins.length})` },
              { id: "OFFICERS", label: `Officers (${officerPins.length})` },
              { id: "ISSUES", label: `Issues (${issuePins.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition whitespace-nowrap ${
                filter === tab.id
                  ? "bg-primary-soft text-primary-dark border-blue-200"
                  : "bg-white text-ink-variant border-line hover:bg-canvas"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 flex-wrap text-xs text-ink-variant">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            Field Officer
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
            Critical Issue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
            Standard Issue
          </span>
        </div>
      </div>

      <div className="saas-card p-3">
        <div className="h-[360px] sm:h-[560px] w-full">
          <CivicMap height="100%" zoom={13} pins={pins} />
        </div>
      </div>
    </div>
  );
};
