import React, { useState } from "react";
import { ArrowRight, CheckCircle2, XCircle, X } from "lucide-react";
import { PageHeader, StatusBadge } from "../../components/ui/Primitives";
import { TRANSFERS, type TransferRequest } from "../../data/mockData";

export const OfficeTransfersPage: React.FC = () => {
  const [transfers, setTransfers] = useState<TransferRequest[]>(TRANSFERS);
  const [toast, setToast] = useState<string | null>(null);

  const pendingCount = transfers.filter((t) => t.status === "PENDING").length;

  const updateStatus = (id: string, nextStatus: "APPROVED" | "REJECTED") => {
    const target = transfers.find((t) => t.id === id);
    setTransfers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: nextStatus } : t))
    );
    if (target) {
      setToast(
        nextStatus === "APPROVED"
          ? `Handover approved for ${target.issueSemanticId} → routed to ${target.toOffice}.`
          : `Handover declined for ${target.issueSemanticId}. Issue remains with ${target.fromOffice}.`
      );
    }
  };

  return (
    <div>
      <PageHeader
        title="Transfers & Dependencies"
        subtitle="Inter-office jurisdiction handovers (NHAI, DISCOM, Water) and blocked work items."
        badge={
          <StatusBadge variant={pendingCount > 0 ? "amber" : "emerald"} dot>
            {pendingCount > 0 ? `${pendingCount} Pending` : "All Caught Up"}
          </StatusBadge>
        }
      />

      {toast && (
        <div className="mb-4 p-3.5 rounded-xl bg-success-soft border border-success-border flex items-center justify-between gap-3 text-sm text-success-dark">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-success-dark/70 hover:text-success-dark shrink-0 p-0.5 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="space-y-3">
        {transfers.map((tr) => (
          <div key={tr.id} className="saas-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="mono-id whitespace-nowrap">{tr.issueSemanticId}</span>
                <StatusBadge variant="indigo">{tr.dependencyType.replace(/_/g, " ")}</StatusBadge>
                <StatusBadge
                  variant={
                    tr.status === "APPROVED"
                      ? "emerald"
                      : tr.status === "REJECTED"
                        ? "rose"
                        : "amber"
                  }
                  dot
                >
                  {tr.status}
                </StatusBadge>
              </div>
              <h3 className="text-sm font-semibold text-ink">{tr.issueTitle}</h3>
              <div className="flex items-center gap-2 text-xs text-ink-variant flex-wrap">
                <span className="font-medium">{tr.fromOffice} ({tr.fromDept})</span>
                <ArrowRight className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                <span className="font-medium text-primary">{tr.toOffice} ({tr.toDept})</span>
              </div>
              <p className="text-xs text-ink-muted">{tr.reason}</p>
            </div>
            {tr.status === "PENDING" && (
              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <button
                  onClick={() => updateStatus(tr.id, "REJECTED")}
                  className="saas-btn-secondary flex-1 sm:flex-none"
                >
                  <XCircle className="w-4 h-4 text-danger" /> Decline
                </button>
                <button
                  onClick={() => updateStatus(tr.id, "APPROVED")}
                  className="saas-btn-primary flex-1 sm:flex-none"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve Handover
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
