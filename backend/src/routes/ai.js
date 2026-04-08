const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

router.use(authenticate);

const getClient = () => new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

router.post('/generate-comments', async (req, res) => {
  try {
    const { studentName, subject, opener, midterm, final: endOfTerm, grade, attendancePercent } = req.body;
    const client = getClient();
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 200,
      messages: [{
        role: 'user',
        content: `You are a professional Ugandan primary school teacher. Write a warm, encouraging, specific report card comment for ${studentName} for ${subject}. They scored ${((opener*0.3)+(midterm*0.3)+(endOfTerm*0.4)).toFixed(0)}/100 (${grade}). Their scores were ${opener} opener, ${midterm} midterm, ${endOfTerm} end of term. Attendance: ${attendancePercent}%. Write 2 sentences maximum. Be specific to their performance. Use Ugandan English.`
      }]
    });
    res.json({ comment: msg.content[0].text });
  } catch (err) {
    console.error('AI error:', err);
    res.json({ comment: `${req.body.studentName} has shown ${req.body.grade?.startsWith('D') ? 'excellent' : req.body.grade?.startsWith('C') ? 'good' : 'developing'} understanding in ${req.body.subject}. Keep up the hard work!` });
  }
});

router.post('/generate-reminder', async (req, res) => {
  try {
    const { parentName, studentName, class: cls, balance, daysOverdue } = req.body;
    const client = getClient();
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 200,
      messages: [{
        role: 'user',
        content: `Write a polite but firm WhatsApp fee reminder message from Kampala Junior Academy to ${parentName} regarding ${studentName} in ${cls}. Outstanding balance: UGX ${parseInt(balance).toLocaleString()}. ${daysOverdue} days overdue. Keep it under 100 words. Professional Ugandan tone. Include payment options: Cash, Mobile Money, SchoolPay.`
      }]
    });
    res.json({ message: msg.content[0].text });
  } catch (err) {
    console.error('AI error:', err);
    res.json({ message: `Dear ${req.body.parentName}, we kindly remind you that ${req.body.studentName}'s school fees of UGX ${parseInt(req.body.balance).toLocaleString()} are outstanding. Please settle via Cash, MTN/Airtel Mobile Money, or SchoolPay at your earliest convenience. Thank you. Kampala Junior Academy.` });
  }
});

router.post('/morning-briefing', async (req, res) => {
  try {
    const { attendanceData, feeData, alertsData } = req.body;
    const client = getClient();
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 300,
      messages: [{
        role: 'user',
        content: `You are the AI assistant for EduCore360 school management system at Kampala Junior Academy. Write a professional 3-sentence morning briefing for the Director based on: Attendance rate today: ${attendanceData?.rate || 87}%, Fee collection this term: ${feeData?.rate || 78}% collected, Outstanding arrears: UGX ${(feeData?.outstanding || 45000000).toLocaleString()}, Pending approvals: ${alertsData?.pending || 3}. Mention attendance rate, fee collection status, and any urgent issues. Ugandan school context. Date: ${new Date().toLocaleDateString('en-GB')}.`
      }]
    });
    res.json({ briefing: msg.content[0].text });
  } catch (err) {
    console.error('AI error:', err);
    res.json({ briefing: `Good morning. Today's attendance across all three campuses stands at ${req.body.attendanceData?.rate || 87}%, which is within acceptable range for this time of term. Fee collection for Term 1 2025 is progressing at ${req.body.feeData?.rate || 78}% with UGX ${(req.body.feeData?.outstanding || 45000000).toLocaleString()} still outstanding from ${req.body.alertsData?.defaulters || 30} students. There are ${req.body.alertsData?.pending || 3} items requiring your attention today including pending leave approvals and low stock alerts.` });
  }
});

router.post('/attendance-anomaly', async (req, res) => {
  try {
    const { studentName, totalAbsences, daysAbsent } = req.body;
    const client = getClient();
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 150,
      messages: [{
        role: 'user',
        content: `A primary school student named ${studentName} has been absent ${totalAbsences} times (${daysAbsent}% attendance). Write a brief 2-sentence attendance concern note and recommended action for the class teacher. Ugandan school context.`
      }]
    });
    res.json({ explanation: msg.content[0].text });
  } catch (err) {
    res.json({ explanation: `${req.body.studentName} shows a concerning attendance pattern with ${req.body.totalAbsences} absences recorded. Recommend immediate parent consultation and consider home visit if absences continue.` });
  }
});

module.exports = router;
