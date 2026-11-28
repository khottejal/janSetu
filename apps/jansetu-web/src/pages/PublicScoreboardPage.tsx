import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import "leaflet.heat";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { extractApiError } from "../config/apiClient";
import { fetchPublicScoreboard } from "../services/publicApi";
import type { AuthUser, Locale, ScoreboardData } from "../types/api";
import { StitchHeader } from "../components/common/BrandHeader";

interface PublicScoreboardPageProps {
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  user: AuthUser | null;
  onOpenAuth: (reason?: string, tab?: "CITIZEN" | "OFFICER") => void;
  onApiError: (msg: string, code?: string, corrId?: string) => void;
}

const ScoreboardHeatmapLayer: React.FC<{
  points: ScoreboardData["heatmapPoints"];
  center: [number, number];
}> = ({ points, center }) => {
  const map = useMap();

  useEffect(() => {
    map.setView(center, 12);
  }, [center, map]);

  useEffect(() => {
    if (!points.length) return;
    const heatCoords = points.map(
      (p) => [p.lat, p.lng, p.intensity] as [number, number, number]
    );
    const layer = (
      L as unknown as {
        heatLayer: (
          pts: Array<[number, number, number]>,
          opts: Record<string, unknown>
        ) => L.Layer;
      }
    ).heatLayer(heatCoords, {
      radius: 30,
      blur: 22,
      maxZoom: 15,
      gradient: { 0.3: "#006a61", 0.65: "#f59e0b", 1.0: "#ba1a1a" },
    });
    layer.addTo(map);
    return () => {
      map.removeLayer(layer);
    };
  }, [map, points]);

  return null;
};

