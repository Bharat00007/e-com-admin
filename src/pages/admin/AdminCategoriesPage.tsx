import React, { useState, useEffect } from 'react';
import { adminService, AdminCategory } from '../../services/adminService';
import { CircularLoader } from '../../components/ui/CircularLoader';
import { Plus, Edit, Trash2, CheckCircle2, XCircle, Layers, X, RefreshCw } from 'lucide-react';

export const AdminCategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [editingCategory, setEditingCategory] = useState<AdminCategory | null>(null);

  // Form
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const fetchCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.listCategories();
      setCategories(data || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load categories.';
      setError(msg);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchCategories();
  }, []);

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setName('');
    setSlug('');
    setDescription('');
    setSortOrder(categories.length);
    setIsActive(true);
    setModalOpen(true);
  };

  const handleOpenEdit = (c: AdminCategory) => {
    setEditingCategory(c);
    setName(c.name);
    setSlug(c.slug);
    setDescription(c.description || '');
    setSortOrder(c.sortOrder);
    setIsActive(c.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const slugToUse = (
      slug.trim() ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '')
    ).trim();

    setActionLoading(true);
    try {
      if (editingCategory) {
        await adminService.updateCategory(editingCategory.id, {
          name: name.trim(),
          slug: slugToUse,
          description: description.trim() || null,
          sortOrder,
          isActive,
        });
      } else {
        await adminService.createCategory({
          name: name.trim(),
          slug: slugToUse,
          description: description.trim(),
          sortOrder,
          isActive,
        });
      }
      setModalOpen(false);
      setFeedback({ type: 'success', message: `Category "${name}" saved successfully!` });
      void fetchCategories();
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'Unknown error saving category');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (c: AdminCategory) => {
    if (!window.confirm(`Are you sure you want to deactivate or remove category "${c.name}"?`)) {
      return;
    }
    setActionLoading(true);
    try {
      await adminService.deleteCategory(c.id);
      setFeedback({ type: 'success', message: `Category "${c.name}" deleted.` });
      void fetchCategories();
    } catch (err: unknown) {
      setFeedback({ type: 'error', message: `Action failed: ${err instanceof Error ? err.message : 'Unknown error'}` });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#104332] tracking-tight">
            Product Categories
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Organize products into customer-facing catalog categories and navigation menus.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchCategories}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-50 shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#104332] hover:bg-[#0D2D23] rounded-xl shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-900 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)}>
            <X className="w-4 h-4 text-stone-400" />
          </button>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-xs transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{feedback.message}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-stone-50/70 border-b border-stone-200 text-stone-500 font-semibold tracking-wider uppercase text-[10px]">
              <th className="py-3 px-4 sm:px-6">Name</th>
              <th className="py-3 px-4">Slug</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4">Products</th>
              <th className="py-3 px-4">Sort Order</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 sm:px-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-stone-400">
                  <CircularLoader size="sm" color="primary" />
                  <span className="block mt-2">Loading categories...</span>
                </td>
              </tr>
            ) : categories.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-stone-400">
                  No categories created yet.
                </td>
              </tr>
            ) : (
              categories.map((c) => (
                <tr key={c.id} className="hover:bg-stone-50/60 transition-colors">
                  <td className="py-3.5 px-4 sm:px-6 font-semibold text-stone-900 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#2E7D32]" />
                    <span>{c.name}</span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-stone-500 text-[11px]">/{c.slug}</td>
                  <td className="py-3.5 px-4 text-stone-600 truncate max-w-xs">
                    {c.description || '—'}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-stone-800">
                    {c._count?.products ?? 0}
                  </td>
                  <td className="py-3.5 px-4 text-stone-600">{c.sortOrder}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {c.isActive ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 bg-stone-100 px-2.5 py-0.5 rounded-full border border-stone-200">
                        <XCircle className="w-3 h-3 text-stone-400" />
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(c)}
                        className="p-1.5 text-stone-500 hover:text-stone-800 hover:bg-stone-100 rounded-lg"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                        title="Deactivate / Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Category Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-[#104332] text-white flex items-center justify-between">
              <h3 className="font-serif font-bold text-base">
                {editingCategory ? 'Edit Category' : 'Add New Category'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-stone-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              {modalError && (
                <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 text-xs">
                  {modalError}
                </div>
              )}
              <div>
                <label className="block font-semibold text-stone-700">Category Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Grooming & Shampoos"
                  className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-[#2E7D32]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700">URL Slug</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. grooming-and-shampoos (auto if blank)"
                  className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-[#2E7D32]"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Category description..."
                  className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700">Sort Order</label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700">Status</label>
                  <label className="mt-2 inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="rounded text-[#2E7D32] focus:ring-[#2E7D32]"
                    />
                    <span className="font-medium text-stone-800">Active</span>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3 py-1.5 border border-stone-300 rounded-lg hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-1.5 bg-[#104332] text-white rounded-lg font-semibold hover:bg-[#0A241C]"
                >
                  {actionLoading ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
