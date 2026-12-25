import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiClient, extractErrorMessage } from "../../lib/apiClient";
import type {
  MediaStatusResponse,
  MediaUploadAcceptedResponse,
  SellerProductSummaryDto,
} from "../../types/api";

interface TrackedMediaItem {
  productId: number;
  mediaId: number;
  fileName: string;
}

function statusBadgeClass(status: string): string {
  if (status === "Ready") return "badge badge-success";
  if (status === "Failed") return "badge badge-error";
  if (status === "Processing") return "badge badge-accent";
  return "badge badge-warning";
}

function MediaStatusRow({ item }: { item: TrackedMediaItem }) {
  const statusQuery = useQuery({
    queryKey: ["seller", "media-status", item.productId, item.mediaId],
    queryFn: async () => {
      const { data } = await apiClient.get<MediaStatusResponse>(
        `/seller/products/${item.productId}/media/${item.mediaId}/status`
      );
      return data;
    },
    refetchInterval: (query) => {
      const status = query.state.data?.processingStatus;
      if (status === "Ready" || status === "Failed") return false;
      return 3000;
    },
  });

  const data = statusQuery.data;
  const status = data?.processingStatus ?? "Pending";

  return (
    <tr>
      <td className="tabular">#{item.mediaId}</td>
      <td className="tabular">Product #{item.productId}</td>
      <td>{item.fileName}</td>
      <td>
        <span className={statusBadgeClass(status)}>{status}</span>
        {data?.failureReason ? (
          <div className="muted" style={{ color: "var(--color-error)", marginTop: 4 }}>
            {data.failureReason}
          </div>
        ) : null}
      </td>
      <td>
        {data?.thumbUrl || data?.cardUrl || data?.fullUrl || data?.videoUrl ? (
          <div className="actions-inline">
            {data.thumbUrl ? <a href={data.thumbUrl} target="_blank" rel="noreferrer">Thumb</a> : null}
            {data.cardUrl ? <a href={data.cardUrl} target="_blank" rel="noreferrer">Card</a> : null}
            {data.fullUrl ? <a href={data.fullUrl} target="_blank" rel="noreferrer">Full</a> : null}
            {data.videoUrl ? <a href={data.videoUrl} target="_blank" rel="noreferrer">Video</a> : null}
          </div>
        ) : (
          <span className="muted">Waiting for pythonWorker...</span>
        )}
      </td>
    </tr>
  );
}

export function SellerMediaPage() {
  const [productId, setProductId] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [tracked, setTracked] = useState<TrackedMediaItem[]>([]);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const productsQuery = useQuery({
    queryKey: ["seller", "products"],
    queryFn: async () => {
      const { data } = await apiClient.get<SellerProductSummaryDto[]>("/seller/products");
      return Array.isArray(data) ? data : [];
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      const pId = Number.parseInt(productId, 10);
      if (Number.isNaN(pId) || pId <= 0 || !selectedFile) {
        throw new Error("Select a product and a media file (JPEG/PNG/WebP max 10 MB, MP4 max 100 MB).");
      }
      const formData = new FormData();
      formData.append("file", selectedFile);

      const { data } = await apiClient.post<MediaUploadAcceptedResponse>(
        `/seller/products/${pId}/media`,
        formData
      );
      return { accepted: data, fileName: selectedFile.name };
    },
    onSuccess: ({ accepted, fileName }) => {
      setTracked((prev) => [
        { productId: accepted.productId, mediaId: accepted.mediaId, fileName },
        ...prev,
      ]);
      setSelectedFile(null);
      setFeedback({
        kind: "success",
        text: `Upload accepted (Media #${accepted.mediaId}, status: ${accepted.processingStatus}). Polling for completion...`,
      });
    },
    onError: (err) => {
      setFeedback({ kind: "error", text: extractErrorMessage(err, "Upload failed.") });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    uploadMutation.mutate();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Seller Studio</div>
          <h1 className="page-title">Media Uploader</h1>
          <p className="page-subtitle">
            Stream raw images (max 10 MB) or videos (max 100 MB) to R2/S3 and track async Pending → Processing → Ready / Failed status.
          </p>
        </div>
      </div>

      {feedback ? (
        <div className={`notice ${feedback.kind === "error" ? "notice-error" : "notice-success"}`}>
          {feedback.text}
        </div>
      ) : null}

      <form className="panel" onSubmit={handleSubmit}>
        <div className="panel-title">Upload Product Media</div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="media-product">Product *</label>
            <select
              id="media-product"
              className="select"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              required
            >
              <option value="">Select product...</option>
              {productsQuery.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.id} — {p.title}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="media-file">Image or Video File *</label>
            <input
              id="media-file"
              className="input"
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              required
            />
          </div>
          <div className="field" style={{ justifyContent: "flex-end" }}>
            <button type="submit" className="btn" disabled={uploadMutation.isPending}>
              {uploadMutation.isPending ? "Uploading..." : "Upload & Queue Processing"}
            </button>
          </div>
        </div>
      </form>

      <div className="panel">
        <div className="panel-title">Processing Queue Status (auto-polls every 3s)</div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Media ID</th>
                <th>Product</th>
                <th>File</th>
                <th>Status</th>
                <th>Generated Assets</th>
              </tr>
            </thead>
            <tbody>
              {tracked.length > 0 ? (
                tracked.map((item) => <MediaStatusRow key={`${item.productId}-${item.mediaId}`} item={item} />)
              ) : (
                <tr>
                  <td colSpan={5} className="muted">No uploads tracked in this session yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
