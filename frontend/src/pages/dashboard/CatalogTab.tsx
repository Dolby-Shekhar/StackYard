import { useState, type FormEvent, type ReactElement } from 'react';
import { Link } from 'react-router-dom';

import { EmptyState } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../lib/api';
import { formatCurrency, getProductId, getProductImage } from '../../lib/format';
import type { Product } from '../../lib/types';
import { PRODUCT_CATEGORIES } from '../../lib/types';

interface CatalogTabProps {
  products: Product[];
  onChanged: () => void;
}

interface Draft {
  name: string;
  category: string;
  description: string;
  price: string;
  inventory: string;
  tags: string;
  imageUrls: string;
}

const emptyDraft: Draft = { name: '', category: 'Software', description: '', price: '', inventory: '1', tags: '', imageUrls: '' };

function ProductForm({ onCreated }: { onCreated: () => void }): ReactElement {
  const { notify } = useToast();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (field: keyof Draft, value: string): void => setDraft((current) => ({ ...current, [field]: value }));
  const imageList = draft.imageUrls.split('\n').map((url) => url.trim()).filter(Boolean);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError(null);

    const price = Number(draft.price);
    const inventory = Number(draft.inventory);

    if (!Number.isFinite(price) || price < 0) {
      setError('Enter a price of 0 or more.');
      return;
    }
    if (!Number.isInteger(inventory) || inventory < 0) {
      setError('Stock must be a whole number of 0 or more.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/marketplace/products', {
        name: draft.name.trim(),
        description: draft.description.trim(),
        category: draft.category,
        price,
        inventory,
        imageUrl: imageList[0] ?? '',
        images: imageList,
        tags: draft.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      });
      setDraft(emptyDraft);
      notify(`“${draft.name.trim()}” is now live in the marketplace.`);
      onCreated();
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'We couldn’t publish this product. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="card space-y-4 p-5">
      <h3 className="text-lg">New product</h3>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="p-name" className="field-label">Product name</label>
          <input id="p-name" value={draft.name} onChange={(event) => set('name', event.target.value)} className="input" required placeholder="Route Optimizer Pro" />
        </div>
        <div>
          <label htmlFor="p-category" className="field-label">Category</label>
          <select id="p-category" value={draft.category} onChange={(event) => set('category', event.target.value)} className="input">
            {PRODUCT_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="p-description" className="field-label">Description</label>
        <textarea id="p-description" value={draft.description} onChange={(event) => set('description', event.target.value)} className="input" rows={3} required placeholder="What it does, who it’s for, and what’s included." />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="p-price" className="field-label">Price (₹)</label>
          <input id="p-price" type="number" min="0" step="0.01" value={draft.price} onChange={(event) => set('price', event.target.value)} className="input" required />
        </div>
        <div>
          <label htmlFor="p-stock" className="field-label">Units in stock</label>
          <input id="p-stock" type="number" min="0" step="1" value={draft.inventory} onChange={(event) => set('inventory', event.target.value)} className="input" required />
        </div>
        <div>
          <label htmlFor="p-tags" className="field-label">Tags</label>
          <input id="p-tags" value={draft.tags} onChange={(event) => set('tags', event.target.value)} className="input" placeholder="ai, logistics" />
          <p className="field-hint">Separate with commas.</p>
        </div>
      </div>

      <div>
        <label htmlFor="p-images" className="field-label">Image links</label>
        <textarea id="p-images" value={draft.imageUrls} onChange={(event) => set('imageUrls', event.target.value)} className="input" rows={2} placeholder="One link per line. The first becomes the cover image." />
        {imageList.length > 0 && (
          <div className="mt-2 flex gap-2">
            {imageList.slice(0, 4).map((url) => <img key={url} src={url} alt="" className="h-14 w-20 rounded-md bg-sunken object-cover" />)}
          </div>
        )}
      </div>

      {error && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

      <button type="submit" disabled={submitting} className="btn-primary">{submitting ? 'Publishing…' : 'Publish product'}</button>
    </form>
  );
}

function ProductRow({ product, onChanged }: { product: Product; onChanged: () => void }): ReactElement {
  const { notify } = useToast();
  const id = getProductId(product);
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [price, setPrice] = useState(String(product.price));
  const [inventory, setInventory] = useState(String(product.inventory ?? 0));
  const [busy, setBusy] = useState(false);

  const save = async (): Promise<void> => {
    const nextPrice = Number(price);
    const nextInventory = Number(inventory);

    if (!Number.isFinite(nextPrice) || nextPrice < 0 || !Number.isInteger(nextInventory) || nextInventory < 0) {
      notify('Price must be 0 or more and stock must be a whole number.', 'error');
      return;
    }

    setBusy(true);
    try {
      await api.patch(`/marketplace/products/${id}`, { price: nextPrice, inventory: nextInventory });
      notify('Listing updated.');
      setEditing(false);
      onChanged();
    } catch (error) {
      notify(getErrorMessage(error, 'We couldn’t update this listing.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (): Promise<void> => {
    setBusy(true);
    try {
      await api.delete(`/marketplace/products/${id}`);
      notify(`“${product.name}” was removed from the marketplace.`);
      onChanged();
    } catch (error) {
      notify(getErrorMessage(error, 'We couldn’t remove this listing.'), 'error');
      setBusy(false);
    }
  };

  const stock = product.inventory ?? 0;

  return (
    <tr className="border-t border-line align-middle">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <img src={getProductImage(product)} alt="" className="hidden h-12 w-16 rounded-md bg-sunken object-cover sm:block" />
          <div className="min-w-0">
            <Link to={`/product/${id}`} className="block max-w-56 truncate font-medium hover:underline">{product.name}</Link>
            <p className="text-xs text-muted">{product.category}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        {editing ? (
          <>
            <label htmlFor={`price-${id}`} className="sr-only">Price</label>
            <input id={`price-${id}`} type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} className="input w-28" />
          </>
        ) : formatCurrency(product.price)}
      </td>
      <td className="px-4 py-3">
        {editing ? (
          <>
            <label htmlFor={`stock-${id}`} className="sr-only">Units in stock</label>
            <input id={`stock-${id}`} type="number" min="0" step="1" value={inventory} onChange={(event) => setInventory(event.target.value)} className="input w-24" />
          </>
        ) : (
          <span className={stock === 0 ? 'badge-danger' : stock <= 5 ? 'badge-warn' : ''}>{stock === 0 ? 'Sold out' : `${stock} units`}</span>
        )}
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-2">
          {editing ? (
            <>
              <button type="button" onClick={() => void save()} disabled={busy} className="btn-primary btn-sm">Save</button>
              <button type="button" onClick={() => { setEditing(false); setPrice(String(product.price)); setInventory(String(product.inventory ?? 0)); }} className="btn-secondary btn-sm">Cancel</button>
            </>
          ) : confirmingDelete ? (
            <>
              <span className="self-center text-sm text-muted">Remove listing?</span>
              <button type="button" onClick={() => void remove()} disabled={busy} className="btn-danger btn-sm">Yes, remove</button>
              <button type="button" onClick={() => setConfirmingDelete(false)} className="btn-secondary btn-sm">Keep</button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setEditing(true)} className="btn-secondary btn-sm">Edit</button>
              <button type="button" onClick={() => setConfirmingDelete(true)} className="btn-ghost btn-sm" aria-label={`Remove ${product.name}`}>Remove</button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

export function CatalogTab({ products, onChanged }: CatalogTabProps): ReactElement {
  const [showForm, setShowForm] = useState(products.length === 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl">Your catalog</h2>
          <p className="text-sm text-muted">Update price and stock in place. Changes go live in the marketplace immediately.</p>
        </div>
        <button type="button" onClick={() => setShowForm((open) => !open)} className={showForm ? 'btn-secondary' : 'btn-primary'}>
          {showForm ? 'Close form' : 'Add product'}
        </button>
      </div>

      {showForm && <ProductForm onCreated={() => { onChanged(); setShowForm(false); }} />}

      {products.length === 0 ? (
        !showForm && <EmptyState title="No products yet" description="Publish your first product and it will appear in the marketplace right away." actionLabel="Add product" onAction={() => setShowForm(true)} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Your published products</caption>
            <thead className="bg-sunken text-muted">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">Product</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Price</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Stock</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => <ProductRow key={getProductId(product)} product={product} onChanged={onChanged} />)}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
