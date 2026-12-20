import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import MenuItem from '../models/MenuItem.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const seedData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data', 'seedMenu.json'), 'utf8'));

// In-memory fallback if MongoDB connection is not active
let inMemoryMenu = seedData.map((item, index) => ({
  _id: `mem-${index + 1}`,
  ...item
}));

const DEFAULT_CATEGORIES = [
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

const normalizeMenuItemPayload = (body = {}) => {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const hasSizes = Boolean(body.hasSizes);
  const isHealthFocused = Boolean(body.isHealthFocused);
  const isAvailable = body.isAvailable !== undefined ? Boolean(body.isAvailable) : true;
  const image = typeof body.image === 'string' ? body.image.trim() : '';

  const payload = {
    name,
    category,
    description,
    hasSizes,
    isHealthFocused,
    isAvailable,
    image
  };

  if (hasSizes) {
    const validSizes = Array.isArray(body.sizes)
      ? body.sizes
          .filter(s => s && s.size && s.price !== '' && s.price !== null && s.price !== undefined && !Number.isNaN(Number(s.price)))
          .map(s => ({
            size: s.size,
            price: Number(s.price)
          }))
      : [];
    payload.sizes = validSizes;
    payload.price = validSizes.length > 0 ? validSizes[0].price : 0;
  } else {
    payload.price = Number(body.price) || 0;
    payload.sizes = [];
  }

  return payload;
};

export const getMenuItems = async (req, res) => {
  try {
    const { category, search, includeUnavailable } = req.query;
    const showAll = includeUnavailable === 'true';
    let items;

    // Check if MongoDB is connected; if not, immediately use in-memory store in 0ms
    if (mongoose.connection.readyState === 1) {
      try {
        let query = showAll ? {} : { isAvailable: true };
        if (category && category !== 'All') {
          query.category = category;
        }
        if (search) {
          query.name = { $regex: search, $options: 'i' };
        }
        items = await MenuItem.find(query).sort({ isHealthFocused: -1, name: 1 });
        if (!items || items.length === 0) {
          items = inMemoryMenu;
        }
      } catch (dbErr) {
        items = inMemoryMenu;
      }
    } else {
      items = inMemoryMenu;
    }

    // Apply filters on in-memory items if used
    if (!showAll) {
      items = items.filter(i => i.isAvailable !== false);
    }
    if (category && category !== 'All') {
      items = items.filter(i => i.category === category);
    }
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(i => i.name.toLowerCase().includes(q) || (i.description && i.description.toLowerCase().includes(q)));
    }

    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getCategories = async (req, res) => {
  try {
    const categorySet = new Set(DEFAULT_CATEGORIES);

    if (mongoose.connection.readyState === 1) {
      try {
        const dbCategories = await MenuItem.distinct('category');
        dbCategories.forEach(c => {
          if (c && typeof c === 'string') categorySet.add(c);
        });
      } catch (dbErr) {
        inMemoryMenu.forEach(item => {
          if (item.category) categorySet.add(item.category);
        });
      }
    } else {
      inMemoryMenu.forEach(item => {
        if (item.category) categorySet.add(item.category);
      });
    }

    res.status(200).json({ success: true, data: Array.from(categorySet) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createMenuItem = async (req, res) => {
  try {
    const payload = normalizeMenuItemPayload(req.body);
    if (!payload.name || !payload.category) {
      return res.status(400).json({ success: false, message: 'Name and category are required' });
    }
    if (payload.hasSizes && payload.sizes.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one size with a valid price is required' });
    }

    if (mongoose.connection.readyState === 1) {
      const created = await MenuItem.create(payload);
      return res.status(201).json({ success: true, data: created });
    }

    const newItem = {
      _id: `mem-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      ...payload
    };
    inMemoryMenu.push(newItem);
    return res.status(201).json({ success: true, data: newItem });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateMenuItem = async (req, res) => {
  try {
    const { id } = req.params;
    const payload = normalizeMenuItemPayload(req.body);
    if (!payload.name || !payload.category) {
      return res.status(400).json({ success: false, message: 'Name and category are required' });
    }
    if (payload.hasSizes && payload.sizes.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one size with a valid price is required' });
    }

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const updated = await MenuItem.findByIdAndUpdate(id, payload, { new: true, runValidators: true });
      if (!updated) {
        return res.status(404).json({ success: false, message: 'Menu item not found' });
      }
      return res.status(200).json({ success: true, data: updated });
    }

    const index = inMemoryMenu.findIndex(item => String(item._id) === String(id));
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }
    inMemoryMenu[index] = {
      ...inMemoryMenu[index],
      ...payload,
      _id: inMemoryMenu[index]._id
    };
    return res.status(200).json({ success: true, data: inMemoryMenu[index] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteMenuItem = async (req, res) => {
  try {
    const { id } = req.params;

    if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(id)) {
      const deleted = await MenuItem.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Menu item not found' });
      }
      return res.status(200).json({ success: true, data: deleted });
    }

    const index = inMemoryMenu.findIndex(item => String(item._id) === String(id));
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }
    const [deleted] = inMemoryMenu.splice(index, 1);
    return res.status(200).json({ success: true, data: deleted });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
