import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, extractErrorMessage } from "../../lib/apiClient";
import type { ReturnRequestDto } from "../../types/api";
import { formatPaiseToInr } from "../../utils/money";

export function AdminReturnsPage() {
  const queryClient = useQueryClient();
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [manualId, setManualId] = useState("");
  const [manualNote, setManualNote] = useState("");
  const [reviewedItems, setReviewedItems] = useState<ReturnRequestDto[]>([]);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const returnsQuery = useQuery({
    queryKey: ["admin", "returns"],
    queryFn: async () => {
      try {
        const { data } = await apiClient.get<ReturnRequestDto[]>("/admin/returns");
        return Array.isArray(data) ? data : [];
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 404 || status === 405) return [];
        throw err;
      }
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, action, note }: { id: number; action: "approve" | "reject"; note?: string }) => {
      const { data } = await apiClient.post<ReturnRequestDto>(`/admin/returns/${id}/review`, {
        action,
        note: note?.trim() || undefined,
      });
      return data;
    },
    onSuccess: (updated) => {
      setReviewedItems((prev) => [updated, ...prev.filter((i) => i.id !== updated.id)]);
      setFeedback({
        kind: "success",
        text: `Return #${updated.id} updated to ${updated.status} (${formatPaiseToInr(updated.refundAmountPaise)}).`,
      });
      void queryClient.invalidateQueries({ queryKey: ["admin", "returns"] });
    },
    onError: (err) => {
      setFeedback({ kind: "error", text: extractErrorMessage(err, "Failed to review return request.") });
    },
  });

  const handleManualReview = (e: FormEvent, action: "approve" | "reject") => {
    e.preventDefault();
    const id = Number.parseInt(manualId, 10);
    if (Number.isNaN(id) || id <= 0) {
      setFeedback({ kind: "error", text: "Enter a valid numeric Return Request ID." });
      return;
    }
    reviewMutation.mutate({ id, action, note: manualNote });
  };

  const rows = returnsQuery.data && returnsQuery.data.length > 0 ? returnsQuery.data : reviewedItems;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Admin Console</div>
          <h1 className="page-title">Returns & Refunds Queue</h1>
          <p className="page-subtitle">Approve returns to trigger refunds and balanced ledger reversals, or reject invalid requests.</p>
        </div>
      </div>

      {feedback ? (
        <div className={`notice ${feedback.kind === "error" ? "notice-error" : "notice-success"}`}>
          {feedback.text}
        </div>
      ) : null}

      <div className="panel">
        <div className="panel-title">Review Return Request by ID</div>
        <form className="form-grid" onSubmit={(e) => handleManualReview(e, "approve")}>
          <div className="field">
            <label htmlFor="return-id">Return Request ID</label>
            <input
              id="return-id"
              className="input"
              type="number"
              min={1}
              value={manualId}
              onChange={(e) => setManualId(e.target.value)}
              placeholder="e.g. 12"
            />
          </div>
          <div className="field">
            <label htmlFor="return-note">Admin Note</label>
            <input
              id="return-note"
              className="input"
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
              placeholder="Optional refund / rejection note"
            />
          </div>
          <div className="field" style={{ justifyContent: "flex-end" }}>
            <div className="actions-inline">
              <button
                type="submit"
                className="btn btn-success"
                disabled={reviewMutation.isPending}
              >
                Approve & Refund
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={reviewMutation.isPending}
                onClick={(e) => handleManualReview(e, "reject")}
              >
                Reject
              </button>
            </div>
          </div>
        </form>
      </div>

      <div className="panel">
        <div className="panel-title">Return Requests</div>
        {returnsQuery.isLoading ? (
          <p className="muted">Loading returns queue...</p>
        ) : returnsQuery.isError ? (
          <div className="notice notice-error">
            {extractErrorMessage(returnsQuery.error, "Unable to load returns queue.")}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Return ID</th>
                  <th>SubOrder</th>
                  <th>Reason</th>
                  <th>Refund Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.length > 0 ? (
                  rows.map((item) => (
                    <tr key={item.id}>
                      <td className="tabular">#{item.id}</td>
                      <td className="tabular">#{item.subOrderId}</td>
                      <td>{item.reason}</td>
                      <td className="tabular"><strong>{formatPaiseToInr(item.refundAmountPaise)}</strong></td>
                      <td><span className="badge">{item.status}</span></td>
                      <td style={{ minWidth: 220 }}>
                        <input
                          className="input"
                          style={{ marginBottom: 6, width: "100%" }}
                          placeholder="Review note"
                          value={notesById[item.id] ?? ""}
                          onChange={(e) =>
                            setNotesById((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                        />
                        <div className="actions-inline">
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={reviewMutation.isPending}
                            onClick={() =>
                              reviewMutation.mutate({ id: item.id, action: "approve", note: notesById[item.id] })
                            }
                          >
                            Approve & Refund
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={reviewMutation.isPending}
                            onClick={() =>
                              reviewMutation.mutate({ id: item.id, action: "reject", note: notesById[item.id] })
                            }
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="muted">
                      No pending return items returned yet. Use the form above to review a return request by ID.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
