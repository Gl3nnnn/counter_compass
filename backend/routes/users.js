const express = require('express');
const { body, validationResult } = require('express-validator');
const UserModel = require('../models/UserModel');
const { verifyToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Public user registration (for staff panel)
router.post('/register', [
  body('username').isString().trim().notEmpty(),
  body('password').isString().isLength({ min: 6 }),
  body('role').isIn(['admin', 'staff', 'supervisor']).optional()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { username, password, role } = req.body;
  try {
    const user = await UserModel.createUser(username, password, role || 'staff');
    res.json({ user });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Error creating user' });
  }
});

// List users (admin)
router.get('/', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const pool = require('../config/database');
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute('SELECT id, username, role, created_at FROM users ORDER BY id DESC');
      res.json(rows);
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error listing users:', error);
    res.status(500).json({ error: 'Error listing users' });
  }
});

// Update user role (admin)
router.patch('/:id/role', verifyToken, requireRole('admin'), [
  body('role').isIn(['admin', 'staff', 'supervisor'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { id } = req.params;
  const { role } = req.body;
  try {
    const pool = require('../config/database');
    const connection = await pool.getConnection();
    try {
      await connection.execute('UPDATE users SET role = ? WHERE id = ?', [role, id]);
      res.json({ success: true });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error updating user role:', error);
    res.status(500).json({ error: 'Error updating user role' });
  }
});

module.exports = router;
