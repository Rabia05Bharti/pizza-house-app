import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  fetchMenu,
  fetchCategories,
  createMenuItemApi,
  updateMenuItemApi,
  deleteMenuItemApi
} from '../services/api';
import { initialMenu } from '../data/initialMenu';

const LOCAL_MENU_KEY = 'pizza_house_custom_menu';

export const DEFAULT_CATEGORIES = [
  "All",
  "Gym Guyz",
  "Momos & Rolls",
  "Pizza Single Topping",
  "Pizza Veg Double Topping",
  "Kidz Pizza",
  "Pizza Veg-1",
  "Pizza Veg-2",
  "Pizza Veg-3",
  "Burgers",
  "Sandwich",
  "Pasta",
  "Fries",
  "Wraps",
  "Shakes",
  "Hot Dessert",
  "Mocktails",
  "Cold Desserts",
  "Breads",
  "Beverages"
];

const readLocalMenu = () => {
  try {
    const raw = localStorage.getItem(LOCAL_MENU_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch (e) {
    return null;
  }
};

const saveLocalMenu = (items) => {
  try {
    localStorage.setItem(LOCAL_MENU_KEY, JSON.stringify(items));
  } catch (e) {
    console.warn('Could not save menu locally:', e);
  }
};

const clearLocalMenu = () => {
  try {
    localStorage.removeItem(LOCAL_MENU_KEY);
  } catch (e) {}
};

const deriveCategories = (items = [], extraCategories = []) => {
  const categorySet = new Set(DEFAULT_CATEGORIES);
  if (Array.isArray(extraCategories)) {
    extraCategories.forEach(c => {
      if (c && typeof c === 'string') categorySet.add(c.trim());
    });
  }
  if (Array.isArray(items)) {
    items.forEach(item => {
      if (item && item.category && typeof item.category === 'string') {
        categorySet.add(item.category.trim());
      }
    });
  }
  return Array.from(categorySet);
};

const normalizeMenuItem = (itemData, fallbackId) => {
  const hasSizes = Boolean(itemData.hasSizes);
  const sizes = hasSizes && Array.isArray(itemData.sizes)
    ? itemData.sizes
        .filter(s => s && s.size && s.price !== '' && s.price !== null && s.price !== undefined && !Number.isNaN(Number(s.price)))
        .map(s => ({ size: s.size, price: Number(s.price) }))
    : [];

  return {
    ...itemData,
    _id: itemData._id || fallbackId,
    name: (itemData.name || '').trim(),
    category: (itemData.category || '').trim(),
    description: (itemData.description || '').trim(),
    hasSizes,
    sizes,
    price: hasSizes ? (sizes[0]?.price || 0) : (Number(itemData.price) || 0),
    isHealthFocused: Boolean(itemData.isHealthFocused),
    isAvailable: itemData.isAvailable !== undefined ? Boolean(itemData.isAvailable) : true
  };
};

export const loadMenuData = createAsyncThunk(
  'menu/loadMenuData',
  async ({ category = 'All', search = '' }, { rejectWithValue }) => {
    const localMenu = readLocalMenu();
    if (localMenu !== null) {
      return { items: localMenu, source: 'local' };
    }

    try {
      const data = await fetchMenu(category, search, true);
      return { items: data.data, source: 'server' };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch menu');
    }
  }
);

export const loadCategoriesData = createAsyncThunk(
  'menu/loadCategoriesData',
  async (_, { rejectWithValue }) => {
    try {
      const data = await fetchCategories();
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch categories');
    }
  }
);

export const addMenuItemThunk = createAsyncThunk(
  'menu/addMenuItem',
  async (itemData) => {
    const fallbackId = `local_menu_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const normalized = normalizeMenuItem(itemData, fallbackId);

    try {
      const data = await createMenuItemApi(normalized);
      if (data && data.data) {
        return { item: normalizeMenuItem(data.data, fallbackId), synced: true };
      }
    } catch (err) {
      console.warn('[Menu Local Mode] Saving new menu item locally:', err?.message || err);
    }

    return { item: normalized, synced: false };
  }
);

export const updateMenuItemThunk = createAsyncThunk(
  'menu/updateMenuItem',
  async ({ id, itemData }) => {
    const normalized = normalizeMenuItem({ ...itemData, _id: id }, id);

    try {
      const data = await updateMenuItemApi(id, normalized);
      if (data && data.data) {
        return { item: normalizeMenuItem(data.data, id), synced: true };
      }
    } catch (err) {
      console.warn('[Menu Local Mode] Updating menu item locally:', err?.message || err);
    }

    return { item: normalized, synced: false };
  }
);

export const deleteMenuItemThunk = createAsyncThunk(
  'menu/deleteMenuItem',
  async (id) => {
    try {
      await deleteMenuItemApi(id);
      return { id, synced: true };
    } catch (err) {
      console.warn('[Menu Local Mode] Deleting menu item locally:', err?.message || err);
      return { id, synced: false };
    }
  }
);

const initialSavedMenu = readLocalMenu();
const startingItems = initialSavedMenu !== null ? initialSavedMenu : initialMenu;

const menuSlice = createSlice({
  name: 'menu',
  initialState: {
    items: startingItems,
    categories: deriveCategories(startingItems),
    selectedCategory: 'All',
    searchQuery: '',
    loading: false,
    error: null,
    hasLocalEdits: initialSavedMenu !== null
  },
  reducers: {
    setSelectedCategory: (state, action) => {
      state.selectedCategory = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    resetMenuToDefault: (state) => {
      clearLocalMenu();
      state.items = initialMenu;
      state.categories = deriveCategories(initialMenu);
      state.hasLocalEdits = false;
      state.selectedCategory = 'All';
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadMenuData.pending, (state) => {
        state.loading = false; // Keep menu items visible immediately in 0ms
      })
      .addCase(loadMenuData.fulfilled, (state, action) => {
        state.loading = false;
        const { items, source } = action.payload || {};
        if (source === 'local' && Array.isArray(items)) {
          state.items = items;
          state.hasLocalEdits = true;
          state.categories = deriveCategories(items, state.categories);
        } else if (!state.hasLocalEdits && Array.isArray(items) && items.length > 0) {
          state.items = items;
          state.categories = deriveCategories(items, state.categories);
        }
      })
      .addCase(loadMenuData.rejected, (state) => {
        state.loading = false;
        // Keep initialMenu so the user never sees an error card!
        if (!state.hasLocalEdits && (!state.items || state.items.length === 0)) {
          state.items = initialMenu;
          state.categories = deriveCategories(initialMenu);
        }
      })
      .addCase(loadCategoriesData.fulfilled, (state, action) => {
        if (action.payload && action.payload.length > 0) {
          state.categories = deriveCategories(state.items, action.payload);
        }
      })
      .addCase(addMenuItemThunk.fulfilled, (state, action) => {
        const newItem = action.payload?.item;
        if (!newItem) return;
        state.items = [...state.items, newItem];
        state.categories = deriveCategories(state.items, state.categories);
        state.hasLocalEdits = true;
        saveLocalMenu(state.items);
      })
      .addCase(updateMenuItemThunk.fulfilled, (state, action) => {
        const updatedItem = action.payload?.item;
        if (!updatedItem) return;
        state.items = state.items.map(item =>
          String(item._id) === String(updatedItem._id) ? { ...item, ...updatedItem } : item
        );
        state.categories = deriveCategories(state.items, state.categories);
        state.hasLocalEdits = true;
        saveLocalMenu(state.items);
      })
      .addCase(deleteMenuItemThunk.fulfilled, (state, action) => {
        const deletedId = action.payload?.id;
        state.items = state.items.filter(item => String(item._id) !== String(deletedId));
        state.categories = deriveCategories(state.items);
        if (!state.categories.includes(state.selectedCategory)) {
          state.selectedCategory = 'All';
        }
        state.hasLocalEdits = true;
        saveLocalMenu(state.items);
      });
  }
});

export const { setSelectedCategory, setSearchQuery, resetMenuToDefault } = menuSlice.actions;
export default menuSlice.reducer;
