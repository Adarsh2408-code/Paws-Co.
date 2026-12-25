import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, extractErrorMessage } from "../../lib/apiClient";
import type { SubOrderDto } from "../../types/api";
import { formatPaiseToInr } from "../../utils/money";

const STATUSES = ["", "PendingConfirmation", "Confirmed", "Packed", "Shipped", "Delivered", "ReturnRequested"];

export function SellerOrdersPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [awbById, setAwbById] = useState<Record<number, string>>({});
  const [courierById, setCourierById] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const ordersQuery = useQuery({
    queryKey: ["seller", "suborders", statusFilter],
    queryFn: async () => {
      const params = statusFilter ? { status: statusFilter } : undefined;
      const { data } = await apiClient.get<SubOrderDto[]>("/seller/suborders", { params });
      return Array.isArray(data) ? data : [];
    },
  });

  const actionMutation = useMutation({
    mutationFn: async ({
      id,
      action,
      awb,
      courierName,
    }: {
      id: number;
      action: "confirm" | "pack" | "ship";
      awb?: string;
      courierName?: string;
    }) => {
      const body = action === "ship" ? { awb: awb?.trim() || undefined, courierName: courierName?.trim() || undefined } : {};
      const { data } = await apiClient.post<SubOrderDto>(`/seller/suborders/${id}/${action}`, body);
      return data;
    },
    onSuccess: (updated) => {
      setFeedback({ kind: "success", text: `SubOrder #${updated.id} moved to ${updated.status}.` });
      void queryClient.invalidateQueries({ queryKey: ["seller", "suborders"] });
    },
    onError: (err) => setFeedback({ kind: "error", text: extractErrorMessage(err, "Order action failed.") }),
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Seller Studio</div>
          <h1 className="page-title">SubOrder Fulfillment</h1>
          <p className="page-subtitle">Confirm, pack, and ship orders with manual or auto-generated AWB numbers.</p>
        </div>
        <div className="field">
          <label htmlFor="order-status">Status</label>
          <select
            id="order-status"
            className="select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUSES.map((s) => (
              <option key={s || "all"} value={s}>
                {s || "All Statuses"}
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
        {ordersQuery.isLoading ? (
          <p className="muted">Loading sub-orders...</p>
        ) : ordersQuery.isError ? (
          <div className="notice notice-error">
            {extractErrorMessage(ordersQuery.error, "Unable to fetch sub-orders.")}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>SubOrder</th>
                  <th>Order ID</th>
                  <th>Subtotal</th>
                  <th>Status</th>
                  <th>AWB / Courier</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {ordersQuery.data && ordersQuery.data.length > 0 ? (
                  ordersQuery.data.map((so) => (
                    <tr key={so.id}>
                      <td className="tabular"><strong>#{so.id}</strong></td>
                      <td className="tabular">#{so.orderId}</td>
                      <td className="tabular">{formatPaiseToInr(so.subtotalPaise)}</td>
                      <td><span className="badge badge-accent">{so.status}</span></td>
                      <td>
                        {so.awb ? (
                          <div>
                            <strong>{so.awb}</strong>
                            <div className="muted">{so.courierName || "Courier"}</div>
                          </div>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td style={{ minWidth: 260 }}>
                        <div className="actions-inline">
                          {so.status === "PendingConfirmation" ? (
                            <button
                              type="button"
                              className="btn btn-sm"
                              disabled={actionMutation.isPending}
                              onClick={() => actionMutation.mutate({ id: so.id, action: "confirm" })}
                            >
                              Confirm
                            </button>
                          ) : null}
                          {so.status === "Confirmed" ? (
                            <button
                              type="button"
                              className="btn btn-sm"
                              disabled={actionMutation.isPending}
                              onClick={() => actionMutation.mutate({ id: so.id, action: "pack" })}
                            >
                              Pack
                            </button>
                          ) : null}
                          {so.status === "Packed" ? (
                            <div className="actions-inline" style={{ width: "100%" }}>
                              <input
                                className="input"
                                style={{ flex: 1, minWidth: 110 }}
                                placeholder="AWB (optional)"
                                value={awbById[so.id] ?? ""}
                                onChange={(e) => setAwbById((p) => ({ ...p, [so.id]: e.target.value }))}
                              />
                              <input
                                className="input"
                                style={{ flex: 1, minWidth: 95 }}
                                placeholder="Courier"
                                value={courierById[so.id] ?? "Delhivery"}
                                onChange={(e) => setCourierById((p) => ({ ...p, [so.id]: e.target.value }))}
                              />
                              <button
                                type="button"
                                className="btn btn-accent btn-sm"
                                disabled={actionMutation.isPending}
                                onClick={() =>
                                  actionMutation.mutate({
                                    id: so.id,
                                    action: "ship",
                                    awb: awbById[so.id],
                                    courierName: courierById[so.id],
                                  })
                                }
                              >
                                Ship
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="muted">No sub-orders found.</td>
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
