import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchActiveMapPins } from "../services/publicApi";
import type { AuthUser, GeoJsonPinFeature, Locale } from "../types/api";
import { StitchHeader } from "../components/common/BrandHeader";

interface NotificationsPageProps {
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  user: AuthUser | null;
  onOpenAuth: (reason?: string, tab?: "CITIZEN" | "OFFICER") => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  locale,
  onLocaleChange,
  user,
  onOpenAuth,
}) => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"all" | "action" | "updates">("all");
  const [markedRead, setMarkedRead] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pins, setPins] = useState<GeoJsonPinFeature[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchActiveMapPins({
      minLat: 6.0,
      maxLat: 37.5,
      minLng: 68.0,
      maxLng: 98.0,
      zoom: 14,
    })
      .then((res) => {
        if (active) {
          const sorted = [...(res.features || [])].sort((a, b) =>
            String(b.properties.createdAt || "").localeCompare(String(a.properties.createdAt || ""))
          );
          setPins(sorted);
        }
      })
      .catch(() => {
        if (active) setPins([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2400);
  };

  const notifications = pins.map((pin) => {
    const p = pin.properties;
    const isVote = p.status === "PENDING_CITIZEN_VOTE";
    const isReopened = p.status === "REOPENED";
    const isWork =
      p.status === "WORK_ASSIGNED" ||
      p.status === "WORK_IN_PROGRESS" ||
      p.status === "REDIRECTED";
    return {
      id: p.semanticIssueId,
      category: isVote ? ("action" as const) : ("updates" as const),
      statusLabel: isVote
        ? "Action Needed"
        : isReopened
        ? "Reopened"
        : isWork
        ? "In Progress"
        : "Routed",
      dotColor: isVote
        ? "bg-secondary"
        : isReopened
        ? "bg-error"
        : isWork
        ? "bg-on-tertiary-container"
        : "bg-surface-tint",
      badgeTextColor: isVote
        ? "text-secondary"
        : isReopened
        ? "text-error"
        : isWork
        ? "text-on-tertiary-fixed-variant"
        : "text-surface-tint",
      iconBg: isVote
        ? "bg-secondary-container"
        : isReopened
        ? "bg-error-container"
        : isWork
        ? "bg-tertiary-fixed"
        : "bg-primary-fixed",
      iconColor: isVote
        ? "text-on-secondary-container"
        : isReopened
        ? "text-on-error-container"
        : isWork
        ? "text-on-tertiary-fixed-variant"
        : "text-on-primary-fixed-variant",
      icon: isVote
        ? "verified"
        : isReopened
        ? "replay"
        : isWork
        ? "engineering"
        : "alt_route",
      time: new Date(p.createdAt).toLocaleDateString(),
      title: isVote
        ? `Resolution Evidence Uploaded for ${p.semanticIssueId}`
        : `${p.subcategory} • ${p.semanticIssueId}`,
      body: isVote
        ? `Verify repair at ${p.reportedAddress} and cast your democratic vote.`
        : `Assigned to ${p.responsibleOffice} (${p.reportedAddress}).`,
      semanticId: p.semanticIssueId,
      isVerifyAction: isVote,
    };
  });

  const actionCount = notifications.filter((n) => n.category === "action").length;

  const visibleCards = notifications.filter((n) =>
    filter === "all" ? true : n.category === filter
  );

  return (
    <div className="bg-surface text-on-surface min-h-screen flex flex-col">
      <StitchHeader
        variant="tab"
        title="JanSetu"
        subtitle="Notifications"
        locale={locale}
        onLocaleChange={onLocaleChange}
        user={user}
        onOpenAuth={() => onOpenAuth()}
      />

      <main className="w-full max-w-2xl mx-auto px-4 pt-20 pb-24 space-y-4">
        {/* Exact Stitch Filter Tabs + Mark Read */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: "all", label: `All (${notifications.length})` },
              { id: "action", label: `Action Needed (${actionCount})` },
              { id: "updates", label: "Updates" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id as "all" | "action" | "updates")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                  filter === f.id
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container text-on-surface-variant"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setMarkedRead(true);
              triggerToast("All notifications marked as read");
            }}
            className="flex items-center gap-1 text-secondary text-xs font-semibold shrink-0 py-1.5 px-2 rounded-lg hover:bg-secondary-container/40"
          >
            <span className="material-symbols-outlined text-[18px]">
              done_all
            </span>
            <span>Mark read</span>
          </button>
        </div>

        {/* Notification Cards */}
        <div className="flex flex-col gap-3">
          {loading ? (
            <div className="rounded-xl bg-surface-container-lowest p-6 text-center text-xs text-on-surface-variant">
              Loading notifications...
            </div>
          ) : visibleCards.length === 0 ? (
            <div className="rounded-xl bg-surface-container-lowest p-6 text-center space-y-1">
              <p className="text-sm font-semibold text-on-surface">
                No notifications yet
              </p>
              <p className="text-xs text-on-surface-variant">
                Updates on issues you report or follow will appear here.
              </p>
            </div>
          ) : (
            visibleCards.map((card) => (
            <article
              key={card.id}
              onClick={() => navigate(`/issue/${card.semanticId}`)}
              className={`rounded-xl p-4 flex gap-3 items-start cursor-pointer transition-all ${
                markedRead
                  ? "bg-surface-container-low shadow-sm"
                  : card.isVerifyAction
                  ? "bg-surface-container-lowest shadow-md"
                  : "bg-surface-container-lowest shadow-sm"
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full ${card.iconBg} flex items-center justify-center shrink-0 mt-0.5`}
              >
                <span
                  className={`material-symbols-outlined text-[20px] ${card.iconColor}`}
                  style={
                    card.isVerifyAction
                      ? { fontVariationSettings: "'FILL' 1" }
                      : undefined
                  }
                >
                  {card.icon}
                </span>
              </div>

              <div className="flex flex-col flex-1 min-w-0 gap-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full ${card.dotColor} shrink-0`}
                    />
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wide ${card.badgeTextColor}`}
                    >
                      {card.statusLabel}
                    </span>
                  </div>
                  <span className="text-[11px] text-on-surface-variant shrink-0">
                    {card.time}
                  </span>
                </div>

                <h3 className="font-heading text-base font-semibold text-on-surface leading-snug">
                  {card.title}
                </h3>
                <p className="text-sm text-on-surface-variant">{card.body}</p>

                {card.isVerifyAction && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/vote/${card.semanticId}`);
                      }}
                      className="inline-flex items-center gap-1.5 bg-secondary text-on-secondary px-4 py-2 rounded-lg text-xs font-semibold shadow-sm hover:bg-on-secondary-fixed-variant transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        fact_check
                      </span>
                      <span>Verify Now</span>
                    </button>
                  </div>
                )}
              </div>
            </article>
            ))
          )}

          {/* You're all caught up footer card */}
          <div className="mt-2 bg-surface-container-low rounded-xl p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">
                check
              </span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-on-surface">
                You&apos;re all caught up
              </span>
              <span className="text-xs text-on-surface-variant">
                We&apos;ll send SMS &amp; PWA alerts whenever your local civic office updates your tickets.
              </span>
            </div>
          </div>
        </div>
      </main>

      {toastMsg && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-primary text-on-primary px-4 py-2 rounded-full shadow-lg text-xs font-semibold whitespace-nowrap">
          {toastMsg}
        </div>
      )}
    </div>
  );
};
