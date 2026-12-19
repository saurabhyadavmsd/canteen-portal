const express = require('express');
const mongoose = require('mongoose');
const { Canteen, MenuItem } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const validId = (id) => mongoose.isValidObjectId(id);

async function vendorCanteen(req, res) {
  const canteen = await Canteen.findOne({ vendor: req.user.id });
  if (!canteen) res.status(404).json({ error: 'You have no canteen' });
  return canteen;
}

// ------------------------------------------------------------- public browsing
// GET /api/canteens?search=
router.get('/', async (req, res) => {
  const filter = req.query.search ? { name: new RegExp(escapeRegex(req.query.search), 'i') } : {};
  const canteens = await Canteen.find(filter).sort('name').lean();
  res.json(canteens);
});

// GET /api/canteens/:id/menu?category=&veg=true
router.get('/:id/menu', async (req, res) => {
  if (!validId(req.params.id)) return res.status(404).json({ error: 'Canteen not found' });
  const canteen = await Canteen.findById(req.params.id).lean();
  if (!canteen) return res.status(404).json({ error: 'Canteen not found' });
  const filter = { canteen: canteen._id };
  if (req.query.category) filter.category = req.query.category;
  if (req.query.veg === 'true') filter.isVeg = true;
  const items = await MenuItem.find(filter).sort('category name').lean();
  return res.json({ canteen, items });
});

// ------------------------------------------------------------- vendor actions
// PATCH /api/canteens/mine  {name?, location?, openingHours?, isOpen?}
router.patch('/mine', requireAuth, requireRole('vendor'), async (req, res) => {
  const canteen = await vendorCanteen(req, res);
  if (!canteen) return undefined;
  for (const key of ['name', 'location', 'openingHours', 'isOpen']) {
    if (req.body[key] !== undefined) canteen[key] = req.body[key];
  }
  await canteen.save();
  return res.json(canteen);
});

// POST /api/canteens/mine/menu  {name, price, description?, category?, isVeg?}
router.post('/mine/menu', requireAuth, requireRole('vendor'), async (req, res, next) => {
  try {
    const canteen = await vendorCanteen(req, res);
    if (!canteen) return undefined;
    const { name, price, description, category, isVeg, available } = req.body;
    const item = await MenuItem.create({ canteen: canteen._id, name, price, description, category, isVeg, available });
    return res.status(201).json(item);
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/canteens/mine/menu/:itemId
router.patch('/mine/menu/:itemId', requireAuth, requireRole('vendor'), async (req, res, next) => {
  try {
    const canteen = await vendorCanteen(req, res);
    if (!canteen) return undefined;
    if (!validId(req.params.itemId)) return res.status(404).json({ error: 'Item not found' });
    const allowed = ['name', 'price', 'description', 'category', 'isVeg', 'available'];
    const update = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
    const item = await MenuItem.findOneAndUpdate({ _id: req.params.itemId, canteen: canteen._id }, update, {
      new: true,
      runValidators: true,
    });
    if (!item) return res.status(404).json({ error: 'Item not found' });
    return res.json(item);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/canteens/mine/menu/:itemId
router.delete('/mine/menu/:itemId', requireAuth, requireRole('vendor'), async (req, res) => {
  const canteen = await vendorCanteen(req, res);
  if (!canteen) return undefined;
  if (!validId(req.params.itemId)) return res.status(404).json({ error: 'Item not found' });
  const result = await MenuItem.deleteOne({ _id: req.params.itemId, canteen: canteen._id });
  if (!result.deletedCount) return res.status(404).json({ error: 'Item not found' });
  return res.status(204).end();
});

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = router;
