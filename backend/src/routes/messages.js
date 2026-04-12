const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

// GET / - messages for current user (threads / recent conversations)
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const messages = await prisma.message.findMany({
      where: { OR: [{ senderId: userId }, { receiverId: userId }] },
      include: {
        sender: { select: { id: true, name: true, role: true } },
        receiver: { select: { id: true, name: true, role: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    // Group by conversation partner
    const threads = {};
    messages.forEach(m => {
      const partnerId = m.senderId === userId ? m.receiverId : m.senderId;
      if (!threads[partnerId]) {
        const partner = m.senderId === userId ? m.receiver : m.sender;
        threads[partnerId] = { partnerId, partnerName: partner.name, partnerRole: partner.role, lastMessage: m.content, lastMessageAt: m.createdAt, unreadCount: 0, messages: [] };
      }
      threads[partnerId].messages.push(m);
      if (!m.read && m.receiverId === userId) threads[partnerId].unreadCount++;
    });

    res.json({ threads: Object.values(threads).sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - send message
router.post('/', async (req, res) => {
  try {
    const { receiverId, content } = req.body;
    if (!receiverId || !content) return res.status(400).json({ error: 'receiverId and content are required' });

    const message = await prisma.message.create({
      data: { senderId: req.user.id, receiverId, content },
      include: {
        sender: { select: { id: true, name: true, role: true } },
        receiver: { select: { id: true, name: true, role: true } }
      }
    });

    // Create notification for receiver
    try {
      await prisma.notification.create({
        data: { userId: receiverId, type: 'MESSAGE', title: 'New Message', message: `${req.user.name} sent you a message`, link: `/messages?thread=${req.user.id}` }
      });
    } catch (e) { /* non-critical */ }

    res.status(201).json({ message, success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /thread/:userId - message thread with specific user
router.get('/thread/:userId', async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const otherUserId = req.params.userId;

    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: currentUserId, receiverId: otherUserId },
          { senderId: otherUserId, receiverId: currentUserId }
        ]
      },
      include: {
        sender: { select: { id: true, name: true, role: true } },
        receiver: { select: { id: true, name: true, role: true } }
      },
      orderBy: { createdAt: 'asc' }
    });

    // Mark received messages as read
    await prisma.message.updateMany({
      where: { senderId: otherUserId, receiverId: currentUserId, read: false },
      data: { read: true }
    });

    res.json({ messages });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id/read - mark message as read
router.put('/:id/read', async (req, res) => {
  try {
    await prisma.message.update({ where: { id: req.params.id }, data: { read: true } });
    res.json({ message: 'Marked as read' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Message not found' });
    res.status(500).json({ error: err.message });
  }
});

// POST /meeting - book parent-teacher meeting
router.post('/meeting', async (req, res) => {
  try {
    const { teacherId, date, timeSlot, notes } = req.body;
    if (!teacherId || !date || !timeSlot) return res.status(400).json({ error: 'teacherId, date, and timeSlot are required' });

    const meeting = await prisma.meetingBooking.create({
      data: { parentId: req.user.id, teacherId, date: new Date(date), timeSlot, notes }
    });

    // Notify teacher
    try {
      await prisma.notification.create({
        data: { userId: teacherId, type: 'MEETING', title: 'Meeting Request', message: `${req.user.name} requested a meeting on ${new Date(date).toLocaleDateString()} at ${timeSlot}`, link: '/messages/meetings' }
      });
    } catch (e) { /* non-critical */ }

    res.status(201).json({ meeting, message: 'Meeting booked' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /meetings - list meetings
router.get('/meetings', async (req, res) => {
  try {
    const userId = req.user.id;
    const meetings = await prisma.meetingBooking.findMany({
      where: { OR: [{ parentId: userId }, { teacherId: userId }] },
      orderBy: { date: 'desc' }
    });
    res.json({ meetings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
