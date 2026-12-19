const express = require('express');
const bcrypt = require('bcryptjs');
const { User, Canteen } = require('../models');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register  {name, email, password, role, canteenName?, location?}
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role, phone, canteenName, location } = req.body;
    if (!name || !email || !password || !['consumer', 'vendor'].includes(role)) {
      return res.status(400).json({ error: 'name, email, password and role (consumer|vendor) are required' });
    }
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    if (role === 'vendor' && !canteenName) return res.status(400).json({ error: 'Vendors must give a canteenName' });
    if (await User.exists({ email: email.toLowerCase() })) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    const user = await User.create({ name, email, phone, role, passwordHash: await bcrypt.hash(password, 10) });
    let canteen = null;
    if (role === 'vendor') canteen = await Canteen.create({ name: canteenName, location, vendor: user._id });
    return res.status(201).json({ token: signToken(user), user: publicUser(user), canteen });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/login  {email, password}
router.post('/login', async (req, res, next) => {
  try {
    const { email = '', password = '' } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Wrong email or password' });
    }
    return res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const canteen = user.role === 'vendor' ? await Canteen.findOne({ vendor: user._id }) : null;
  return res.json({ user: publicUser(user), canteen });
});

function publicUser(u) {
  return { id: u._id, name: u.name, email: u.email, role: u.role, phone: u.phone };
}

module.exports = router;
