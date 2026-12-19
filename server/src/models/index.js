const mongoose = require('mongoose');

const { Schema, model } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['consumer', 'vendor'], required: true },
    phone: { type: String, trim: true },
  },
  { timestamps: true }
);

const canteenSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    location: { type: String, trim: true, default: '' },
    openingHours: { type: String, default: '09:00-21:00' },
    isOpen: { type: Boolean, default: true },
    vendor: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  },
  { timestamps: true }
);

const menuItemSchema = new Schema(
  {
    canteen: { type: Schema.Types.ObjectId, ref: 'Canteen', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, default: 'General' },
    isVeg: { type: Boolean, default: true },
    available: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const ORDER_STATUSES = ['placed', 'accepted', 'preparing', 'ready', 'completed', 'rejected', 'cancelled'];

const orderSchema = new Schema(
  {
    consumer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    canteen: { type: Schema.Types.ObjectId, ref: 'Canteen', required: true, index: true },
    items: [
      {
        menuItem: { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true },
        name: String,
        price: Number,
        quantity: { type: Number, min: 1, required: true },
      },
    ],
    total: { type: Number, required: true },
    note: { type: String, default: '' },
    status: { type: String, enum: ORDER_STATUSES, default: 'placed' },
  },
  { timestamps: true }
);

module.exports = {
  User: model('User', userSchema),
  Canteen: model('Canteen', canteenSchema),
  MenuItem: model('MenuItem', menuItemSchema),
  Order: model('Order', orderSchema),
  ORDER_STATUSES,
};
