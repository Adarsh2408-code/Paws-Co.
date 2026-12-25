import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiClient, extractErrorMessage } from "../../lib/apiClient";
import type { SettlementDto } from "../../types/api";
import { formatPaiseToInr } from "../../utils/money";

export function AdminSettlementsPage() {
  const [drafts, setDrafts] = useState<SettlementDto[]>([]);
  const [payoutRefs, setPayoutRefs] = useState<Record<number, string>>({});
  const [manualId, setManualId] = useState("");
  const [manualRef, setManualRef] = useState("");
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const listQuery = useQuery({
    queryKey: ["admin", "settlements"],
    queryFn: async () => {
      try {
        const { data } = await apiClient.get<SettlementDto[]>("/admin/settlements");
        return Array.isArray(data) ? data : [];
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 404 || status === 405) return [];
        throw err;
      }
    },
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post<SettlementDto[]>("/admin/settlements/generate", {});
      return Array.isArray(data) ? data : [];
    },
    onSuccess: (created) => {
      setDrafts((prev) => {
        const seen = new Set(created.map((c) => c.id));
        return [...created, ...prev.filter((p) => !seen.has(p.id))];
      });
      setFeedback({
        kind: "success",
        text: `Generated ${created.length} weekly draft settlement(s).`,
      });
    },
    onError: (err) => {
      setFeedback({ kind: "error", text: extractErrorMessage(err, "Failed to generate draft settlements.") });
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: async ({ id, payoutReference }: { id: number; payoutReference: string }) => {
      const { data } = await apiClient.post<SettlementDto>(`/admin/settlements/${id}/mark-paid`, {
        payoutReference: payoutReference.trim(),
      });
      return data;
    },
    onSuccess: (updated) => {
      setDrafts((prev) => [updated, ...prev.filter((i) => i.id !== updated.id)]);
      setFeedback({
        kind: "success",
        text: `Settlement #${updated.id} marked Paid (Ref: ${updated.payoutReference}).`,
      });
    },
    onError: (err) => {
      setFeedback({ kind: "error", text: extractErrorMessage(err, "Failed to mark settlement as paid.") });
    },
  });

  const mergedRows = drafts.length > 0 ? drafts : (listQuery.data ?? []);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Admin Console</div>
          <h1 className="page-title">Settlements Console</h1>
          <p className="page-subtitle">Generate weekly seller payout drafts, inspect breakdowns, and mark payouts paid.</p>
        </div>
        <button
          type="button"
          className="btn"
          disabled={generateMutation.isPending}
          onClick={() => generateMutation.mutate()}
        >
          {generateMutation.isPending ? "Generating..." : "Generate Weekly Drafts"}
        </button>
      </div>

      {feedback ? (
        <div className={`notice ${feedback.kind === "error" ? "notice-error" : "notice-success"}`}>
          {feedback.text}
        </div>
      ) : null}

      <div className="panel">
        <div className="panel-title">Mark Settlement Paid by ID</div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="manual-settlement-id">Settlement ID</label>
            <input
              id="manual-settlement-id"
              className="input"
              type="number"
              min={1}
              value={manualId}
              onChange={(e) => setManualId(e.target.value)}
              placeholder="e.g. 5"
            />
          </div>
          <div className="field">
            <label htmlFor="manual-payout-ref">Payout Reference (UTR / NEFT)</label>
            <input
              id="manual-payout-ref"
              className="input"
              value={manualRef}
              onChange={(e) => setManualRef(e.target.value)}
              placeholder="UTR1234567890"
            />
          </div>
          <div className="field" style={{ justifyContent: "flex-end" }}>
            <button
              type="button"
              className="btn btn-success"
              disabled={markPaidMutation.isPending}
              onClick={() => {
                const id = Number.parseInt(manualId, 10);
                if (Number.isNaN(id) || id <= 0 || !manualRef.trim()) {
                  setFeedback({ kind: "error", text: "Provide a valid settlement ID and payout reference." });
                  return;
                }
                markPaidMutation.mutate({ id, payoutReference: manualRef });
              }}
            >
              Mark Paid
            </button>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">Settlement Breakdown</div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Seller</th>
                <th>Gross Sales</th>
                <th>Commission</th>
                <th>Fees</th>
                <th>Refunds</th>
                <th>Net Payout</th>
                <th>Status / Action</th>
              </tr>
            </thead>
            <tbody>
              {mergedRows.length > 0 ? (
                mergedRows.map((s) => (
                  <tr key={s.id}>
                    <td className="tabular">#{s.id}</td>
                    <td className="tabular">Seller #{s.sellerProfileId}</td>
                    <td className="tabular">{formatPaiseToInr(s.grossSalesPaise)}</td>
                    <td className="tabular">{formatPaiseToInr(s.commissionPaise)}</td>
                    <td className="tabular">{formatPaiseToInr(s.feesPaise)}</td>
                    <td className="tabular">{formatPaiseToInr(s.refundsPaise)}</td>
                    <td className="tabular"><strong>{formatPaiseToInr(s.netPayoutPaise)}</strong></td>
                    <td style={{ minWidth: 220 }}>
                      <span className={`badge ${s.status === "Paid" ? "badge-success" : "badge-warning"}`}>
                        {s.status}
                      </span>
                      {s.payoutReference ? (
                        <div className="muted" style={{ marginTop: 4 }}>Ref: {s.payoutReference}</div>
                      ) : (
                        <div className="actions-inline" style={{ marginTop: 6 }}>
                          <input
                            className="input"
                            placeholder="Payout ref"
                            value={payoutRefs[s.id] ?? ""}
                            onChange={(e) =>
                              setPayoutRefs((prev) => ({ ...prev, [s.id]: e.target.value }))
                            }
                          />
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={markPaidMutation.isPending}
                            onClick={() => {
                              const ref = payoutRefs[s.id]?.trim();
                              if (!ref) {
                                setFeedback({ kind: "error", text: "Enter a payout reference before marking paid." });
                                return;
                              }
                              markPaidMutation.mutate({ id: s.id, payoutReference: ref });
                            }}
                          >
                            Mark Paid
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="muted">
                    Click &ldquo;Generate Weekly Drafts&rdquo; to create draft settlements for delivered sub-orders.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
