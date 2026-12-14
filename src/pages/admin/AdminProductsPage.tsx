import React, { useState, useEffect } from 'react';
import {
    adminService,
    AdminProduct,
    AdminCategory,
    normalizePaginatedResponse,
} from '../../services/adminService';
import { ApiError } from '../../services/apiClient';
import { formatCurrency } from '../../utils/money';
import { CircularLoader } from '../../components/ui/CircularLoader';
import {
    Plus,
    Package,
    Search,
    Filter,
    CheckCircle2,
    Clock,
    Archive,
    Edit,
    Trash2,
    RefreshCw,
    X,
    Upload,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
} from 'lucide-react';

export const AdminProductsPage: React.FC = () => {
    const [products, setProducts] = useState<AdminProduct[]>([]);
    const [categories, setCategories] = useState<AdminCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    // Filters & Pagination
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('ALL');
    const [selectedStatus, setSelectedStatus] = useState('ALL');
    const [selectedPetCategory, setSelectedPetCategory] = useState('ALL');
    const [lowStockOnly, setLowStockOnly] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);

    // Modal State for Add / Edit
    const [modalOpen, setModalOpen] = useState(false);
    const [modalError, setModalError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);

    const clearFieldError = (field: string) => {
        setFieldErrors((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    // Form Fields State
    const [formName, setFormName] = useState('');
    const [formSlug, setFormSlug] = useState('');
    const [formShortName, setFormShortName] = useState('');
    const [formKicker, setFormKicker] = useState('Natural Pet Care');
    const [formSubtitle, setFormSubtitle] = useState('');
    const [formDescription, setFormDescription] = useState('');
    const [formCategoryId, setFormCategoryId] = useState('');
    const [formPetCategory, setFormPetCategory] = useState<'CATS' | 'DOGS' | 'BOTH'>('BOTH');
    const [formBadge, setFormBadge] = useState('');
    const [formSecondaryBadge, setFormSecondaryBadge] = useState('');
    const [formFeatures, setFormFeatures] = useState('');
    const [formStatus, setFormStatus] = useState<'DRAFT' | 'ACTIVE' | 'ARCHIVED'>('ACTIVE');

    // Variant in form
    const [variantsList, setVariantsList] = useState<
        Array<{
            id?: string;
            sku: string;
            packSizeLabel: string;
            weightGrams?: number;
            shippingWeightGrams?: number;
            packagingWeightGrams?: number;
            weightStatus?: 'ESTIMATED' | 'VERIFIED';
            price: number;
            salePrice?: number | null;
            stockQuantity: number;
            isDefault: boolean;
        }>
    >([
        {
            sku: '',
            packSizeLabel: '500ml',
            price: 499,
            salePrice: null,
            stockQuantity: 50,
            isDefault: true,
        },
    ]);

    // Image Upload in form
    const [uploadingImage, setUploadingImage] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);

    const fetchCategories = async () => {
        try {
            const cats = await adminService.listCategories();
            setCategories(cats || []);
            if (!formCategoryId && cats.length > 0) {
                setFormCategoryId(cats[0].id);
            }
        } catch {
            // Quiet ignore
        }
    };

    const fetchProducts = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await adminService.listProducts({
                search: search.trim() || undefined,
                category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
                status: selectedStatus !== 'ALL' ? selectedStatus : undefined,
                petCategory: selectedPetCategory !== 'ALL' ? selectedPetCategory : undefined,
                lowStock: lowStockOnly ? 'true' : undefined,
                page,
                limit: 15,
            });

            const normalized = normalizePaginatedResponse<AdminProduct>(res, 15);
            setProducts(normalized.items);
            setTotalPages(normalized.pagination.totalPages);
            setTotalCount(normalized.pagination.totalItems);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Failed to retrieve products catalog.';
            setError(msg);
            setProducts([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void fetchCategories();
    }, []);

    useEffect(() => {
        void fetchProducts();
    }, [page, selectedCategory, selectedStatus, selectedPetCategory, lowStockOnly]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setPage(1);
        void fetchProducts();
    };

    const handleOpenAddModal = () => {
        setModalError(null);
        setFieldErrors({});
        setEditingProduct(null);
        setFormName('');
        setFormSlug('');
        setFormShortName('');
        setFormKicker('Natural Pet Care');
        setFormSubtitle('');
        setFormDescription('');
        setFormCategoryId(categories[0]?.id || '');
        setFormPetCategory('BOTH');
        setFormBadge('');
        setFormSecondaryBadge('');
        setFormFeatures('100% Organic\nVet Approved\nHypoallergenic');
        setFormStatus('ACTIVE');
        setVariantsList([
            {
                sku: `SNIFF-${Date.now().toString().slice(-4)}`,
                packSizeLabel: '500ml',
                price: 499,
                salePrice: null,
                stockQuantity: 50,
                isDefault: true,
            },
        ]);
        setModalOpen(true);
    };

    const handleOpenEditModal = (product: AdminProduct) => {
        setModalError(null);
        setFieldErrors({});
        setEditingProduct(product);
        setFormName(product.name);
        setFormSlug(product.slug);
        setFormShortName(product.shortName);
        setFormKicker(product.kicker);
        setFormSubtitle(product.subtitle);
        setFormDescription(product.description);
        setFormCategoryId(product.categoryId);
        setFormPetCategory(product.petCategory);
        setFormBadge(product.badge || '');
        setFormSecondaryBadge(product.secondaryBadge || '');
        setFormFeatures(product.features.join('\n'));
        setFormStatus(product.status);
        setVariantsList(
            product.variants.map((v) => ({
                id: v.id,
                sku: v.sku,
                packSizeLabel: v.packSizeLabel,
                weightGrams: v.weightGrams ?? undefined,
                shippingWeightGrams: v.shippingWeightGrams ?? undefined,
                packagingWeightGrams: v.packagingWeightGrams ?? 0,
                weightStatus: v.weightStatus || 'ESTIMATED',
                price: v.price,
                salePrice: v.salePrice,
                stockQuantity: v.stockQuantity,
                isDefault: v.isDefault,
            }))
        );
        setModalOpen(true);
    };

    const handleSaveProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        setModalError(null);
        setFieldErrors({});

        // Client-side pre-validation
        const validationErrors: Record<string, string> = {};
        if (!formName.trim()) {
            validationErrors.name = 'Product name is required';
        } else if (formName.trim().length < 2) {
            validationErrors.name = 'Product name must contain at least 2 characters';
        }

        if (!formDescription.trim()) {
            validationErrors.description = 'Description is required';
        } else if (formDescription.trim().length < 10) {
            validationErrors.description = 'Description must contain at least 10 characters';
        }

        if (!formCategoryId) {
            validationErrors.categoryId = 'Please select a valid category';
        }

        if (variantsList.length === 0) {
            validationErrors.variants = 'At least one product variant (size, SKU, price) is required';
        } else {
            variantsList.forEach((v, idx) => {
                if (!v.packSizeLabel.trim()) {
                    validationErrors[`variants.${idx}.packSizeLabel`] = 'Pack size label is required';
                }
                if (Number(v.price) <= 0) {
                    validationErrors[`variants.${idx}.price`] = 'Price must be greater than zero';
                }
                if (Number(v.stockQuantity) < 0) {
                    validationErrors[`variants.${idx}.stockQuantity`] = 'Stock quantity cannot be negative';
                }
                if (v.weightGrams !== undefined && v.weightGrams <= 0) {
                    validationErrors[`variants.${idx}.weightGrams`] = 'Net weight must be greater than 0 g';
                }
                if (v.shippingWeightGrams !== undefined && v.shippingWeightGrams <= 0) {
                    validationErrors[`variants.${idx}.shippingWeightGrams`] = 'Shipping weight must be greater than 0 g';
                }
                if (v.packagingWeightGrams !== undefined && v.packagingWeightGrams < 0) {
                    validationErrors[`variants.${idx}.packagingWeightGrams`] = 'Packaging weight cannot be negative';
                }
            });
        }

        if (Object.keys(validationErrors).length > 0) {
            setFieldErrors(validationErrors);
            setModalError('Please review and correct the highlighted form errors before saving.');
            return;
        }

        const trimmedSlug = formSlug.trim();
        const finalSlug = trimmedSlug.length > 0 ? trimmedSlug : undefined;

        const normalizedVariants = variantsList.map((v) => ({
            ...(v.id ? { id: v.id } : {}),
            sku: v.sku.trim().length > 0 ? v.sku.trim() : undefined,
            packSizeLabel: v.packSizeLabel.trim(),
            weightGrams: v.weightGrams && v.weightGrams > 0 ? Math.round(v.weightGrams) : undefined,
            shippingWeightGrams: v.shippingWeightGrams && v.shippingWeightGrams > 0 ? Math.round(v.shippingWeightGrams) : undefined,
            packagingWeightGrams: v.packagingWeightGrams !== undefined && v.packagingWeightGrams >= 0 ? Math.round(v.packagingWeightGrams) : 0,
            weightStatus: v.weightStatus || 'ESTIMATED',
            price: Math.round(Number(v.price) || 0),
            salePrice: v.salePrice ? Math.round(Number(v.salePrice)) : null,
            stockQuantity: Math.max(0, Math.floor(Number(v.stockQuantity) || 0)),
            isDefault: Boolean(v.isDefault),
        }));

        const featuresArray = formFeatures
            .split('\n')
            .map((f) => f.trim())
            .filter(Boolean);

        const productPayload = {
            name: formName.trim(),
            ...(finalSlug ? { slug: finalSlug } : {}),
            shortName: formShortName.trim() || undefined,
            kicker: formKicker.trim() || 'Natural Pet Care',
            subtitle: formSubtitle.trim() || '',
            description: formDescription.trim(),
            categoryId: formCategoryId,
            petCategory: formPetCategory,
            badge: formBadge.trim() || null,
            secondaryBadge: formSecondaryBadge.trim() || null,
            features: featuresArray,
            status: formStatus,
            variants: normalizedVariants,
        };

        setActionLoading(true);
        try {
            if (editingProduct) {
                // Update existing product
                await adminService.updateProduct(editingProduct.id, productPayload);
                setFeedback({
                    type: 'success',
                    message: `Product "${formName}" updated successfully and synchronized with storefront!`,
                });
            } else {
                // Create new product
                const created = await adminService.createProduct(productPayload);

                // If file was selected, upload image immediately
                let uploadWarning: string | null = null;
                if (selectedFiles && selectedFiles.length > 0) {
                    try {
                        for (let i = 0; i < selectedFiles.length; i++) {
                            await adminService.uploadProductImage(created.id, selectedFiles[i]);
                        }
                    } catch (uploadErr) {
                        console.error('Initial image upload notice:', uploadErr);
                        uploadWarning = uploadErr instanceof Error ? uploadErr.message : 'Upload failed';
                    }
                }

                setFeedback({
                    type: uploadWarning ? 'error' : 'success',
                    message: uploadWarning
                        ? `Product "${formName}" created, but image upload encountered an error: ${uploadWarning}`
                        : `Product "${formName}" created and published! It is immediately visible on the storefront.`,
                });
            }

            setModalOpen(false);
            void fetchProducts();
        } catch (err: unknown) {
            if (err instanceof ApiError) {
                if (err.details && typeof err.details === 'object') {
                    const mapped: Record<string, string> = {};
                    for (const [key, msgs] of Object.entries(err.details)) {
                        if (Array.isArray(msgs) && msgs.length > 0) {
                            mapped[key] = msgs[0];
                        } else if (typeof msgs === 'string') {
                            mapped[key] = msgs;
                        }
                    }
                    setFieldErrors(mapped);
                }
                if (err.status === 401) {
                    setModalError('Administrator session expired or unauthorized. Please re-authenticate.');
                } else if (err.status === 403) {
                    setModalError('Insufficient administrator role permissions. Only authorized administrators can create or publish products.');
                } else if (err.status === 400) {
                    setModalError(`Validation error: ${err.message}`);
                } else if (err.status >= 500) {
                    setModalError('Database or server error while saving product to PostgreSQL. Please retry.');
                } else {
                    setModalError(err.message || 'Failed to save product.');
                }
            } else {
                const msg = err instanceof Error ? err.message : 'Failed to save product.';
                setModalError(msg);
            }
        } finally {
            setActionLoading(false);
        }
    };

    const handleTogglePublish = async (product: AdminProduct) => {
        setActionLoading(true);
        try {
            if (product.status === 'ACTIVE') {
                await adminService.unpublishProduct(product.id);
                setFeedback({
                    type: 'success',
                    message: `"${product.name}" is now in Draft mode and hidden from the public storefront.`,
                });
            } else {
                await adminService.publishProduct(product.id);
                setFeedback({
                    type: 'success',
                    message: `"${product.name}" published! Now live on the storefront.`,
                });
            }
            void fetchProducts();
        } catch (err: unknown) {
            setFeedback({
                type: 'error',
                message: `Action failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
            });
        } finally {
            setActionLoading(false);
        }
    };

    const handleArchive = async (product: AdminProduct) => {
        if (!window.confirm(`Are you sure you want to archive "${product.name}"? Historical orders will retain their snapshot.`)) {
            return;
        }
        setActionLoading(true);
        try {
            await adminService.archiveProduct(product.id);
            setFeedback({ type: 'success', message: `"${product.name}" has been archived.` });
            void fetchProducts();
        } catch (err: unknown) {
            setFeedback({
                type: 'error',
                message: `Failed to archive: ${err instanceof Error ? err.message : 'Unknown error'}`,
            });
        } finally {
            setActionLoading(false);
        }
    };

    const handleUploadImageModal = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!editingProduct || !e.target.files || e.target.files.length === 0) return;
        const files = Array.from(e.target.files);
        setUploadingImage(true);
        try {
            const uploaded: any[] = [];
            for (const file of files) {
                const newImg = await adminService.uploadProductImage(editingProduct.id, file);
                uploaded.push(newImg);
            }
            setEditingProduct({
                ...editingProduct,
                images: [...editingProduct.images, ...uploaded],
            });
            setFeedback({ type: 'success', message: `${uploaded.length} product image(s) uploaded successfully!` });
            void fetchProducts();
        } catch (err: unknown) {
            setFeedback({
                type: 'error',
                message: `Upload failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
            });
        } finally {
            setUploadingImage(false);
        }
    };

    const handleSetPrimaryImage = async (imageId: string) => {
        if (!editingProduct) return;
        try {
            await adminService.updateProductImage(editingProduct.id, imageId, { isPrimary: true });
            setEditingProduct({
                ...editingProduct,
                images: editingProduct.images.map((img) => ({
                    ...img,
                    isPrimary: img.id === imageId,
                })),
            });
            setFeedback({ type: 'success', message: 'Primary product image updated.' });
            void fetchProducts();
        } catch (err: unknown) {
            setFeedback({
                type: 'error',
                message: `Failed to set primary image: ${err instanceof Error ? err.message : 'Unknown error'}`,
            });
        }
    };

    const handleDeleteImage = async (imageId: string) => {
        if (!editingProduct) return;
        try {
            await adminService.deleteProductImage(editingProduct.id, imageId);
            setEditingProduct({
                ...editingProduct,
                images: editingProduct.images.filter((img) => img.id !== imageId),
            });
            setFeedback({ type: 'success', message: 'Product image deleted successfully.' });
            void fetchProducts();
        } catch (err: unknown) {
            setFeedback({
                type: 'error',
                message: `Failed to delete image: ${err instanceof Error ? err.message : 'Unknown error'}`,
            });
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-serif font-bold text-[#104332] tracking-tight">
                        Products Catalog
                    </h1>
                    <p className="text-xs text-stone-500 mt-0.5">
                        Create, edit, publish, and manage store products. Changes sync automatically with the customer website.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => fetchProducts()}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-50 transition-colors shadow-xs"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#2E7D32]' : ''}`} />
                        <span>Refresh</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleOpenAddModal}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#104332] hover:bg-[#0D2D23] rounded-xl transition-all shadow-md cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Add New Product</span>
                    </button>
                </div>
            </div>

            {/* Feedback banner */}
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
                    className={`p-3.5 rounded-xl border flex items-center justify-between text-xs transition-all ${feedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                        }`}
                >
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-medium">{feedback.message}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setFeedback(null)}
                        className="text-stone-400 hover:text-stone-600"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs space-y-3">
                <form onSubmit={handleSearchSubmit} className="flex gap-2">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search products by title, SKU, subtitle or description..."
                            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-stone-200 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
                        />
                    </div>
                    <button
                        type="submit"
                        className="px-4 py-1.5 bg-[#104332] text-white text-xs font-semibold rounded-lg hover:bg-[#0A241C]"
                    >
                        Search
                    </button>
                </form>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100 text-xs text-stone-600">
                    <div className="flex items-center gap-1.5 mr-2">
                        <Filter className="w-3.5 h-3.5 text-stone-400" />
                        <span className="font-semibold text-stone-700">Filters:</span>
                    </div>

                    {/* Status filter */}
                    <select
                        value={selectedStatus}
                        onChange={(e) => {
                            setSelectedStatus(e.target.value);
                            setPage(1);
                        }}
                        className="px-2.5 py-1 rounded-md border border-stone-200 text-xs bg-white text-stone-700 focus:outline-none focus:ring-1 focus:ring-[#2E7D32]"
                    >
                        <option value="ALL">Status: All</option>
                        <option value="ACTIVE">Active (Live)</option>
                        <option value="DRAFT">Draft (Hidden)</option>
                        <option value="ARCHIVED">Archived</option>
                    </select>

                    {/* Category filter */}
                    <select
                        value={selectedCategory}
                        onChange={(e) => {
                            setSelectedCategory(e.target.value);
                            setPage(1);
                        }}
                        className="px-2.5 py-1 rounded-md border border-stone-200 text-xs bg-white text-stone-700 focus:outline-none focus:ring-1 focus:ring-[#2E7D32]"
                    >
                        <option value="ALL">Category: All</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.slug}>
                                {c.name}
                            </option>
                        ))}
                    </select>

                    {/* Pet Category filter */}
                    <select
                        value={selectedPetCategory}
                        onChange={(e) => {
                            setSelectedPetCategory(e.target.value);
                            setPage(1);
                        }}
                        className="px-2.5 py-1 rounded-md border border-stone-200 text-xs bg-white text-stone-700 focus:outline-none focus:ring-1 focus:ring-[#2E7D32]"
                    >
                        <option value="ALL">Pet: All</option>
                        <option value="CATS">Cats Only</option>
                        <option value="DOGS">Dogs Only</option>
                        <option value="BOTH">Cats & Dogs</option>
                    </select>

                    {/* Low stock toggle */}
                    <label className="inline-flex items-center gap-1.5 cursor-pointer ml-auto">
                        <input
                            type="checkbox"
                            checked={lowStockOnly}
                            onChange={(e) => {
                                setLowStockOnly(e.target.checked);
                                setPage(1);
                            }}
                            className="rounded text-[#2E7D32] focus:ring-[#2E7D32]"
                        />
                        <span className="text-xs font-medium text-stone-700">Low Stock Only (&le; 5)</span>
                    </label>
                </div>
            </div>

            {/* Products Table */}
            <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr className="bg-stone-50/70 border-b border-stone-200 text-stone-500 font-semibold tracking-wider uppercase text-[10px]">
                                <th className="py-3 px-4 sm:px-6">Product</th>
                                <th className="py-3 px-4">Category</th>
                                <th className="py-3 px-4">Variants / SKU</th>
                                <th className="py-3 px-4">Price</th>
                                <th className="py-3 px-4">Stock</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4 sm:px-6 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center text-stone-400">
                                        <CircularLoader size="sm" color="primary" />
                                        <span className="block mt-2 font-medium">Loading products catalog...</span>
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center">
                                        <div className="flex flex-col items-center justify-center gap-2 max-w-md mx-auto">
                                            <p className="text-sm font-medium text-rose-600">{error}</p>
                                            <button
                                                type="button"
                                                onClick={() => void fetchProducts()}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg transition-colors cursor-pointer"
                                            >
                                                <RefreshCw className="w-3.5 h-3.5" />
                                                <span>Retry</span>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ) : products.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center text-stone-400">
                                        No products found matching the criteria.
                                    </td>
                                </tr>
                            ) : (
                                products.map((p) => {
                                    const primaryImg = p.images.find((i) => i.isPrimary) || p.images[0];
                                    const totalStock = p.variants.reduce((sum, v) => sum + v.stockQuantity, 0);
                                    const defaultVariant = p.variants.find((v) => v.isDefault) || p.variants[0];

                                    return (
                                        <tr key={p.id} className="hover:bg-stone-50/60 transition-colors">
                                            {/* Product details */}
                                            <td className="py-3.5 px-4 sm:px-6">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-12 h-12 rounded-lg bg-stone-100 border border-stone-200 overflow-hidden shrink-0 flex items-center justify-center">
                                                        {primaryImg?.url ? (
                                                            <img
                                                                src={primaryImg.url}
                                                                alt={p.name}
                                                                className="w-full h-full object-cover"
                                                                onError={(e) => {
                                                                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                                                                }}
                                                            />
                                                        ) : (
                                                            <Package className="w-5 h-5 text-stone-400" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <span className="font-semibold text-stone-900 block truncate max-w-[200px] sm:max-w-[280px]">
                                                            {p.name}
                                                        </span>
                                                        <span className="text-stone-400 text-[11px] block truncate max-w-[200px]">
                                                            /{p.slug}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Category */}
                                            <td className="py-3.5 px-4">
                                                <span className="inline-block px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 font-medium text-[11px]">
                                                    {p.category?.name || 'Unassigned'}
                                                </span>
                                                <span className="block text-[10px] text-stone-400 mt-0.5">
                                                    For: {p.petCategory.toLowerCase()}
                                                </span>
                                            </td>

                                            {/* Variants */}
                                            <td className="py-3.5 px-4">
                                                <span className="font-mono text-stone-700 text-[11px]">
                                                    {defaultVariant?.sku || 'N/A'}
                                                </span>
                                                <span className="block text-[10px] text-stone-400">
                                                    {p.variants.length} variant{p.variants.length > 1 ? 's' : ''}
                                                </span>
                                            </td>

                                            {/* Price */}
                                            <td className="py-3.5 px-4">
                                                <span className="font-semibold text-stone-900">
                                                    {formatCurrency(defaultVariant?.price || 0)}
                                                </span>
                                                {defaultVariant?.salePrice && (
                                                    <span className="block text-[10px] text-rose-600 line-through">
                                                        {formatCurrency(defaultVariant.salePrice)}
                                                    </span>
                                                )}
                                            </td>

                                            {/* Stock */}
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <span
                                                    className={`font-semibold ${totalStock === 0
                                                        ? 'text-rose-600'
                                                        : totalStock <= 5
                                                            ? 'text-amber-600'
                                                            : 'text-stone-900'
                                                        }`}
                                                >
                                                    {totalStock} in stock
                                                </span>
                                                {totalStock <= 5 && totalStock > 0 && (
                                                    <span className="block text-[10px] text-amber-600 font-medium">Low stock</span>
                                                )}
                                                {totalStock === 0 && (
                                                    <span className="block text-[10px] text-rose-600 font-medium">Out of stock</span>
                                                )}
                                            </td>

                                            {/* Status */}
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                {p.status === 'ACTIVE' ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                                        Live
                                                    </span>
                                                ) : p.status === 'DRAFT' ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                                        <Clock className="w-3 h-3 text-amber-600" />
                                                        Draft
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-100 text-stone-600 border border-stone-200">
                                                        <Archive className="w-3 h-3 text-stone-500" />
                                                        Archived
                                                    </span>
                                                )}
                                            </td>

                                            {/* Actions */}
                                            <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {p.status === 'ACTIVE' && (
                                                        <a
                                                            href={`/product/${p.slug}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="p-1.5 text-stone-400 hover:text-[#104332] hover:bg-stone-100 rounded-lg"
                                                            title="View in storefront"
                                                        >
                                                            <ExternalLink className="w-4 h-4" />
                                                        </a>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleTogglePublish(p)}
                                                        disabled={actionLoading}
                                                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${p.status === 'ACTIVE'
                                                            ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                                                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                                            }`}
                                                        title={p.status === 'ACTIVE' ? 'Unpublish to draft' : 'Publish to storefront'}
                                                    >
                                                        {p.status === 'ACTIVE' ? 'Unpublish' : 'Publish'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenEditModal(p)}
                                                        className="p-1.5 text-stone-500 hover:text-stone-800 hover:bg-stone-100 rounded-lg"
                                                        title="Edit Product"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </button>
                                                    {p.status !== 'ARCHIVED' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleArchive(p)}
                                                            className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                                                            title="Archive Product"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination bar */}
                {totalPages > 1 && (
                    <div className="px-4 py-3 bg-stone-50 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600">
                        <div>
                            Showing page <span className="font-semibold">{page}</span> of{' '}
                            <span className="font-semibold">{totalPages}</span> ({totalCount} products)
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage(page - 1)}
                                className="p-1.5 border border-stone-200 rounded-md bg-white hover:bg-stone-50 disabled:opacity-40"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                disabled={page >= totalPages}
                                onClick={() => setPage(page + 1)}
                                className="p-1.5 border border-stone-200 rounded-md bg-white hover:bg-stone-50 disabled:opacity-40"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Add / Edit Product Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                        {/* Modal Header */}
                        <div className="px-6 py-4 bg-[#104332] text-white flex items-center justify-between">
                            <h3 className="font-serif font-bold text-lg">
                                {editingProduct ? `Edit Product: ${editingProduct.name}` : 'Add New Product'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="text-stone-300 hover:text-white p-1 rounded-md"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Form */}
                        <form onSubmit={handleSaveProduct} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto text-xs">
                            {modalError && (
                                <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-900 text-xs flex items-center justify-between">
                                    <span>{modalError}</span>
                                    <button type="button" onClick={() => setModalError(null)} className="cursor-pointer">
                                        <X className="w-4 h-4 text-stone-400 hover:text-stone-600" />
                                    </button>
                                </div>
                            )}
                            {/* Basic Information */}
                            <div className="space-y-4">
                                <h4 className="font-bold text-stone-900 uppercase text-[11px] tracking-wider border-b border-stone-200 pb-1">
                                    1. Basic Information
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block font-semibold text-stone-700">Product Name *</label>
                                        <input
                                            type="text"
                                            required
                                            value={formName}
                                            onChange={(e) => {
                                                setFormName(e.target.value);
                                                clearFieldError('name');
                                            }}
                                            placeholder="e.g. Odour-Lock Cat Litter"
                                            className={`mt-1 w-full px-3 py-2 border rounded-lg text-xs focus:ring-[#2E7D32] focus:border-[#2E7D32] ${fieldErrors.name ? 'border-rose-400 ring-1 ring-rose-200 bg-rose-50/20' : 'border-stone-300'
                                                }`}
                                        />
                                        {fieldErrors.name && (
                                            <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.name}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block font-semibold text-stone-700">URL Slug</label>
                                        <input
                                            type="text"
                                            value={formSlug}
                                            onChange={(e) => {
                                                setFormSlug(e.target.value);
                                                clearFieldError('slug');
                                            }}
                                            placeholder="e.g. odour-lock-cat-litter (auto if empty)"
                                            className={`mt-1 w-full px-3 py-2 border rounded-lg text-xs focus:ring-[#2E7D32] focus:border-[#2E7D32] ${fieldErrors.slug ? 'border-rose-400 ring-1 ring-rose-200 bg-rose-50/20' : 'border-stone-300'
                                                }`}
                                        />
                                        {fieldErrors.slug ? (
                                            <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.slug}</p>
                                        ) : (
                                            <p className="mt-0.5 text-[10px] text-stone-400">Generated automatically from name if left empty</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block font-semibold text-stone-700">Category *</label>
                                        <select
                                            value={formCategoryId}
                                            onChange={(e) => {
                                                setFormCategoryId(e.target.value);
                                                clearFieldError('categoryId');
                                            }}
                                            className={`mt-1 w-full px-3 py-2 border rounded-lg text-xs bg-white focus:ring-[#2E7D32] ${fieldErrors.categoryId ? 'border-rose-400 ring-1 ring-rose-200 bg-rose-50/20' : 'border-stone-300'
                                                }`}
                                        >
                                            {categories.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name}
                                                </option>
                                            ))}
                                        </select>
                                        {fieldErrors.categoryId && (
                                            <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.categoryId}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block font-semibold text-stone-700">Pet Target</label>
                                        <select
                                            value={formPetCategory}
                                            onChange={(e) => setFormPetCategory(e.target.value as 'CATS' | 'DOGS' | 'BOTH')}
                                            className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs bg-white focus:ring-[#2E7D32]"
                                        >
                                            <option value="CATS">Cats</option>
                                            <option value="DOGS">Dogs</option>
                                            <option value="BOTH">Cats & Dogs</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block font-semibold text-stone-700">Subtitle</label>
                                        <input
                                            type="text"
                                            value={formSubtitle}
                                            onChange={(e) => {
                                                setFormSubtitle(e.target.value);
                                                clearFieldError('subtitle');
                                            }}
                                            placeholder="e.g. Clumping Bentonite Formula (optional)"
                                            className={`mt-1 w-full px-3 py-2 border rounded-lg text-xs ${fieldErrors.subtitle ? 'border-rose-400 ring-1 ring-rose-200 bg-rose-50/20' : 'border-stone-300'
                                                }`}
                                        />
                                        {fieldErrors.subtitle ? (
                                            <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.subtitle}</p>
                                        ) : (
                                            <p className="mt-0.5 text-[10px] text-stone-400">Optional product subtitle or formula highlight</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block font-semibold text-stone-700">Badge Label (optional)</label>
                                        <input
                                            type="text"
                                            value={formBadge}
                                            onChange={(e) => {
                                                setFormBadge(e.target.value);
                                                clearFieldError('badge');
                                            }}
                                            placeholder="e.g. Bestseller, New, 20% Off"
                                            className={`mt-1 w-full px-3 py-2 border rounded-lg text-xs ${fieldErrors.badge ? 'border-rose-400 ring-1 ring-rose-200 bg-rose-50/20' : 'border-stone-300'
                                                }`}
                                        />
                                        {fieldErrors.badge && (
                                            <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.badge}</p>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="block font-semibold text-stone-700">Description *</label>
                                    <textarea
                                        rows={3}
                                        required
                                        value={formDescription}
                                        onChange={(e) => {
                                            setFormDescription(e.target.value);
                                            clearFieldError('description');
                                        }}
                                        placeholder="Comprehensive description of product ingredients, benefits and directions..."
                                        className={`mt-1 w-full px-3 py-2 border rounded-lg text-xs ${fieldErrors.description ? 'border-rose-400 ring-1 ring-rose-200 bg-rose-50/20' : 'border-stone-300'
                                            }`}
                                    />
                                    {fieldErrors.description && (
                                        <p className="mt-1 text-[11px] font-medium text-rose-600">{fieldErrors.description}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block font-semibold text-stone-700">
                                        Key Features (one per line)
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={formFeatures}
                                        onChange={(e) => setFormFeatures(e.target.value)}
                                        placeholder="Fast clumping action&#10;99% dust free&#10;Natural plant extracts"
                                        className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg text-xs"
                                    />
                                </div>
                            </div>

                            {/* Pricing & Variants */}
                            <div className="space-y-4 pt-2">
                                <div className="flex items-center justify-between border-b border-stone-200 pb-1">
                                    <div>
                                        <h4 className="font-bold text-stone-900 uppercase text-[11px] tracking-wider">
                                            2. Pricing & Variants
                                        </h4>
                                        {fieldErrors.variants && (
                                            <p className="mt-0.5 text-[11px] font-medium text-rose-600">{fieldErrors.variants}</p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            clearFieldError('variants');
                                            setVariantsList([
                                                ...variantsList,
                                                {
                                                    sku: `SNIFF-${Date.now().toString().slice(-4)}`,
                                                    packSizeLabel: '1000ml',
                                                    price: 899,
                                                    salePrice: null,
                                                    stockQuantity: 30,
                                                    isDefault: false,
                                                },
                                            ]);
                                        }}
                                        className="text-[#2E7D32] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>Add Variant</span>
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {variantsList.map((v, idx) => (
                                        <div
                                            key={idx}
                                            className="p-3 bg-stone-50 rounded-xl border border-stone-200/80 grid grid-cols-2 sm:grid-cols-5 gap-3 items-end"
                                        >
                                            <div>
                                                <label className="block text-[10px] font-semibold text-stone-600">
                                                    Label (e.g. 5kg) *
                                                </label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={v.packSizeLabel}
                                                    onChange={(e) => {
                                                        const updated = [...variantsList];
                                                        updated[idx].packSizeLabel = e.target.value;
                                                        setVariantsList(updated);
                                                        clearFieldError(`variants.${idx}.packSizeLabel`);
                                                    }}
                                                    className={`mt-1 w-full px-2 py-1.5 border rounded-md text-xs bg-white ${fieldErrors[`variants.${idx}.packSizeLabel`]
                                                        ? 'border-rose-400 ring-1 ring-rose-200 bg-rose-50/20'
                                                        : 'border-stone-300'
                                                        }`}
                                                />
                                                {fieldErrors[`variants.${idx}.packSizeLabel`] && (
                                                    <p className="mt-0.5 text-[10px] text-rose-600">
                                                        {fieldErrors[`variants.${idx}.packSizeLabel`]}
                                                    </p>
                                                )}
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-semibold text-stone-600">SKU (optional)</label>
                                                <input
                                                    type="text"
                                                    value={v.sku}
                                                    onChange={(e) => {
                                                        const updated = [...variantsList];
                                                        updated[idx].sku = e.target.value;
                                                        setVariantsList(updated);
                                                        clearFieldError(`variants.${idx}.sku`);
                                                    }}
                                                    placeholder="Auto if empty"
                                                    className={`mt-1 w-full px-2 py-1.5 border rounded-md text-xs bg-white font-mono ${fieldErrors[`variants.${idx}.sku`]
                                                        ? 'border-rose-400 ring-1 ring-rose-200 bg-rose-50/20'
                                                        : 'border-stone-300'
                                                        }`}
                                                />
                                                {fieldErrors[`variants.${idx}.sku`] && (
                                                    <p className="mt-0.5 text-[10px] text-rose-600">
                                                        {fieldErrors[`variants.${idx}.sku`]}
                                                    </p>
                                                )}
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-semibold text-stone-600">
                                                    Price (₹) *
                                                </label>
                                                <input
                                                    type="number"
                                                    step="1"
                                                    required
                                                    min="1"
                                                    value={v.price}
                                                    onChange={(e) => {
                                                        const updated = [...variantsList];
                                                        updated[idx].price = Math.round(Number(e.target.value));
                                                        setVariantsList(updated);
                                                        clearFieldError(`variants.${idx}.price`);
                                                    }}
                                                    className={`mt-1 w-full px-2 py-1.5 border rounded-md text-xs bg-white ${fieldErrors[`variants.${idx}.price`]
                                                        ? 'border-rose-400 ring-1 ring-rose-200 bg-rose-50/20'
                                                        : 'border-stone-300'
                                                        }`}
                                                />
                                                {fieldErrors[`variants.${idx}.price`] && (
                                                    <p className="mt-0.5 text-[10px] text-rose-600">
                                                        {fieldErrors[`variants.${idx}.price`]}
                                                    </p>
                                                )}
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-semibold text-stone-600">
                                                    Initial Stock *
                                                </label>
                                                <input
                                                    type="number"
                                                    required
                                                    min="0"
                                                    value={v.stockQuantity}
                                                    onChange={(e) => {
                                                        const updated = [...variantsList];
                                                        updated[idx].stockQuantity = Number(e.target.value);
                                                        setVariantsList(updated);
                                                        clearFieldError(`variants.${idx}.stockQuantity`);
                                                    }}
                                                    className={`mt-1 w-full px-2 py-1.5 border rounded-md text-xs bg-white ${fieldErrors[`variants.${idx}.stockQuantity`]
                                                        ? 'border-rose-400 ring-1 ring-rose-200 bg-rose-50/20'
                                                        : 'border-stone-300'
                                                        }`}
                                                />
                                                {fieldErrors[`variants.${idx}.stockQuantity`] && (
                                                    <p className="mt-0.5 text-[10px] text-rose-600">
                                                        {fieldErrors[`variants.${idx}.stockQuantity`]}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {variantsList.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setVariantsList(variantsList.filter((_, i) => i !== idx))}
                                                        className="p-1.5 text-rose-500 hover:bg-rose-100 rounded-md"
                                                        title="Remove variant"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                                <label className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600 cursor-pointer">
                                                    <input
                                                        type="radio"
                                                        name="defaultVariant"
                                                        checked={v.isDefault}
                                                        onChange={() => {
                                                            const updated = variantsList.map((item, i) => ({
                                                                ...item,
                                                                isDefault: i === idx,
                                                            }));
                                                            setVariantsList(updated);
                                                        }}
                                                    />
                                                    <span>Default</span>
                                                </label>
                                            </div>
                                            <div className="col-span-full grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-stone-200/70">
                                                <div>
                                                    <label className="block text-[10px] font-semibold text-stone-600">
                                                        Net Product Weight (g)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        placeholder="e.g. 10000 for 10 kg"
                                                        value={v.weightGrams ?? ''}
                                                        onChange={(e) => {
                                                            const updated = [...variantsList];
                                                            updated[idx].weightGrams = e.target.value ? Number(e.target.value) : undefined;
                                                            setVariantsList(updated);
                                                            clearFieldError(`variants.${idx}.weightGrams`);
                                                        }}
                                                        className="mt-1 w-full px-2 py-1.5 border border-stone-300 rounded-md text-xs bg-white"
                                                    />
                                                    {fieldErrors[`variants.${idx}.weightGrams`] && (
                                                        <p className="mt-0.5 text-[10px] text-rose-600">{fieldErrors[`variants.${idx}.weightGrams`]}</p>
                                                    )}
                                                </div>
                                                <div>
                                                    <label className="block text-[10px] font-semibold text-stone-600">
                                                        Individual Shipping Weight (g) *
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        placeholder="Packed weight in grams"
                                                        value={v.shippingWeightGrams ?? ''}
                                                        onChange={(e) => {
                                                            const updated = [...variantsList];
                                                            updated[idx].shippingWeightGrams = e.target.value ? Number(e.target.value) : undefined;
                                                            setVariantsList(updated);
                                                            clearFieldError(`variants.${idx}.shippingWeightGrams`);
                                                        }}
                                                        className={`mt-1 w-full px-2 py-1.5 border rounded-md text-xs bg-white ${
                                                            !v.shippingWeightGrams ? 'border-amber-400 bg-amber-50/30' : 'border-stone-300'
                                                        }`}
                                                    />
                                                    {!v.shippingWeightGrams && (
                                                        <p className="mt-0.5 text-[10px] text-amber-700">
                                                            Required before Ekart booking
                                                        </p>
                                                    )}
                                                    {fieldErrors[`variants.${idx}.shippingWeightGrams`] && (
                                                        <p className="mt-0.5 text-[10px] text-rose-600">{fieldErrors[`variants.${idx}.shippingWeightGrams`]}</p>
                                                    )}
                                                </div>
                                                <div>
                                                    <label className="block text-[10px] font-semibold text-stone-600">
                                                        Unit Packaging Weight (g)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        placeholder="0"
                                                        value={v.packagingWeightGrams ?? 0}
                                                        onChange={(e) => {
                                                            const updated = [...variantsList];
                                                            updated[idx].packagingWeightGrams = e.target.value ? Number(e.target.value) : 0;
                                                            setVariantsList(updated);
                                                            clearFieldError(`variants.${idx}.packagingWeightGrams`);
                                                        }}
                                                        className="mt-1 w-full px-2 py-1.5 border border-stone-300 rounded-md text-xs bg-white"
                                                    />
                                                </div>
                                                <div className="col-span-full flex items-center justify-between pt-1">
                                                    <span className="text-[10px] text-stone-500">Weight Classification:</span>
                                                    <select
                                                        value={v.weightStatus || 'ESTIMATED'}
                                                        onChange={(e) => {
                                                            const updated = [...variantsList];
                                                            updated[idx].weightStatus = e.target.value as 'ESTIMATED' | 'VERIFIED';
                                                            setVariantsList(updated);
                                                        }}
                                                        className={`px-2 py-1 rounded border text-[11px] font-semibold ${
                                                            (v.weightStatus || 'ESTIMATED') === 'VERIFIED'
                                                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                                                : 'border-amber-300 bg-amber-50 text-amber-800'
                                                        }`}
                                                    >
                                                        <option value="ESTIMATED">Estimated (Approximate)</option>
                                                        <option value="VERIFIED">Verified (Measured)</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Product Images */}
                            <div className="space-y-4 pt-2">
                                <h4 className="font-bold text-stone-900 uppercase text-[11px] tracking-wider border-b border-stone-200 pb-1">
                                    3. Product Images
                                </h4>
                                {editingProduct ? (
                                    <div>
                                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mb-3">
                                            {editingProduct.images.map((img) => (
                                                <div
                                                    key={img.id}
                                                    className="relative rounded-lg border border-stone-200 overflow-hidden group aspect-square bg-stone-50"
                                                >
                                                    <img
                                                        src={img.url}
                                                        alt={img.altText || ''}
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => {
                                                            (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="%23999" stroke-width="1.5"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>';
                                                        }}
                                                    />
                                                    {img.isPrimary ? (
                                                        <span className="absolute bottom-1 left-1 bg-[#104332] text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
                                                            Primary
                                                        </span>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSetPrimaryImage(img.id)}
                                                            className="absolute bottom-1 left-1 bg-stone-900/80 hover:bg-[#104332] text-white text-[9px] font-medium px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                                                        >
                                                            Make Primary
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteImage(img.id)}
                                                        className="absolute top-1 right-1 p-1 bg-black/60 text-white rounded-md hover:bg-rose-600 transition-colors opacity-0 group-hover:opacity-100"
                                                        title="Delete image"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>

                                        <label className="inline-flex items-center gap-2 px-3 py-1.5 border border-stone-300 rounded-lg text-xs font-semibold text-stone-700 bg-white hover:bg-stone-50 cursor-pointer">
                                            <Upload className="w-3.5 h-3.5 text-stone-500" />
                                            <span>{uploadingImage ? 'Uploading image(s)...' : 'Upload Image(s)'}</span>
                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp,image/avif"
                                                multiple
                                                className="hidden"
                                                onChange={handleUploadImageModal}
                                                disabled={uploadingImage}
                                            />
                                        </label>
                                    </div>
                                ) : (
                                    <div>
                                        <label className="block text-[11px] font-semibold text-stone-700 mb-2">
                                            Select product images (Primary + Gallery):
                                        </label>
                                        <div className="flex items-center gap-4">
                                            {selectedFiles && selectedFiles.length > 0 ? (
                                                <div className="flex items-center gap-2">
                                                    {Array.from(selectedFiles).slice(0, 3).map((f, i) => (
                                                        <div key={i} className="relative w-16 h-16 rounded-xl border border-stone-200 overflow-hidden bg-stone-50 shrink-0">
                                                            <img
                                                                src={URL.createObjectURL(f)}
                                                                alt={`Preview ${i}`}
                                                                className="w-full h-full object-cover"
                                                            />
                                                            {i === 0 && (
                                                                <span className="absolute bottom-0.5 left-0.5 bg-[#104332] text-white text-[8px] font-bold px-1 rounded">
                                                                    Primary
                                                                </span>
                                                            )}
                                                        </div>
                                                    ))}
                                                    {selectedFiles.length > 3 && (
                                                        <span className="text-xs text-stone-500 font-semibold">
                                                            +{selectedFiles.length - 3} more
                                                        </span>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedFiles(null)}
                                                        className="p-1 bg-stone-200 hover:bg-rose-100 hover:text-rose-600 rounded text-stone-600 text-xs cursor-pointer ml-1"
                                                        title="Clear selected images"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ) : null}
                                            <label className="inline-flex items-center gap-2 px-3 py-1.5 border border-stone-300 rounded-lg text-xs font-semibold text-stone-700 bg-white hover:bg-stone-50 cursor-pointer">
                                                <Upload className="w-3.5 h-3.5 text-stone-500" />
                                                <span>
                                                    {selectedFiles && selectedFiles.length > 0
                                                        ? 'Select Different Images'
                                                        : 'Upload Images'}
                                                </span>
                                                <input
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp,image/avif"
                                                    multiple
                                                    className="hidden"
                                                    onChange={(e) => setSelectedFiles(e.target.files)}
                                                />
                                            </label>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Status / Publication */}
                            <div className="space-y-4 pt-2">
                                <h4 className="font-bold text-stone-900 uppercase text-[11px] tracking-wider border-b border-stone-200 pb-1">
                                    4. Publication State
                                </h4>
                                <div className="flex items-center gap-4">
                                    <label className="inline-flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="formStatus"
                                            value="ACTIVE"
                                            checked={formStatus === 'ACTIVE'}
                                            onChange={() => setFormStatus('ACTIVE')}
                                        />
                                        <span className="font-semibold text-emerald-800">
                                            Active (Publish to Storefront)
                                        </span>
                                    </label>
                                    <label className="inline-flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="formStatus"
                                            value="DRAFT"
                                            checked={formStatus === 'DRAFT'}
                                            onChange={() => setFormStatus('DRAFT')}
                                        />
                                        <span className="font-semibold text-amber-800">Draft (Save Unlisted)</span>
                                    </label>
                                </div>
                            </div>

                            {/* Submit Buttons */}
                            <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="px-4 py-2 border border-stone-300 rounded-xl text-xs font-semibold text-stone-700 hover:bg-stone-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={actionLoading}
                                    className="px-5 py-2 bg-[#104332] text-white rounded-xl text-xs font-semibold hover:bg-[#0A241C] disabled:opacity-50 flex items-center gap-2 shadow-md cursor-pointer"
                                >
                                    {actionLoading ? (
                                        <>
                                            <CircularLoader size="xs" color="white" />
                                            <span>Saving to PostgreSQL...</span>
                                        </>
                                    ) : (
                                        <span>Save & Synchronize Product</span>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
