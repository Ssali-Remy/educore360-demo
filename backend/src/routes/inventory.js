const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// GET / - inventory items with search/filter
router.get('/', async (req, res) => {
  try {
    const { campusId, category, condition, search, page = 1, limit = 50 } = req.query;
    const where = {};
    if (campusId) where.campusId = campusId;
    if (category) where.category = category;
    if (condition) where.condition = condition;
    if (search) where.name = { contains: search, mode: 'insensitive' };

    const [items, total] = await Promise.all([
      prisma.inventoryItem.findMany({
        where,
        include: { campus: true },
        orderBy: { name: 'asc' },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit)
      }),
      prisma.inventoryItem.count({ where })
    ]);

    const withStatus = items.map(i => ({ ...i, isLowStock: i.quantity <= i.reorderLevel }));
    res.json({ items: withStatus, total, lowStockCount: withStatus.filter(i => i.isLowStock).length, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /low-stock - items below reorder level
router.get('/low-stock', async (req, res) => {
  try {
    const items = await prisma.$queryRaw`
      SELECT i.*, c.name as "campusName" FROM "InventoryItem" i
      LEFT JOIN "Campus" c ON i."campusId" = c.id
      WHERE i.quantity <= i."reorderLevel"
      ORDER BY (i."reorderLevel" - i.quantity) DESC
    `;
    res.json({ items, count: items.length });
  } catch (err) {
    // Fallback if raw query fails
    try {
      const all = await prisma.inventoryItem.findMany({ include: { campus: true } });
      const lowStock = all.filter(i => i.quantity <= i.reorderLevel);
      res.json({ items: lowStock, count: lowStock.length });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  }
});

// POST / - add inventory item
router.post('/', authorize('IT_MANAGER', 'HEAD_TEACHER'), async (req, res) => {
  try {
    const { name, category, quantity, reorderLevel, unitCost, campusId, condition, location, serialNumber, isAsset, purchaseDate, purchaseCost, depreciationRate } = req.body;
    if (!name || !category || !campusId) return res.status(400).json({ error: 'name, category, and campusId are required' });

    const item = await prisma.inventoryItem.create({
      data: {
        name, category,
        quantity: parseInt(quantity) || 0,
        reorderLevel: parseInt(reorderLevel) || 10,
        unitCost: parseFloat(unitCost) || 0,
        campusId, condition: condition || 'Good', location, serialNumber,
        isAsset: isAsset || false,
        purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
        purchaseCost: purchaseCost ? parseFloat(purchaseCost) : null,
        depreciationRate: depreciationRate ? parseFloat(depreciationRate) : 0
      }
    });
    res.status(201).json({ item, message: 'Inventory item added' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - update item
router.put('/:id', authorize('IT_MANAGER', 'HEAD_TEACHER'), async (req, res) => {
  try {
    const data = {};
    const fields = ['name', 'category', 'reorderLevel', 'unitCost', 'condition', 'location', 'serialNumber', 'isAsset', 'depreciationRate', 'assignedTo'];
    fields.forEach(f => { if (req.body[f] !== undefined) data[f] = req.body[f]; });
    if (data.reorderLevel) data.reorderLevel = parseInt(data.reorderLevel);
    if (data.unitCost) data.unitCost = parseFloat(data.unitCost);
    if (data.depreciationRate) data.depreciationRate = parseFloat(data.depreciationRate);

    const item = await prisma.inventoryItem.update({ where: { id: req.params.id }, data });
    res.json({ item, message: 'Item updated' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Item not found' });
    res.status(500).json({ error: err.message });
  }
});

// POST /receive - receive stock
router.post('/receive', authorize('IT_MANAGER', 'HEAD_TEACHER'), async (req, res) => {
  try {
    const { itemId, quantity, supplier, unitCost, deliveryNote } = req.body;
    if (!itemId || !quantity) return res.status(400).json({ error: 'itemId and quantity are required' });

    const item = await prisma.inventoryItem.findUnique({ where: { id: itemId } });
    if (!item) return res.status(404).json({ error: 'Item not found' });

    const [updatedItem, movement] = await Promise.all([
      prisma.inventoryItem.update({
        where: { id: itemId },
        data: { quantity: item.quantity + parseInt(quantity), unitCost: unitCost ? parseFloat(unitCost) : item.unitCost }
      }),
      prisma.stockMovement.create({
        data: { itemId, type: 'RECEIVED', quantity: parseInt(quantity), supplier, unitCost: unitCost ? parseFloat(unitCost) : null, deliveryNote, recordedBy: req.user.id }
      })
    ]);
    res.json({ item: updatedItem, movement, message: 'Stock received' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /issue - issue item to staff
router.post('/issue', async (req, res) => {
  try {
    const { itemId, issuedTo, quantity, department, notes } = req.body;
    if (!itemId || !issuedTo || !quantity) return res.status(400).json({ error: 'itemId, issuedTo, and quantity are required' });

    const item = await prisma.inventoryItem.findUnique({ where: { id: itemId } });
    if (!item) return res.status(404).json({ error: 'Item not found' });
    if (item.quantity < parseInt(quantity)) return res.status(400).json({ error: 'Insufficient stock' });

    const [updatedItem, log, movement] = await Promise.all([
      prisma.inventoryItem.update({ where: { id: itemId }, data: { quantity: item.quantity - parseInt(quantity) } }),
      prisma.issueLog.create({ data: { itemId, issuedTo, quantity: parseInt(quantity), department, notes } }),
      prisma.stockMovement.create({ data: { itemId, type: 'ISSUED', quantity: parseInt(quantity), recordedBy: req.user.id } })
    ]);
    res.json({ item: updatedItem, log, message: 'Item issued successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /return - return item
router.post('/return', async (req, res) => {
  try {
    const { issueLogId, returnCondition } = req.body;
    if (!issueLogId) return res.status(400).json({ error: 'issueLogId is required' });

    const log = await prisma.issueLog.findUnique({ where: { id: issueLogId }, include: { item: true } });
    if (!log) return res.status(404).json({ error: 'Issue log not found' });
    if (log.returned) return res.status(400).json({ error: 'Item already returned' });

    const [updatedLog, updatedItem, movement] = await Promise.all([
      prisma.issueLog.update({ where: { id: issueLogId }, data: { returned: true, returnDate: new Date(), returnCondition } }),
      prisma.inventoryItem.update({ where: { id: log.itemId }, data: { quantity: log.item.quantity + log.quantity, condition: returnCondition || log.item.condition } }),
      prisma.stockMovement.create({ data: { itemId: log.itemId, type: 'RETURNED', quantity: log.quantity, recordedBy: req.user.id } })
    ]);
    res.json({ log: updatedLog, item: updatedItem, message: 'Item returned' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /assets - fixed assets with depreciation
router.get('/assets', async (req, res) => {
  try {
    const assets = await prisma.inventoryItem.findMany({
      where: { isAsset: true },
      include: { campus: true },
      orderBy: { name: 'asc' }
    });

    const withDepreciation = assets.map(a => {
      const ageYears = a.purchaseDate ? (Date.now() - new Date(a.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000) : 0;
      const depRate = a.depreciationRate || 0;
      const currentValue = a.purchaseCost ? Math.max(0, a.purchaseCost * (1 - (depRate / 100) * ageYears)) : 0;
      return { ...a, ageYears: Math.round(ageYears * 10) / 10, currentValue: Math.round(currentValue), accumulatedDepreciation: Math.round((a.purchaseCost || 0) - currentValue) };
    });
    res.json({ assets: withDepreciation, count: withDepreciation.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /purchase-request - raise purchase request
router.post('/purchase-request', async (req, res) => {
  try {
    const { itemName, quantity, reason, estimatedCost, urgency, campusId } = req.body;
    if (!itemName || !quantity || !reason || !estimatedCost) {
      return res.status(400).json({ error: 'itemName, quantity, reason, and estimatedCost are required' });
    }
    const pr = await prisma.purchaseRequest.create({
      data: { itemName, quantity: parseInt(quantity), reason, estimatedCost: parseFloat(estimatedCost), urgency: urgency || 'NORMAL', campusId: campusId || req.user.campusId || '', requestedBy: req.user.id }
    });
    res.status(201).json({ purchaseRequest: pr, message: 'Purchase request submitted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /purchase-requests - list requests with status
router.get('/purchase-requests', async (req, res) => {
  try {
    const { status, campusId } = req.query;
    const where = {};
    if (status) where.status = status;
    if (campusId) where.campusId = campusId;

    const requests = await prisma.purchaseRequest.findMany({ where, orderBy: { createdAt: 'desc' } });
    res.json({ purchaseRequests: requests });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /purchase-request/:id/approve - approve purchase request
router.put('/purchase-request/:id/approve', authorize('HEAD_TEACHER', 'FINANCIAL_CONTROLLER', 'DIRECTOR'), async (req, res) => {
  try {
    const pr = await prisma.purchaseRequest.findUnique({ where: { id: req.params.id } });
    if (!pr) return res.status(404).json({ error: 'Purchase request not found' });

    let nextStatus;
    const role = req.user.role;
    if (role === 'HEAD_TEACHER' && pr.status === 'PENDING') nextStatus = 'HT_APPROVED';
    else if (role === 'FINANCIAL_CONTROLLER' && pr.status === 'HT_APPROVED') nextStatus = 'FC_APPROVED';
    else if (role === 'DIRECTOR' && pr.status === 'FC_APPROVED') nextStatus = 'DIR_APPROVED';
    else return res.status(400).json({ error: `Cannot approve from status ${pr.status} with role ${role}` });

    const updated = await prisma.purchaseRequest.update({
      where: { id: req.params.id },
      data: { status: nextStatus, approvedBy: req.user.id }
    });
    res.json({ purchaseRequest: updated, message: `Purchase request ${nextStatus}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
