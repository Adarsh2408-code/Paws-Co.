import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, extractErrorMessage } from "../../lib/apiClient";
import type { CategoryDto } from "../../types/api";

interface CategoryFormState {
  id: number | null;
  parentId: string;
  name: string;
  slug: string;
  description: string;
  returnWindowDays: string;
  isConsumable: boolean;
  commissionRateBpsOverride: string;
  sortOrder: string;
  isActive: boolean;
}

const EMPTY_FORM: CategoryFormState = {
  id: null,
  parentId: "",
  name: "",
  slug: "",
  description: "",
  returnWindowDays: "7",
  isConsumable: false,
  commissionRateBpsOverride: "",
  sortOrder: "0",
  isActive: true,
};

function flattenCategories(nodes: CategoryDto[], depth = 0): Array<CategoryDto & { depth: number }> {
  const result: Array<CategoryDto & { depth: number }> = [];
  for (const node of nodes) {
    result.push({ ...node, depth });
    if (node.children && node.children.length > 0) {
      result.push(...flattenCategories(node.children, depth + 1));
    }
  }
  return result;
}

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ["categories", "tree"],
    queryFn: async () => {
      const { data } = await apiClient.get<CategoryDto[]>("/categories");
      return Array.isArray(data) ? flattenCategories(data) : [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (state: CategoryFormState) => {
      const payload = {
        sectorId: null,
        parentId: state.parentId ? Number.parseInt(state.parentId, 10) : null,
        name: state.name.trim(),
        slug: state.slug.trim().toLowerCase(),
        description: state.description.trim() || null,
        returnWindowDays: Number.parseInt(state.returnWindowDays, 10) || 0,
        isConsumable: state.isConsumable,
        commissionRateBpsOverride: state.commissionRateBpsOverride.trim()
          ? Number.parseInt(state.commissionRateBpsOverride, 10)
          : null,
        sortOrder: Number.parseInt(state.sortOrder, 10) || 0,
        isActive: state.isActive,
      };
      if (state.id !== null) {
        const { data } = await apiClient.put<CategoryDto>(`/admin/categories/${state.id}`, payload);
        return data;
      }
      const { data } = await apiClient.post<CategoryDto>("/admin/categories", payload);
      return data;
    },
    onSuccess: (saved) => {
      setFeedback({
        kind: "success",
        text: `Category "${saved.name}" ${form.id ? "updated" : "created"}.`,
      });
      setForm(EMPTY_FORM);
      void queryClient.invalidateQueries({ queryKey: ["categories", "tree"] });
    },
    onError: (err) => {
      setFeedback({ kind: "error", text: extractErrorMessage(err, "Failed to save category.") });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.slug.trim()) {
      setFeedback({ kind: "error", text: "Category name and slug are required." });
      return;
    }
    saveMutation.mutate(form);
  };

  const startEdit = (cat: CategoryDto) => {
    setForm({
      id: cat.id,
      parentId: "",
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? "",
      returnWindowDays: String(cat.returnWindowDays),
      isConsumable: Boolean(cat.isConsumable),
      commissionRateBpsOverride:
        cat.commissionRateBpsOverride != null ? String(cat.commissionRateBpsOverride) : "",
      sortOrder: String(cat.sortOrder),
      isActive: cat.isActive ?? true,
    });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Admin Console</div>
          <h1 className="page-title">Category Management</h1>
          <p className="page-subtitle">Configure return windows, consumable rules, and commission overrides (bps).</p>
        </div>
      </div>

      {feedback ? (
        <div className={`notice ${feedback.kind === "error" ? "notice-error" : "notice-success"}`}>
          {feedback.text}
        </div>
      ) : null}

      <form className="panel" onSubmit={handleSubmit}>
        <div className="panel-title">{form.id ? `Edit Category #${form.id}` : "Create Category"}</div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="cat-name">Name *</label>
            <input
              id="cat-name"
              className="input"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="cat-slug">Slug *</label>
            <input
              id="cat-slug"
              className="input"
              value={form.slug}
              onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
              placeholder="dog-food"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="cat-parent">Parent Category ID</label>
            <input
              id="cat-parent"
              className="input"
              type="number"
              value={form.parentId}
              onChange={(e) => setForm((p) => ({ ...p, parentId: e.target.value }))}
              placeholder="Optional"
            />
          </div>
          <div className="field">
            <label htmlFor="cat-return">Return Window (Days)</label>
            <input
              id="cat-return"
              className="input"
              type="number"
              min={0}
              value={form.returnWindowDays}
              onChange={(e) => setForm((p) => ({ ...p, returnWindowDays: e.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="cat-bps">Commission Override (bps)</label>
            <input
              id="cat-bps"
              className="input"
              type="number"
              min={0}
              max={10000}
              value={form.commissionRateBpsOverride}
              onChange={(e) => setForm((p) => ({ ...p, commissionRateBpsOverride: e.target.value }))}
              placeholder="e.g. 850 (8.5%)"
            />
          </div>
          <div className="field">
            <label htmlFor="cat-sort">Sort Order</label>
            <input
              id="cat-sort"
              className="input"
              type="number"
              value={form.sortOrder}
              onChange={(e) => setForm((p) => ({ ...p, sortOrder: e.target.value }))}
            />
          </div>
        </div>

        <div className="toolbar" style={{ marginTop: 14, marginBottom: 0 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={form.isConsumable}
              onChange={(e) => setForm((p) => ({ ...p, isConsumable: e.target.checked }))}
            />
            IsConsumable
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
            />
            Active
          </label>
          <button type="submit" className="btn" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? "Saving..." : form.id ? "Update Category" : "Create Category"}
          </button>
          {form.id ? (
            <button type="button" className="btn btn-secondary" onClick={() => setForm(EMPTY_FORM)}>
              Cancel Edit
            </button>
          ) : null}
        </div>
      </form>

      <div className="panel">
        <div className="panel-title">Existing Categories</div>
        {categoriesQuery.isLoading ? (
          <p className="muted">Loading categories...</p>
        ) : categoriesQuery.isError ? (
          <div className="notice notice-error">
            {extractErrorMessage(categoriesQuery.error, "Unable to fetch categories.")}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Slug</th>
                  <th>Return Window</th>
                  <th>Consumable</th>
                  <th>Commission Override</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categoriesQuery.data?.map((cat) => (
                  <tr key={cat.id}>
                    <td className="tabular">{cat.id}</td>
                    <td>{"— ".repeat(cat.depth)}{cat.name}</td>
                    <td className="muted">{cat.slug}</td>
                    <td className="tabular">{cat.returnWindowDays}d</td>
                    <td>{cat.isConsumable ? "Yes" : "No"}</td>
                    <td className="tabular">
                      {cat.commissionRateBpsOverride != null ? `${cat.commissionRateBpsOverride} bps` : "Default"}
                    </td>
                    <td>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(cat)}>
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
