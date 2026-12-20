import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  addMenuItemThunk,
  updateMenuItemThunk,
  deleteMenuItemThunk,
  resetMenuToDefault
} from '../redux/menuSlice';
import MenuItemModal from './MenuItemModal';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  RotateCcw,
  Utensils,
  Dumbbell,
  CheckCircle2
} from 'lucide-react';

export default function AdminMenuManager() {
  const dispatch = useDispatch();
  const { items, categories, hasLocalEdits } = useSelector((state) => state.menu);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const showFeedback = (msg) => {
    setFeedbackMessage(msg);
    setTimeout(() => {
      setFeedbackMessage(prev => (prev === msg ? '' : prev));
    }, 3000);
  };

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter(item => {
      if (!item) return false;
      const matchesCat = filterCategory === 'All' || item.category === filterCategory;
      const matchesSearch = !q ||
        (item.name && item.name.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.category && item.category.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [items, filterCategory, searchTerm]);

  const availableCount = useMemo(
    () => items.filter(i => i && i.isAvailable !== false).length,
    [items]
  );
  const hiddenCount = items.length - availableCount;
  const activeCategoryCount = useMemo(
    () => new Set(items.map(i => i?.category).filter(Boolean)).size,
    [items]
  );

  const handleOpenAdd = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleSaveItem = async (payload, originalItem) => {
    if (originalItem) {
      await dispatch(updateMenuItemThunk({ id: originalItem._id, itemData: payload }));
      showFeedback(`Updated "${payload.name}"`);
    } else {
      await dispatch(addMenuItemThunk(payload));
      showFeedback(`Added "${payload.name}" to menu`);
    }
  };

  const handleToggleAvailability = async (item) => {
    const nextAvailable = item.isAvailable === false;
    await dispatch(updateMenuItemThunk({
      id: item._id,
      itemData: { ...item, isAvailable: nextAvailable }
    }));
    showFeedback(nextAvailable ? `"${item.name}" is now visible on menu` : `"${item.name}" hidden from menu`);
  };

  const handleDeleteItem = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    await dispatch(deleteMenuItemThunk(item._id));
    showFeedback(`Deleted "${item.name}"`);
  };

  const handleResetMenu = () => {
    if (!window.confirm('Reset menu back to the default Pizza House items? All added/edited items on this device will be cleared.')) return;
    dispatch(resetMenuToDefault());
    setFilterCategory('All');
    setSearchTerm('');
    showFeedback('Menu reset to default items');
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* Status Banner */}
      {feedbackMessage && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-xs font-extrabold shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Items</span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">{items.length}</span>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">Available</span>
          <span className="text-2xl font-black text-emerald-600 mt-1 block">{availableCount}</span>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">Hidden / Out</span>
          <span className="text-2xl font-black text-amber-600 mt-1 block">{hiddenCount}</span>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider block">Categories</span>
          <span className="text-2xl font-black text-rose-600 mt-1 block">{activeCategoryCount}</span>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search menu items to edit..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 rounded-xl text-xs font-semibold text-slate-900 outline-none transition-all"
            />
          </div>

          {/* Category Filter */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 focus:border-rose-500 rounded-xl text-xs font-bold text-slate-800 outline-none cursor-pointer"
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>
                {cat === 'All' ? `All Categories (${items.length})` : cat}
              </option>
            ))}
          </select>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {hasLocalEdits && (
            <button
              type="button"
              onClick={handleResetMenu}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all"
              title="Restore original default menu items"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md shadow-rose-500/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Item</span>
          </button>
        </div>

      </div>

      {/* Items Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 text-slate-400">
          <Utensils className="w-12 h-12 mx-auto mb-3 stroke-1 text-slate-300" />
          <p className="text-base font-bold text-slate-700">No menu items match your filter</p>
          <p className="text-xs text-slate-400 mt-1">Try another search or add a new item using the button above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isAvailable = item.isAvailable !== false;
            return (
              <div
                key={item._id || item.name}
                className={`bg-white rounded-2xl p-5 border shadow-xs flex flex-col justify-between gap-4 transition-all ${
                  isAvailable
                    ? 'border-slate-200/90 hover:border-rose-300 hover:shadow-md'
                    : 'border-amber-200 bg-amber-50/30 opacity-85'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                        {item.category}
                      </span>
                      {item.isHealthFocused && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-600 text-white uppercase inline-flex items-center gap-1">
                          <Dumbbell className="w-2.5 h-2.5" />
                          <span>Healthy</span>
                        </span>
                      )}
                      {!isAvailable && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300 uppercase">
                          Hidden
                        </span>
                      )}
                    </div>

                    {!item.hasSizes && (
                      <span className="text-lg font-black text-slate-900 shrink-0">
                        ₹{item.price}
                      </span>
                    )}
                  </div>

                  <h3 className="font-extrabold text-slate-900 text-base leading-snug">
                    {item.name}
                  </h3>

                  {item.description && (
                    <p className="text-xs text-slate-500 font-medium line-clamp-2">
                      {item.description}
                    </p>
                  )}

                  {item.hasSizes && Array.isArray(item.sizes) && item.sizes.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.sizes.map((s) => (
                        <span
                          key={s.size}
                          className="text-[11px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-lg"
                        >
                          {s.size[0]}: ₹{s.price}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Card Actions */}
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(item)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(item)}
                    className={`flex items-center justify-center gap-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      isAvailable
                        ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                    }`}
                    title={isAvailable ? 'Hide from customer menu' : 'Show on customer menu'}
                  >
                    {isAvailable ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{isAvailable ? 'Hide' : 'Show'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item)}
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-all"
                    title="Delete item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <MenuItemModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveItem}
        itemToEdit={editingItem}
        categories={categories}
      />

    </div>
  );
}
