/* Fill the database with demo vendors, canteens, menus and a consumer.
 *   npm run seed    (or: docker compose exec server node src/seed.js)
 * All demo accounts use the password "password123".
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { User, Canteen, MenuItem, Order } = require('./models');

const DEMO = [
  {
    vendor: { name: 'Ravi Kumar', email: 'juice@demo.com' },
    canteen: { name: 'Juice Corner', location: 'Near Library' },
    menu: [
      ['Mango Shake', 60, 'Drinks'], ['Cold Coffee', 50, 'Drinks'],
      ['Fruit Bowl', 70, 'Snacks'], ['Veg Sandwich', 45, 'Snacks'],
    ],
  },
  {
    vendor: { name: 'Anita Sharma', email: 'mess@demo.com' },
    canteen: { name: 'Main Mess Canteen', location: 'Hostel Block A' },
    menu: [
      ['Veg Thali', 90, 'Meals'], ['Paneer Butter Masala', 120, 'Meals'],
      ['Masala Dosa', 60, 'South Indian'], ['Chicken Biryani', 150, 'Meals', false],
    ],
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/canteen_portal');
  await Promise.all([User, Canteen, MenuItem, Order].map((M) => M.deleteMany({})));
  const passwordHash = await bcrypt.hash('password123', 10);
  for (const d of DEMO) {
    const vendor = await User.create({ ...d.vendor, role: 'vendor', passwordHash });
    const canteen = await Canteen.create({ ...d.canteen, vendor: vendor._id });
    await MenuItem.insertMany(
      d.menu.map(([name, price, category, isVeg = true]) => ({ canteen: canteen._id, name, price, category, isVeg }))
    );
  }
  await User.create({ name: 'Demo Student', email: 'student@demo.com', role: 'consumer', passwordHash });
  console.log('Seeded. Log in as student@demo.com, juice@demo.com or mess@demo.com (password123).');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
