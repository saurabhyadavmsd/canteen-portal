const express = require('express');
const mongoose = require('mongoose');
const { Canteen, MenuItem, Order } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Which status a vendor may move an order to from its current status.
const VENDOR_TRANSITIONS = {
  placed: ['accepted', 'rejected'],
  accepted: ['preparing', 'ready'],
  preparing: ['ready'],
  ready: ['completed'],
};

// POST /api/orders  {canteenId, items: [{menuItemId, quantity}], note?}   (consumer)
router.post('/', requireAuth, requireRole('consumer'), async (req, res, next) => {
  try {
    const { canteenId, items = [], note = '' } = req.body;
    if (!mongoose.isValidObjectId(canteenId) || !items.length) {
      return res.status(400).json({ error: 'canteenId and at least one item are required' });
    }
    const canteen = await Canteen.findById(canteenId);
    if (!canteen) return res.status(404).json({ error: 'Canteen not found' });
    if (!canteen.isOpen) return res.status(409).json({ error: `${canteen.name} is closed right now` });

    const ids = items.map((i) => i.menuItemId).filter((id) => mongoose.isValidObjectId(id));
    const menu = await MenuItem.find({ _id: { $in: ids }, canteen: canteen._id });
    const byId = new Map(menu.map((m) => [m._id.toString(), m]));

    const lines = [];
    for (const { menuItemId, quantity } of items) {
      const m = byId.get(String(menuItemId));
      const qty = Number(quantity);
      if (!m) return res.status(400).json({ error: `Item ${menuItemId} is not on this canteen's menu` });
      if (!m.available) return res.status(409).json({ error: `${m.name} is not available` });
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
        return res.status(400).json({ error: 'Quantity must be a whole number from 1 to 20' });
      }
      lines.push({ menuItem: m._id, name: m.name, price: m.price, quantity: qty });
    }
    // Prices come from the database, never from the client.
    const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
    const order = await Order.create({ consumer: req.user.id, canteen: canteen._id, items: lines, total, note });
    return res.status(201).json(order);
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders/mine   (consumer: own orders; vendor: their canteen's orders)  ?status=
router.get('/mine', requireAuth, async (req, res) => {
  const filter = {};
  if (req.user.role === 'consumer') {
    filter.consumer = req.user.id;
  } else {
    const canteen = await Canteen.findOne({ vendor: req.user.id });
    if (!canteen) return res.json([]);
    filter.canteen = canteen._id;
  }
  if (req.query.status) filter.status = req.query.status;
  const orders = await Order.find(filter)
    .sort('-createdAt')
    .populate('canteen', 'name location')
    .populate('consumer', 'name phone')
    .lean();
  return res.json(orders);
});

// PATCH /api/orders/:id/status  {status}   (vendor)
router.patch('/:id/status', requireAuth, requireRole('vendor'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Order not found' });
  const canteen = await Canteen.findOne({ vendor: req.user.id });
  const order = canteen && (await Order.findOne({ _id: req.params.id, canteen: canteen._id }));
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const next = req.body.status;
  if (!(VENDOR_TRANSITIONS[order.status] || []).includes(next)) {
    return res.status(409).json({ error: `Cannot change an order from ${order.status} to ${next}` });
  }
  order.status = next;
  await order.save();
  return res.json(order);
});

// POST /api/orders/:id/cancel   (consumer, only while still "placed")
router.post('/:id/cancel', requireAuth, requireRole('consumer'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Order not found' });
  const order = await Order.findOne({ _id: req.params.id, consumer: req.user.id });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status !== 'placed') return res.status(409).json({ error: 'Only orders not yet accepted can be cancelled' });
  order.status = 'cancelled';
  await order.save();
  return res.json(order);
});

module.exports = router;
