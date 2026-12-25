import { useQuery } from "@tanstack/react-query";
import { apiClient, extractErrorMessage } from "../../lib/apiClient";
import type { SettlementDto } from "../../types/api";
import { formatPaiseToInr } from "../../utils/money";

export function SellerSettlementsPage() {
  const settlementsQuery = useQuery({
    queryKey: ["seller", "settlements"],
    queryFn: async () => {
      const { data } = await apiClient.get<SettlementDto[]>("/seller/settlements");
      return Array.isArray(data) ? data : [];
    },
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Seller Studio</div>
          <h1 className="page-title">Settlements History</h1>
          <p className="page-subtitle">Read-only ledger view of your weekly payout statements.</p>
        </div>
      </div>

      <div className="panel">
        {settlementsQuery.isLoading ? (
          <p className="muted">Loading settlement history...</p>
        ) : settlementsQuery.isError ? (
          <div className="notice notice-error">
            {extractErrorMessage(settlementsQuery.error, "Unable to load settlement history.")}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Gross Sales</th>
                  <th>Commission</th>
                  <th>Fees</th>
                  <th>Refunds</th>
                  <th>Net Payout</th>
                  <th>Status</th>
                  <th>Payout Reference</th>
                  <th>Paid At</th>
                </tr>
              </thead>
              <tbody>
                {settlementsQuery.data && settlementsQuery.data.length > 0 ? (
                  settlementsQuery.data.map((s) => (
                    <tr key={s.id}>
                      <td className="tabular">#{s.id}</td>
                      <td className="tabular">{formatPaiseToInr(s.grossSalesPaise)}</td>
                      <td className="tabular">{formatPaiseToInr(s.commissionPaise)}</td>
                      <td className="tabular">{formatPaiseToInr(s.feesPaise)}</td>
                      <td className="tabular">{formatPaiseToInr(s.refundsPaise)}</td>
                      <td className="tabular"><strong>{formatPaiseToInr(s.netPayoutPaise)}</strong></td>
                      <td>
                        <span className={`badge ${s.status === "Paid" ? "badge-success" : "badge-warning"}`}>
                          {s.status}
                        </span>
                      </td>
                      <td>{s.payoutReference || "—"}</td>
                      <td className="muted">
                        {s.paidAt ? new Date(s.paidAt).toLocaleDateString("en-IN") : "Pending"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} className="muted">No settlements recorded yet.</td>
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
