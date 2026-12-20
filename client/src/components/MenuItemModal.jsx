import React, { useState, useEffect } from 'react';
import { X, Save, Plus, AlertCircle, Dumbbell } from 'lucide-react';

const NEW_CATEGORY_VALUE = '__NEW_CATEGORY__';
const SIZE_LABELS = ['Regular', 'Medium', 'Large'];

export default function MenuItemModal({ isOpen, onClose, onSave, itemToEdit, categories = [] }) {
  const selectableCategories = categories.filter(c => c && c !== 'All');

  const [name, setName] = useState('');
  const [category, setCategory] = useState(selectableCategories[0] || 'Pizza Single Topping');
  const [customCategory, setCustomCategory] = useState('');
  const [description, setDescription] = useState('');
  const [hasSizes, setHasSizes] = useState(false);
  const [price, setPrice] = useState('');
  const [sizePrices, setSizePrices] = useState({ Regular: '', Medium: '', Large: '' });
  const [isHealthFocused, setIsHealthFocused] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    setError('');
    setIsSaving(false);

    if (itemToEdit) {
      setName(itemToEdit.name || '');
      const existingCategory = itemToEdit.category || selectableCategories[0] || '';
      if (selectableCategories.includes(existingCategory)) {
        setCategory(existingCategory);
        setCustomCategory('');
      } else if (existingCategory) {
        setCategory(NEW_CATEGORY_VALUE);
        setCustomCategory(existingCategory);
      } else {
        setCategory(selectableCategories[0] || NEW_CATEGORY_VALUE);
        setCustomCategory('');
      }
      setDescription(itemToEdit.description || '');
      setHasSizes(Boolean(itemToEdit.hasSizes));
      setPrice(itemToEdit.price !== undefined && itemToEdit.price !== null ? String(itemToEdit.price) : '');

      const nextSizePrices = { Regular: '', Medium: '', Large: '' };
      if (Array.isArray(itemToEdit.sizes)) {
        itemToEdit.sizes.forEach(s => {
          if (s && s.size && nextSizePrices.hasOwnProperty(s.size)) {
            nextSizePrices[s.size] = String(s.price);
          }
        });
      }
      setSizePrices(nextSizePrices);
      setIsHealthFocused(Boolean(itemToEdit.isHealthFocused));
      setIsAvailable(itemToEdit.isAvailable !== false);
    } else {
      setName('');
      setCategory(selectableCategories[0] || 'Pizza Single Topping');
      setCustomCategory('');
      setDescription('');
      setHasSizes(false);
      setPrice('');
      setSizePrices({ Regular: '', Medium: '', Large: '' });
      setIsHealthFocused(false);
      setIsAvailable(true);
    }
  }, [isOpen, itemToEdit]);

  if (!isOpen) return null;

  const isEditing = Boolean(itemToEdit);

  const handleCategoryChange = (value) => {
    setCategory(value);
    if (value === 'Gym Guyz') {
      setIsHealthFocused(true);
    }
  };

  const handleSizePriceChange = (sizeLabel, val) => {
    setSizePrices(prev => ({ ...prev, [sizeLabel]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const finalCategory = (category === NEW_CATEGORY_VALUE ? customCategory : category).trim();

    if (!trimmedName) {
      setError('Please enter an item name.');
      return;
    }

    if (!finalCategory) {
      setError('Please select or enter a category.');
      return;
    }

    let payload = {
      name: trimmedName,
      category: finalCategory,
      description: description.trim(),
      hasSizes,
      isHealthFocused: Boolean(isHealthFocused),
      isAvailable: Boolean(isAvailable),
      image: itemToEdit?.image || ''
    };

    if (hasSizes) {
      const sizes = SIZE_LABELS
        .map(sizeLabel => ({
          size: sizeLabel,
          raw: sizePrices[sizeLabel]
        }))
        .filter(s => s.raw !== '' && s.raw !== null && s.raw !== undefined)
        .map(s => ({
          size: s.size,
          price: Number(s.raw)
        }));

      if (sizes.length === 0) {
        setError('Please enter a price for at least one size (Regular, Medium, or Large).');
        return;
      }

      if (sizes.some(s => Number.isNaN(s.price) || s.price < 0)) {
        setError('Size prices must be valid non-negative numbers.');
        return;
      }

      payload.sizes = sizes;
      payload.price = sizes[0].price;
    } else {
      const parsedPrice = Number(price);
      if (price === '' || Number.isNaN(parsedPrice) || parsedPrice < 0) {
        setError('Please enter a valid non-negative price.');
        return;
      }
      payload.price = parsedPrice;
      payload.sizes = [];
    }

    setIsSaving(true);
    try {
      await onSave(payload, itemToEdit);
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save menu item. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div>
            <h3 className="text-lg font-black text-slate-900">
              {isEditing ? 'Edit Menu Item' : 'Add New Menu Item'}
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              {isEditing ? `Updating "${itemToEdit.name}"` : 'Changes appear instantly on the customer menu'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-full transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          
          {error && (
            <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl text-xs font-bold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Item Name */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
              Item Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Paneer Tikka Pizza"
              className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 rounded-xl text-sm font-semibold text-slate-900 outline-none transition-all"
              required
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
              Category <span className="text-rose-500">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 rounded-xl text-sm font-semibold text-slate-900 outline-none cursor-pointer transition-all"
            >
              {selectableCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
              <option value={NEW_CATEGORY_VALUE}>+ Add New Category...</option>
            </select>

            {category === NEW_CATEGORY_VALUE && (
              <input
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Enter new category name (e.g., Combos)"
                className="mt-2 w-full px-3.5 py-2.5 bg-amber-50/60 focus:bg-white border border-amber-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 rounded-xl text-sm font-semibold text-slate-900 outline-none transition-all"
              />
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
              Description <span className="text-slate-400 font-semibold normal-case">(Optional)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Short description of ingredients or portion..."
              className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 rounded-xl text-sm font-medium text-slate-900 outline-none transition-all resize-none"
            />
          </div>

          {/* Pricing Mode Switch */}
          <div>
            <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
              Pricing Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setHasSizes(false)}
                className={`py-2.5 px-3 rounded-xl text-xs font-black border transition-all ${
                  !hasSizes
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Single Price
              </button>
              <button
                type="button"
                onClick={() => setHasSizes(true)}
                className={`py-2.5 px-3 rounded-xl text-xs font-black border transition-all ${
                  hasSizes
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Sizes (R / M / L)
              </button>
            </div>
          </div>

          {/* Price Inputs */}
          {!hasSizes ? (
            <div>
              <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
                Price (₹) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-black text-sm">₹</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0"
                  className="w-full pl-8 pr-3.5 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 rounded-xl text-sm font-black text-slate-900 outline-none transition-all"
                  required
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
                Prices by Size (₹) <span className="text-slate-400 font-semibold normal-case">(fill at least one)</span>
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {SIZE_LABELS.map((sizeLabel) => (
                  <div key={sizeLabel} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <span className="text-[11px] font-extrabold text-slate-600 block mb-1">{sizeLabel}</span>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={sizePrices[sizeLabel]}
                        onChange={(e) => handleSizePriceChange(sizeLabel, e.target.value)}
                        placeholder="--"
                        className="w-full pl-5 pr-2 py-1.5 bg-white border border-slate-200 focus:border-rose-500 rounded-lg text-xs font-black text-slate-900 outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <label className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
              isAvailable ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}>
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded"
              />
              <span className="text-xs font-extrabold">Available on Menu</span>
            </label>

            <label className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
              isHealthFocused ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}>
              <input
                type="checkbox"
                checked={isHealthFocused}
                onChange={(e) => setIsHealthFocused(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded"
              />
              <span className="text-xs font-extrabold flex items-center gap-1">
                <Dumbbell className="w-3.5 h-3.5 text-emerald-600" />
                <span>High Protein Badge</span>
              </span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-black shadow-md shadow-rose-500/20 transition-all"
            >
              {isEditing ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{isSaving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add to Menu'}</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