export const PublicScoreboardPage: React.FC<PublicScoreboardPageProps> = ({
  locale,
  onLocaleChange,
  user,
  onOpenAuth,
  onApiError,
}) => {
  const navigate = useNavigate();

  const [districtCode, setDistrictCode] = useState<"MUM" | "SAT">("MUM");
  const [data, setData] = useState<ScoreboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<
    "slaCompliancePercent" | "citizenApprovalPercent"
  >("slaCompliancePercent");
  const [repQuery, setRepQuery] = useState("");
  const [activeCluster, setActiveCluster] = useState<{
    title: string;
    desc: string;
  }>({
    title: "MG Road & SV Road Corridor",
    desc: "42 active reports • Roads & Drainage",
  });
  const [isTracked, setIsTracked] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublicScoreboard(districtCode)
      .then((res) => {
        if (!active) return;
        setData(res);
        setActiveCluster(
          districtCode === "SAT"
            ? {
                title: "Barad GP & Phaltan ST Road",
                desc: "18 active reports • Rural Culverts & Water",
              }
            : {
                title: "MG Road & SV Road Corridor",
                desc: "42 active reports • Roads & Drainage",
              }
        );
      })
      .catch((err) => {
        const parsed = extractApiError(err);
        onApiError(parsed.message, parsed.code, parsed.correlationId);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [districtCode, onApiError]);

  const sortedTable = useMemo(() => {
    if (!data) return [];
    return [...data.departmentTable].sort((a, b) => b[sortBy] - a[sortBy]);
  }, [data, sortBy]);

  const filteredReps = useMemo(() => {
    if (!data) return [];
    if (!repQuery.trim()) return data.representatives;
    const q = repQuery.toLowerCase();
    return data.representatives.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.constituency.toLowerCase().includes(q)
    );
  }, [data, repQuery]);

  const mapCenter: [number, number] =
    districtCode === "SAT" ? [17.9912, 74.4321] : [19.115, 72.855];

  const barPalette = [
    "bg-primary",
    "bg-secondary",
    "bg-on-tertiary-fixed-variant",
    "bg-surface-tint",
    "bg-error",
    "bg-primary-container",
  ];

  return (
    <div className="bg-surface text-on-surface min-h-screen flex flex-col">
      <StitchHeader
        variant="stack"
        title="Public Dashboard"
        locale={locale}
        onLocaleChange={onLocaleChange}
        user={user}
        onBack={() => navigate("/")}
        onOpenAuth={() => onOpenAuth()}
      />

      <main className="w-full max-w-5xl mx-auto px-4 pt-20 pb-24 space-y-4">
        {/* Exact Stitch Header & Live Edge Cache Pill (public_dashboard.png) */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
              Civic Intelligence
            </span>
            <h2 className="font-heading text-[22px] font-semibold text-on-surface leading-tight">
              Public Accountability
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed text-[11px] font-semibold shadow-sm">
            <span className="w-2 h-2 rounded-full bg-on-tertiary-fixed-variant animate-pulse" />
            15s Live Edge Cache
          </span>
        </div>

        {/* Exact Stitch Filter Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          <button
            type="button"
            onClick={() =>
              setDistrictCode((d) => (d === "MUM" ? "SAT" : "MUM"))
            }
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold shadow-sm active:scale-95"
          >
            <span className="material-symbols-outlined text-[16px]">
              location_city
            </span>
            <span>
              {districtCode === "MUM" ? "Mumbai (BMC)" : "Satara Rural (ZP)"}
            </span>
            <span className="material-symbols-outlined text-[16px] opacity-80">
              expand_more
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              setDistrictCode((d) => (d === "MUM" ? "SAT" : "MUM"))
            }
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-lowest text-on-surface text-xs font-semibold shadow-sm"
          >
            <span className="material-symbols-outlined text-[16px] text-secondary">
              my_location
            </span>
            <span>
              {districtCode === "MUM"
                ? "Andheri West (Ward K-West)"
                : "Phaltan Block (Barad GP)"}
            </span>
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
              expand_more
            </span>
          </button>

          <span className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-lowest text-on-surface text-xs font-semibold shadow-sm">
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
              calendar_today
            </span>
            <span>Last 30 Days</span>
          </span>
        </div>

        {loading || !data ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-xl bg-surface-container" />
            ))}
          </div>
        ) : (
          <>
            {/* Exact Stitch 2x2 Metric Cards Grid (public_dashboard.png) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    Active Unresolved
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-primary-fixed text-on-primary-fixed flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">
                      assignment
                    </span>
                  </div>
                </div>
                <span className="font-heading text-[28px] font-bold text-on-surface tabular-nums">
                  {data.kpis.activeUnresolved}
                </span>
              </div>

              <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    Tier-4 Escalated
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-error-container text-on-error-container flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">
                      error
                    </span>
                  </div>
                </div>
                <span className="font-heading text-[28px] font-bold text-error tabular-nums">
                  {data.kpis.activeTier4Escalations}
                </span>
              </div>

              <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    AI SLA Compliance
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">
                      engineering
                    </span>
                  </div>
                </div>
                <span className="font-heading text-[28px] font-bold text-on-tertiary-fixed-variant tabular-nums">
                  {data.kpis.aiSlaCompliancePercent}%
                </span>
              </div>

              <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    Citizen Closed
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center">
                    <span
                      className="material-symbols-outlined text-[18px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      check_circle
                    </span>
                  </div>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-heading text-[28px] font-bold text-secondary tabular-nums">
                    {data.kpis.citizenVerifiedClosed}
                  </span>
                  <span className="text-[11px] font-semibold text-on-secondary-container bg-secondary-container px-1.5 py-0.5 rounded-full">
                    &gt;50% Vote
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Civic Hotspot Heatmap + Department Distribution (50/50 Desktop, Stacked Mobile) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Exact Stitch Civic Hotspot Heatmap Card */}
              <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-heading text-base font-semibold text-on-surface">
                      Civic Hotspot Heatmap
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      CLOSED &amp; DISCARDED issues strictly excluded (FR-5.5)
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-primary text-[11px] font-semibold">
                    <span className="material-symbols-outlined text-[14px]">
                      layers
                    </span>
                    Live
                  </span>
                </div>

                <div className="relative w-full h-56 rounded-xl overflow-hidden shadow-sm">
                  <MapContainer
                    center={mapCenter}
                    zoom={12}
                    zoomControl={false}
                    className="w-full h-full"
                  >
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <ScoreboardHeatmapLayer
                      points={data.heatmapPoints}
                      center={mapCenter}
                    />
                  </MapContainer>

                  {/* Interactive Stitch Cluster Overlays */}
                  <button
                    type="button"
                    onClick={() =>
                      setActiveCluster({
                        title:
                          districtCode === "SAT"
                            ? "Barad Village Link Road"
                            : "MG Road & SV Road Corridor",
                        desc: "42 active reports • Roads & Drainage",
                      })
                    }
                    className="absolute top-1/3 left-1/4 -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-10 h-10 rounded-full bg-error/25 animate-pulse"
                  >
                    <span className="w-6 h-6 rounded-full bg-error text-on-error text-[11px] font-bold flex items-center justify-center shadow-md">
                      42
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveCluster({
                        title:
                          districtCode === "SAT"
                            ? "Phaltan Block Market"
                            : "WEH Gundavali & Kurla LBS",
                        desc: "28 active reports • Highways & Water",
                      })
                    }
                    className="absolute top-1/2 left-2/3 -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-9 h-9 rounded-full bg-tertiary-fixed-dim/45"
                  >
                    <span className="w-6 h-6 rounded-full bg-on-tertiary-fixed-variant text-on-tertiary text-[11px] font-bold flex items-center justify-center shadow-md">
                      28
                    </span>
                  </button>

                  {/* Floating Cluster Info Pill */}
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 z-20 bg-surface-container-lowest/95 backdrop-blur-md rounded-lg px-3 py-2 shadow-md flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="material-symbols-outlined text-error text-[18px] shrink-0"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        local_fire_department
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-semibold text-on-surface truncate">
                          {activeCluster.title}
                        </span>
                        <span className="text-[11px] text-on-surface-variant truncate">
                          {activeCluster.desc}
                        </span>
                      </div>
                    </div>
                    <span className="material-symbols-outlined text-on-surface-variant text-[18px] shrink-0">
                      chevron_right
                    </span>
                  </div>
                </div>
              </div>

              {/* Exact Stitch Department-wise Distribution Horizontal Bar Card */}
              <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading text-base font-semibold text-on-surface">
                    Department SLA League Table
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setSortBy((s) =>
                        s === "slaCompliancePercent"
                          ? "citizenApprovalPercent"
                          : "slaCompliancePercent"
                      )
                    }
                    className="text-[11px] font-semibold text-secondary bg-surface-container-low px-2.5 py-1 rounded-full"
                  >
                    Sort:{" "}
                    {sortBy === "slaCompliancePercent"
                      ? "AI SLA %"
                      : "Citizen Vote %"}
                  </button>
                </div>

                <div className="flex flex-col gap-3">
                  {sortedTable.map((row, idx) => (
                    <div key={row.departmentCode} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-on-surface">
                          {row.departmentName}
                        </span>
                        <span className="font-semibold text-on-surface tabular-nums">
                          {row.slaCompliancePercent}% SLA{" "}
                          <span className="text-secondary font-normal">
                            ({row.citizenApprovalPercent}% Vote)
                          </span>
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-surface-container-low overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            barPalette[idx % barPalette.length]
                          }`}
                          style={{ width: `${row.slaCompliancePercent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                        <span>{row.activeCount} active</span>
                        <span>Avg fix: {row.avgResolutionHours}h</span>
                        {row.overdueOrTweetedCount > 0 && (
                          <span className="text-error font-semibold">
                            {row.overdueOrTweetedCount} Auto-Tweeted
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recharts Visual SLA Comparison */}
            <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-heading text-base font-semibold text-on-surface">
                  AI SLA vs Citizen Approval Rate (%)
                </h3>
                <span className="text-xs text-on-surface-variant">
                  {data.districtName}
                </span>
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.departmentTable}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5eeff" />
                    <XAxis dataKey="departmentCode" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar
                      dataKey="slaCompliancePercent"
                      name="AI SLA %"
                      fill="#001b2e"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="citizenApprovalPercent"
                      name="Citizen Vote %"
                      fill="#006a61"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Exact Stitch Recurring Civic Problems + Representative Scorecard + Tier-4 Tweets */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left: Stitch Recurring Civic Problems + Elected Representative Scorecard */}
              <div className="space-y-4">
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-base font-semibold text-on-surface">
                      Recurring Civic Problems
                    </h3>
                    <span className="text-[11px] font-semibold text-error bg-error-container px-2.5 py-1 rounded-full">
                      High Priority
                    </span>
                  </div>

                  <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-error-container text-on-error-container flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[20px]">
                            warning
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="font-heading text-sm font-semibold text-on-surface">
                            MG Road &amp; SV Road Junction
                          </div>
                          <div className="text-xs text-on-surface-variant">
                            DLP Recurrence Flagged • Reopened after rain
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsTracked((v) => !v)}
                        className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          isTracked
                            ? "bg-secondary text-on-secondary"
                            : "bg-surface-container-low text-primary"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {isTracked ? "check" : "notifications_active"}
                        </span>
                        <span>{isTracked ? "Tracking" : "Track"}</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between bg-surface-container-low rounded-lg px-3 py-2">
                      <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          trending_up
                        </span>
                        <span>Escalated to BMC Chief Engineer</span>
                      </div>
                      <span className="text-[11px] font-semibold text-secondary">
                        Ward K-West
                      </span>
                    </div>
                  </div>
                </div>

                {/* Elected Representative Scorecard (FR-5.4) */}
                <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-heading text-base font-semibold text-on-surface">
                      Elected Representative Scorecard
                    </h3>
                    <input
                      type="text"
                      value={repQuery}
                      onChange={(e) => setRepQuery(e.target.value)}
                      placeholder="Search MLA / Ward / GP..."
                      className="px-3 py-1.5 rounded-lg bg-surface-container-low text-xs focus:outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    {filteredReps.map((rep) => (
                      <div
                        key={rep.id}
                        className="p-3 rounded-lg bg-surface-container-low flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-on-surface truncate">
                            {rep.name}
                          </div>
                          <div className="text-[11px] text-on-surface-variant">
                            {rep.constituency} •{" "}
                            <span className="font-mono text-secondary">
                              {rep.handle}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-bold text-secondary tabular-nums">
                            {rep.resolutionRatePercent}% Resolved
                          </div>
                          <div className="text-[10px] text-on-surface-variant">
                            {rep.tier4AlertCount} X Alerts
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Tier-4 Social Escalation Feed */}
              <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-base font-semibold text-on-surface">
                    Recent Tier-4 Auto-Escalation Feed
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-primary text-on-primary text-[10px] font-bold">
                    Twitter / X
                  </span>
                </div>

                <div className="space-y-3">
                  {data.recentEscalations.map((post) => (
                    <div
                      key={post.semanticIssueId}
                      className="p-3.5 rounded-xl bg-surface-container-low space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-primary">
                          {post.semanticIssueId}
                        </span>
                        <a
                          href={post.tweetUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-secondary font-semibold hover:underline"
                        >
                          View Post ↗
                        </a>
                      </div>
                      <p className="text-xs text-on-surface leading-relaxed">
                        {post.text}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {post.handlesTagged.map((h) => (
                          <span
                            key={h}
                            className="px-2 py-0.5 rounded bg-surface-container-lowest text-secondary font-mono text-[10px] font-semibold"
                          >
                            {h}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
