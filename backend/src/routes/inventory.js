const express = require('express');
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');
const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const { campusId, category, search } = req.query;
    const where = {};
    if (campusId) where.campusId = campusId;
    if (category) where.category = category;
    if (search) where.name = { contains: search, mode: 'insensitive' };

    const items = await prisma.inventoryItem.findMany({ where, include: { campus: true }, orderBy: { name: 'asc' } });
    const withStatus = items.map(i => ({ ...i, isLowStock: i.quantity <= i.reorderLevel }));
    res.json({ items: withStatus, lowStockCount: withStatus.filter(i => i.isLowStock).length });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/issue', async (req, res) => {
  try {
    const { itemId, issuedTo, quantity, notes } = req.body;
    const item = await prisma.inventoryItem.findUnique({ where: { id: itemId } });
    if (!item || item.quantity < quantity) return res.status(400).json({ error: 'Insufficient stock' });

    await prisma.inventoryItem.update({ where: { id: itemId }, data: { quantity: item.quantity - quantity } });
    const log = await prisma.issueLog.create({ data: { itemId, issuedTo, quantity: parseInt(quantity), notes } });
    res.json({ log, message: 'Item issued successfully' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
