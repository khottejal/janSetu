import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { extractApiError } from "../config/apiClient";
import { supportCivicIssue } from "../services/issueApi";
import { fetchActiveMapPins } from "../services/publicApi";
import type { AuthUser, GeoJsonPinFeature, Locale } from "../types/api";
import { StitchHeader } from "../components/common/BrandHeader";
import { StatusBadge } from "../components/common/StatusBadge";

interface MyActivityPageProps {
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  user: AuthUser | null;
  onOpenAuth: (reason?: string, tab?: "CITIZEN" | "OFFICER") => void;
  onApiError: (msg: string, code?: string, corrId?: string) => void;
  refreshSignal: number;
}

export const MyActivityPage: React.FC<MyActivityPageProps> = ({
  locale,
  onLocaleChange,
  user,
  onOpenAuth,
  onApiError,
  refreshSignal,
}) => {
  const navigate = useNavigate();
  const [pins, setPins] = useState<GeoJsonPinFeature[]>([]);
  const [tab, setTab] = useState<"reports" | "supported" | "resolved">("reports");
  const [loading, setLoading] = useState(true);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchActiveMapPins({
        minLat: 17.5,
        maxLat: 19.6,
        minLng: 72.5,
        maxLng: 74.8,
        zoom: 14,
      });
      setPins(res.features);
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    } finally {
      setLoading(false);
    }
  }, [onApiError]);

  useEffect(() => {
    loadActivity();
  }, [loadActivity, refreshSignal]);

  const filtered = useMemo(() => {
    if (tab === "supported") {
      return pins.filter((p) => p.properties.supportCount >= 10);
    }
    if (tab === "resolved") {
      return pins.filter(
        (p) => p.properties.status === "PENDING_CITIZEN_VOTE"
      );
    }
    return pins;
  }, [pins, tab]);

  const handleSupport = async (
    e: React.MouseEvent,
    semanticId: string
  ) => {
    e.stopPropagation();
    if (!user) {
      onOpenAuth("Verify your +91 mobile number to +1 Support this issue.");
      return;
    }
    try {
      await supportCivicIssue(semanticId);
      await loadActivity();
    } catch (err) {
      const parsed = extractApiError(err);
      onApiError(parsed.message, parsed.code, parsed.correlationId);
    }
  };

  return (
    <div className="bg-surface text-on-surface min-h-screen flex flex-col">
      <StitchHeader
        variant="tab"
        title="JanSetu"
        subtitle="My Activity"
        locale={locale}
        onLocaleChange={onLocaleChange}
        user={user}
        onOpenAuth={() => onOpenAuth()}
      />

      <main className="w-full max-w-2xl mx-auto px-4 pt-20 pb-24 space-y-4">
        {/* Exact Stitch 3-Column Activity Summary Grid */}
        <section
          aria-label="Activity Summary"
          className="grid grid-cols-3 gap-2.5 w-full"
        >
          <div className="bg-surface-container-lowest rounded-xl p-3 shadow-sm flex flex-col items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
              <span className="material-symbols-outlined text-[18px]">
                campaign
              </span>
            </div>
            <div>
              <div className="font-heading text-[22px] font-semibold text-on-surface tabular-nums leading-tight">
                {pins.length}
              </div>
              <div className="text-[11px] font-medium text-on-surface-variant">
                Active Reports
              </div>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl p-3 shadow-sm flex flex-col items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-lg bg-secondary-container flex items-center justify-center text-on-secondary-container">
              <span className="material-symbols-outlined text-[18px]">
                thumb_up
              </span>
            </div>
            <div>
              <div className="font-heading text-[22px] font-semibold text-on-surface tabular-nums leading-tight">
                {pins.reduce((sum, p) => sum + p.properties.supportCount, 0)}
              </div>
              <div className="text-[11px] font-medium text-on-surface-variant">
                Issues Supported
              </div>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl p-3 shadow-sm flex flex-col items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-lg bg-tertiary-fixed flex items-center justify-center text-on-tertiary-fixed-variant">
              <span className="material-symbols-outlined text-[18px]">
                verified
              </span>
            </div>
            <div>
              <div className="font-heading text-[22px] font-semibold text-on-surface tabular-nums leading-tight">
                {
                  pins.filter(
                    (p) => p.properties.status === "PENDING_CITIZEN_VOTE"
                  ).length
                }
              </div>
              <div className="text-[11px] font-medium text-on-surface-variant">
                Verify Ready
              </div>
            </div>
          </div>
        </section>

        {/* Exact Stitch 3-Tab Segmented Switcher */}
        <section aria-label="Filter Activity" className="w-full">
          <div
            className="bg-surface-container-low p-1 rounded-xl grid grid-cols-3 gap-1"
            role="tablist"
          >
            {(
              [
                { id: "reports", label: "My Reports" },
                { id: "supported", label: "Supported Issues" },
                { id: "resolved", label: "Verify Queue" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`h-11 rounded-lg text-xs font-semibold flex items-center justify-center transition-all ${
                  tab === t.id
                    ? "bg-surface-container-lowest text-primary shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        {/* Exact Stitch Issue Cards List */}
        <section className="flex flex-col gap-3 w-full">
          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 rounded-xl bg-surface-container" />
              ))}
            </div>
          ) : (
            filtered.map((pin) => (
              <article
                key={pin.properties.semanticIssueId}
                onClick={() =>
                  navigate(`/issue/${pin.properties.semanticIssueId}`)
                }
                className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex gap-4 items-start cursor-pointer hover:shadow-md transition-shadow"
              >
                <img
                  src={pin.properties.thumbnailUrl}
                  alt={pin.properties.subcategory}
                  className="w-20 h-20 rounded-lg object-cover shrink-0 bg-surface-container"
                />
                <div className="flex flex-col flex-1 min-w-0 gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-on-surface-variant tracking-wide truncate">
                      {pin.properties.semanticIssueId}
                    </span>
                    <StatusBadge status={pin.properties.status} compact />
                  </div>

                  <h3 className="font-heading text-base font-semibold text-on-surface truncate">
                    {pin.properties.subcategory}
                  </h3>

                  <div className="flex items-center gap-1 text-on-surface-variant">
                    <span className="material-symbols-outlined text-[15px] shrink-0">
                      location_on
                    </span>
                    <span className="text-xs truncate">
                      {pin.properties.reportedAddress}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={(e) =>
                        handleSupport(e, pin.properties.semanticIssueId)
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-container-low text-on-surface-variant hover:bg-secondary-container hover:text-on-secondary-container text-xs font-semibold transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        arrow_upward
                      </span>
                      <span className="tabular-nums">
                        {pin.properties.supportCount} supporters
                      </span>
                    </button>

                    <span className="text-[11px] font-medium text-on-surface-variant">
                      AI SLA {pin.properties.aiEstimatedHours}h
                    </span>
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
};
