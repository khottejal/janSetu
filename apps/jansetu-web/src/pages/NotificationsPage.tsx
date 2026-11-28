import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { AuthUser, Locale } from "../types/api";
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

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2400);
  };

  const notifications = [
    {
      id: "n2",
      category: "action" as const,
      statusLabel: "Action Needed",
      dotColor: "bg-secondary",
      badgeTextColor: "text-secondary",
      iconBg: "bg-secondary-container",
      iconColor: "text-on-secondary-container",
      icon: "verified",
      time: "38h left",
      title: "Resolution Evidence Uploaded for MUM-KW-RD-2026-0042",
      body: "JE Santosh Jadhav uploaded geofenced Before/After proof (1.2m). Cast your >50% democratic verification vote now.",
      semanticId: "MUM-KW-RD-2026-0042",
      isVerifyAction: true,
    },
    {
      id: "n1",
      category: "updates" as const,
      statusLabel: "In Progress",
      dotColor: "bg-on-tertiary-container",
      badgeTextColor: "text-on-tertiary-fixed-variant",
      iconBg: "bg-tertiary-fixed",
      iconColor: "text-on-tertiary-fixed-variant",
      icon: "engineering",
      time: "2 hours ago",
      title: "Work Started on MUM-NH48-RD-2026-0004",
      body: "NHAI Project Implementation Unit (WEH) delegated the highway expansion joint repair to JE Vikram Sawant.",
      semanticId: "MUM-NH48-RD-2026-0004",
    },
    {
      id: "n3",
      category: "updates" as const,
      statusLabel: "Routed",
      dotColor: "bg-surface-tint",
      badgeTextColor: "text-surface-tint",
      iconBg: "bg-primary-fixed",
      iconColor: "text-on-primary-fixed-variant",
      icon: "alt_route",
      time: "Yesterday",
      title: "Issue Routed to Satara Zilla Parishad",
      body: "Rural report SAT-PH-RD-2026-0008 (Barad GP Culvert) was AI-analysed and dispatched simultaneously to EE Rural Roads & BDO Phaltan.",
      semanticId: "SAT-PH-RD-2026-0008",
    },
    {
      id: "n4",
      category: "updates" as const,
      statusLabel: "Reopened",
      dotColor: "bg-error",
      badgeTextColor: "text-error",
      iconBg: "bg-error-container",
      iconColor: "text-on-error-container",
      icon: "replay",
      time: "2 hours ago",
      title: "Citizen Majority Rejected MUM-KW-DS-2026-0012",
      body: "75% voted Still Broken. Pin stays flashing red on the map and AI SLA timer has restarted.",
      semanticId: "MUM-KW-DS-2026-0012",
    },
  ];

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
              { id: "all", label: "All (4)" },
              { id: "action", label: "Action Needed (1)" },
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

        {/* Exact Stitch Notification Cards */}
        <div className="flex flex-col gap-3">
          {visibleCards.map((card) => (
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
          ))}

          {/* You're all caught up footer card (Stitch notifications.html) */}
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
                We&apos;ll send SMS &amp; PWA alerts whenever Ward K-West or Satara ZP updates your tickets.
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
