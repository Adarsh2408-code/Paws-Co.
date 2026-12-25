import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, extractErrorMessage } from "../../lib/apiClient";
import type { SellerProfileDto } from "../../types/api";

const STATUS_OPTIONS = ["", "Submitted", "UnderReview", "Approved", "Rejected", "Suspended"];

function badgeClass(status: string): string {
  const s = status.toLowerCase();
  if (s === "approved") return "badge badge-success";
  if (s === "rejected" || s === "suspended") return "badge badge-error";
  if (s === "submitted" || s === "underreview") return "badge badge-warning";
  return "badge";
}

export function AdminSellersPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const sellersQuery = useQuery({
    queryKey: ["admin", "sellers", statusFilter],
    queryFn: async () => {
      const params = statusFilter ? { status: statusFilter } : undefined;
      const { data } = await apiClient.get<SellerProfileDto[]>("/admin/sellers", { params });
      return Array.isArray(data) ? data : [];
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, action, reason }: { id: number; action: "approve" | "suspend" | "reject"; reason?: string }) => {
      const { data } = await apiClient.post<SellerProfileDto>(`/admin/sellers/${id}/review`, {
        action,
        reason: reason?.trim() || undefined,
      });
      return data;
    },
    onSuccess: (updated) => {
      setFeedback({ kind: "success", text: `Seller "${updated.storeName}" updated to ${updated.kycStatus}.` });
      void queryClient.invalidateQueries({ queryKey: ["admin", "sellers"] });
    },
    onError: (err) => {
      setFeedback({ kind: "error", text: extractErrorMessage(err, "Failed to update seller KYC status.") });
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Admin Console</div>
          <h1 className="page-title">Seller KYC Approval Queue</h1>
          <p className="page-subtitle">Review PAN, optional GSTIN, and pickup addresses before approving sellers.</p>
        </div>
        <div className="field">
          <label htmlFor="kyc-status-filter">Status Filter</label>
          <select
            id="kyc-status-filter"
            className="select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt || "all"} value={opt}>
                {opt || "All Statuses"}
              </option>
            ))}
          </select>
        </div>
      </div>

      {feedback ? (
        <div className={`notice ${feedback.kind === "error" ? "notice-error" : "notice-success"}`}>
          {feedback.text}
        </div>
      ) : null}

      <div className="panel">
        {sellersQuery.isLoading ? (
          <p className="muted">Loading sellers...</p>
        ) : sellersQuery.isError ? (
          <div className="notice notice-error">
            {extractErrorMessage(sellersQuery.error, "Unable to fetch seller KYC queue.")}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Store</th>
                  <th>PAN / GSTIN</th>
                  <th>Pickup Address</th>
                  <th>Status</th>
                  <th>Notes & Actions</th>
                </tr>
              </thead>
              <tbody>
                {sellersQuery.data && sellersQuery.data.length > 0 ? (
                  sellersQuery.data.map((seller) => {
                    const addr = seller.pickupAddresses[0];
                    return (
                      <tr key={seller.id}>
                        <td>
                          <strong>{seller.storeName}</strong>
                          <div className="muted">#{seller.id} · {seller.slug}</div>
                        </td>
                        <td>
                          <div>PAN: {seller.panMasked || "—"}</div>
                          <div className="muted">GSTIN: {seller.gstinMasked || "Not provided"}</div>
                        </td>
                        <td>
                          {addr ? (
                            <>
                              <div>{addr.addressLine1}</div>
                              <div className="muted">
                                {addr.city}, {addr.state} {addr.pincode}
                              </div>
                            </>
                          ) : (
                            <span className="muted">No pickup address</span>
                          )}
                        </td>
                        <td>
                          <span className={badgeClass(seller.kycStatus)}>{seller.kycStatus}</span>
                          {seller.kycRejectionReason ? (
                            <div className="muted" style={{ marginTop: 6 }}>
                              Note: {seller.kycRejectionReason}
                            </div>
                          ) : null}
                        </td>
                        <td style={{ minWidth: 250 }}>
                          <div className="field" style={{ marginBottom: 8 }}>
                            <input
                              className="input"
                              placeholder="Review note / reason"
                              value={notesById[seller.id] ?? ""}
                              onChange={(e) =>
                                setNotesById((prev) => ({ ...prev, [seller.id]: e.target.value }))
                              }
                            />
                          </div>
                          <div className="actions-inline">
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              disabled={reviewMutation.isPending}
                              onClick={() =>
                                reviewMutation.mutate({
                                  id: seller.id,
                                  action: "approve",
                                  reason: notesById[seller.id],
                                })
                              }
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={reviewMutation.isPending}
                              onClick={() =>
                                reviewMutation.mutate({
                                  id: seller.id,
                                  action: "suspend",
                                  reason: notesById[seller.id],
                                })
                              }
                            >
                              Suspend
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="muted">
                      No sellers match this filter.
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
