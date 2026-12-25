import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, extractErrorMessage } from "../../lib/apiClient";
import type { SellerProductSummaryDto } from "../../types/api";
import { formatPaiseToInr, parseInrToPaise } from "../../utils/money";

export function SellerProductsPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  // Create Product Form
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [species, setSpecies] = useState("dog");
  const [lifeStage, setLifeStage] = useState("adult");
  const [description, setDescription] = useState("");

  // Variant Add / Edit Form
  const [variantProductId, setVariantProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [sku, setSku] = useState("");
  const [variantTitle, setVariantTitle] = useState("");
  const [priceInr, setPriceInr] = useState("");
  const [mrpInr, setMrpInr] = useState("");
  const [stockQty, setStockQty] = useState("10");
  const [weightGrams, setWeightGrams] = useState("500");

  const productsQuery = useQuery({
    queryKey: ["seller", "products"],
    queryFn: async () => {
      const { data } = await apiClient.get<SellerProductSummaryDto[]>("/seller/products");
      return Array.isArray(data) ? data : [];
    },
  });

  const createProductMutation = useMutation({
    mutationFn: async () => {
      const catId = Number.parseInt(categoryId, 10);
      if (!title.trim() || Number.isNaN(catId) || catId <= 0) {
        throw new Error("Product title and valid Category ID are required.");
      }
      const { data } = await apiClient.post<SellerProductSummaryDto>("/seller/products", {
        title: title.trim(),
        categoryId: catId,
        brandId: null,
        description: description.trim() || null,
        species,
        lifeStage,
        breedSize: "all",
        dietaryTags: null,
      });
      return data;
    },
    onSuccess: (created) => {
      setTitle("");
      setDescription("");
      setFeedback({ kind: "success", text: `Created product #${created.id}: ${created.title}` });
      void queryClient.invalidateQueries({ queryKey: ["seller", "products"] });
    },
    onError: (err) => setFeedback({ kind: "error", text: extractErrorMessage(err, "Could not create product.") }),
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: "Draft" | "Active" | "Archived" }) => {
      const { data } = await apiClient.patch<SellerProductSummaryDto>(`/seller/products/${id}/status`, { status });
      return data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["seller", "products"] }),
    onError: (err) => setFeedback({ kind: "error", text: extractErrorMessage(err, "Could not update status.") }),
  });

  const saveVariantMutation = useMutation({
    mutationFn: async () => {
      const pId = Number.parseInt(variantProductId, 10);
      const pricePaise = parseInrToPaise(priceInr);
      const mrpPaise = mrpInr.trim() ? parseInrToPaise(mrpInr) : null;
      const stock = Number.parseInt(stockQty, 10);
      const weight = weightGrams.trim() ? Number.parseInt(weightGrams, 10) : null;

      if (Number.isNaN(pId) || pId <= 0 || !sku.trim() || !variantTitle.trim() || pricePaise === null || pricePaise <= 0 || Number.isNaN(stock) || stock < 0) {
        throw new Error("Provide valid Product ID, SKU, Variant Title, ₹ Price, and non-negative Stock.");
      }

      const payload = {
        sku: sku.trim(),
        title: variantTitle.trim(),
        pricePaise,
        mrpPaise,
        stockQuantity: stock,
        weightGrams: weight,
        isActive: true,
      };

      const vId = variantId.trim() ? Number.parseInt(variantId, 10) : null;
      if (vId && !Number.isNaN(vId)) {
        await apiClient.put(`/seller/products/${pId}/variants/${vId}`, payload);
        return { mode: "updated", pricePaise };
      }
      await apiClient.post(`/seller/products/${pId}/variants`, payload);
      return { mode: "created", pricePaise };
    },
    onSuccess: ({ mode, pricePaise }) => {
      setVariantId("");
      setSku("");
      setVariantTitle("");
      setPriceInr("");
      setMrpInr("");
      setFeedback({
        kind: "success",
        text: `Variant ${mode} at ${formatPaiseToInr(pricePaise)} (${pricePaise} paise).`,
      });
      void queryClient.invalidateQueries({ queryKey: ["seller", "products"] });
    },
    onError: (err) => setFeedback({ kind: "error", text: extractErrorMessage(err, "Could not save variant.") }),
  });

  const handleCreateProduct = (e: FormEvent) => {
    e.preventDefault();
    createProductMutation.mutate();
  };

  const handleSaveVariant = (e: FormEvent) => {
    e.preventDefault();
    saveVariantMutation.mutate();
  };

  const parsedPreviewPaise = parseInrToPaise(priceInr);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Seller Studio</div>
          <h1 className="page-title">Products & Variants</h1>
          <p className="page-subtitle">Manage catalog listings and SKUs. Prices are converted safely to integer paise.</p>
        </div>
      </div>

      {feedback ? (
        <div className={`notice ${feedback.kind === "error" ? "notice-error" : "notice-success"}`}>
          {feedback.text}
        </div>
      ) : null}

      <form className="panel" onSubmit={handleCreateProduct}>
        <div className="panel-title">Create New Product</div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="prod-title">Title *</label>
            <input id="prod-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="prod-cat">Category ID *</label>
            <input id="prod-cat" className="input" type="number" min={1} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="prod-species">Species</label>
            <select id="prod-species" className="select" value={species} onChange={(e) => setSpecies(e.target.value)}>
              <option value="dog">Dog</option>
              <option value="cat">Cat</option>
              <option value="bird">Bird</option>
              <option value="fish">Fish</option>
              <option value="smallpet">Small Pet</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="prod-stage">Life Stage</label>
            <select id="prod-stage" className="select" value={lifeStage} onChange={(e) => setLifeStage(e.target.value)}>
              <option value="puppykitten">Puppy / Kitten</option>
              <option value="adult">Adult</option>
              <option value="senior">Senior</option>
              <option value="allstages">All Stages</option>
            </select>
          </div>
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="prod-desc">Description</label>
          <textarea id="prod-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div style={{ marginTop: 12 }}>
          <button type="submit" className="btn" disabled={createProductMutation.isPending}>
            {createProductMutation.isPending ? "Creating..." : "Create Product"}
          </button>
        </div>
      </form>

      <form className="panel" onSubmit={handleSaveVariant}>
        <div className="panel-title">Add or Edit Variant (SKU / Price / Stock / Weight)</div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="var-prod">Product *</label>
            <select id="var-prod" className="select" value={variantProductId} onChange={(e) => setVariantProductId(e.target.value)} required>
              <option value="">Select product...</option>
              {productsQuery.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.id} — {p.title}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="var-id">Variant ID (optional to update)</label>
            <input id="var-id" className="input" type="number" min={1} value={variantId} onChange={(e) => setVariantId(e.target.value)} placeholder="Leave blank to add" />
          </div>
          <div className="field">
            <label htmlFor="var-sku">SKU *</label>
            <input id="var-sku" className="input" value={sku} onChange={(e) => setSku(e.target.value)} placeholder="PAWS-KIBBLE-1KG" required />
          </div>
          <div className="field">
            <label htmlFor="var-title">Variant Title *</label>
            <input id="var-title" className="input" value={variantTitle} onChange={(e) => setVariantTitle(e.target.value)} placeholder="1 kg Pack" required />
          </div>
          <div className="field">
            <label htmlFor="var-price">Price (₹) *</label>
            <input id="var-price" className="input" value={priceInr} onChange={(e) => setPriceInr(e.target.value)} placeholder="599.00" required />
            {parsedPreviewPaise !== null ? (
              <span className="muted tabular">Stored as {parsedPreviewPaise} paise</span>
            ) : null}
          </div>
          <div className="field">
            <label htmlFor="var-mrp">MRP (₹, optional)</label>
            <input id="var-mrp" className="input" value={mrpInr} onChange={(e) => setMrpInr(e.target.value)} placeholder="699.00" />
          </div>
          <div className="field">
            <label htmlFor="var-stock">Stock Qty *</label>
            <input id="var-stock" className="input" type="number" min={0} value={stockQty} onChange={(e) => setStockQty(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="var-weight">Weight (grams)</label>
            <input id="var-weight" className="input" type="number" min={0} value={weightGrams} onChange={(e) => setWeightGrams(e.target.value)} />
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <button type="submit" className="btn btn-accent" disabled={saveVariantMutation.isPending}>
            {saveVariantMutation.isPending ? "Saving..." : variantId ? "Update Variant" : "Add Variant"}
          </button>
        </div>
      </form>

      <div className="panel">
        <div className="panel-title">Your Catalog</div>
        {productsQuery.isLoading ? (
          <p className="muted">Loading products...</p>
        ) : productsQuery.isError ? (
          <div className="notice notice-error">
            {extractErrorMessage(productsQuery.error, "Unable to load seller products.")}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Product</th>
                  <th>Min Price</th>
                  <th>Variants</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {productsQuery.data && productsQuery.data.length > 0 ? (
                  productsQuery.data.map((product) => (
                    <tr key={product.id}>
                      <td className="tabular">#{product.id}</td>
                      <td>
                        <strong>{product.title}</strong>
                        <div className="muted">{product.slug}</div>
                      </td>
                      <td className="tabular"><strong>{formatPaiseToInr(product.minPricePaise)}</strong></td>
                      <td className="tabular">{product.activeVariantCount}</td>
                      <td>
                        <span className={`badge ${product.status === "Active" ? "badge-success" : "badge-warning"}`}>
                          {product.status}
                        </span>
                      </td>
                      <td>
                        <div className="actions-inline">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => statusMutation.mutate({ id: product.id, status: "Active" })}
                          >
                            Activate
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => statusMutation.mutate({ id: product.id, status: "Draft" })}
                          >
                            Draft
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => statusMutation.mutate({ id: product.id, status: "Archived" })}
                          >
                            Archive
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="muted">No products yet. Create your first product above.</td>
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
