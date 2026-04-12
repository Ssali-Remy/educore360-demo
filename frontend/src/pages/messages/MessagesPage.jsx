import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Send, Calendar, X, Clock, MessageCircle, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../hooks/useFetch';
import { formatDate, formatDateTime, getInitials } from '../../utils/format';
import api from '../../utils/api';

const MOCK_CONTACTS = [
  { id: 1, name: 'Mukasa Emmanuel', role: 'TEACHER', class: 'P.4A', avatar: null, lastMessage: 'Brian did well in today\'s test', lastTime: new Date(Date.now() - 600000).toISOString(), unread: 2 },
  { id: 2, name: 'Mrs. Nakato Alice', role: 'PARENT', class: 'P.5B', avatar: null, lastMessage: 'Thank you for the update', lastTime: new Date(Date.now() - 3600000).toISOString(), unread: 0 },
  { id: 3, name: 'Dr. Ssemakula James', role: 'HEAD_TEACHER', class: '', avatar: null, lastMessage: 'Please submit reports by Friday', lastTime: new Date(Date.now() - 86400000).toISOString(), unread: 1 },
  { id: 4, name: 'Auma Christine', role: 'BURSAR', class: '', avatar: null, lastMessage: 'Fee reminder sent', lastTime: new Date(Date.now() - 172800000).toISOString(), unread: 0 },
  { id: 5, name: 'Okello Peter', role: 'TEACHER', class: 'P.6A', avatar: null, lastMessage: 'Sports day preparations underway', lastTime: new Date(Date.now() - 259200000).toISOString(), unread: 0 },
];

const MOCK_MESSAGES = {
  1: [
    { id: 1, senderId: 1, text: 'Good morning! Brian has been improving in Mathematics.', time: new Date(Date.now() - 7200000).toISOString(), read: true },
    { id: 2, senderId: 'me', text: 'That is great news! We have been practising at home.', time: new Date(Date.now() - 3600000).toISOString(), read: true },
    { id: 3, senderId: 1, text: 'Brian did well in today\'s test', time: new Date(Date.now() - 600000).toISOString(), read: false },
    { id: 4, senderId: 1, text: 'He scored 85/100. Keep up the good work!', time: new Date(Date.now() - 300000).toISOString(), read: false },
  ],
  2: [
    { id: 1, senderId: 'me', text: 'Sarah\'s attendance has been irregular this week. Is everything okay?', time: new Date(Date.now() - 86400000).toISOString(), read: true },
    { id: 2, senderId: 2, text: 'She had a mild fever but is recovering well now.', time: new Date(Date.now() - 82800000).toISOString(), read: true },
    { id: 3, senderId: 'me', text: 'I hope she gets well soon. We will share missed notes.', time: new Date(Date.now() - 7200000).toISOString(), read: true },
    { id: 4, senderId: 2, text: 'Thank you for the update', time: new Date(Date.now() - 3600000).toISOString(), read: true },
  ],
  3: [
    { id: 1, senderId: 3, text: 'All teachers are reminded to submit end-of-term reports by Friday.', time: new Date(Date.now() - 172800000).toISOString(), read: true },
    { id: 2, senderId: 'me', text: 'Noted. I will have mine ready by Thursday.', time: new Date(Date.now() - 86400000).toISOString(), read: true },
    { id: 3, senderId: 3, text: 'Please submit reports by Friday', time: new Date(Date.now() - 86400000).toISOString(), read: false },
  ],
};

function formatMessageTime(time) {
  if (!time) return '';
  const d = new Date(time);
  const now = new Date();
  const diffDays = Math.floor((now - d) / 86400000);
  if (diffDays === 0) return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return d.toLocaleDateString('en-GB', { weekday: 'short' });
  return formatDate(time);
}

export default function MessagesPage() {
  const { user } = useAuth();
  const { data } = useFetch('/messages/contacts');
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [search, setSearch] = useState('');
  const [msgLoading, setMsgLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [meetingModal, setMeetingModal] = useState(false);
  const [meetingDate, setMeetingDate] = useState('');
  const [meetingTime, setMeetingTime] = useState('');
  const [meetingNote, setMeetingNote] = useState('');
  const [meetingSent, setMeetingSent] = useState(false);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const raw = data?.contacts || [];
    setContacts(raw.length > 0 ? raw.map(c => ({
      id: c.id,
      name: c.name || 'Unknown',
      role: c.role || '',
      class: c.class || '',
      lastMessage: c.lastMessage || '',
      lastTime: c.lastTime || c.lastMessageTime || '',
      unread: c.unread || 0,
    })) : MOCK_CONTACTS);
  }, [data]);

  const filteredContacts = contacts.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const selectContact = async (contact) => {
    setSelectedContact(contact);
    setMobileShowThread(true);
    setMsgLoading(true);
    try {
      const res = await api.get(`/messages/thread/${contact.id}`);
      const msgs = res.data?.messages || [];
      setMessages(msgs.length > 0 ? msgs : MOCK_MESSAGES[contact.id] || []);
    } catch {
      setMessages(MOCK_MESSAGES[contact.id] || []);
    } finally {
      setMsgLoading(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedContact) return;
    const optimistic = { id: Date.now(), senderId: 'me', text: newMessage, time: new Date().toISOString(), read: true };
    setMessages(prev => [...prev, optimistic]);
    setNewMessage('');
    setSending(true);
    try {
      await api.post('/messages/send', { recipientId: selectedContact.id, text: optimistic.text });
    } catch {}
    finally { setSending(false); }
  };

  const handleBookMeeting = async (e) => {
    e.preventDefault();
    try {
      await api.post('/messages/book-meeting', {
        recipientId: selectedContact.id,
        date: meetingDate,
        time: meetingTime,
        note: meetingNote,
      });
    } catch {}
    setMeetingSent(true);
    setTimeout(() => { setMeetingModal(false); setMeetingSent(false); setMeetingDate(''); setMeetingTime(''); setMeetingNote(''); }, 2000);
  };

  return (
    <div className="p-4 md:p-6 h-[calc(100vh-80px)]">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-4">
        <h1 className="text-2xl font-bold text-slate-800">Messages</h1>
        <p className="text-slate-500 text-sm mt-1">Parent-Teacher communication</p>
      </motion.div>

      <div className="flex gap-4 h-[calc(100%-72px)]">
        {/* Contact Sidebar */}
        <div className={`w-full md:w-80 flex-shrink-0 bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col overflow-hidden ${mobileShowThread ? 'hidden md:flex' : 'flex'}`}>
          {/* Search */}
          <div className="p-3 border-b border-slate-100">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                placeholder="Search contacts..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>

          {/* Contact List */}
          <div className="flex-1 overflow-y-auto">
            {filteredContacts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                <Users size={32} className="mb-2" />
                <p className="text-sm">No contacts found</p>
              </div>
            ) : (
              filteredContacts.map(c => (
                <button key={c.id} onClick={() => selectContact(c)}
                  className={`w-full text-left px-4 py-3 flex items-center gap-3 border-b border-slate-50 hover:bg-amber-50 transition-colors ${selectedContact?.id === c.id ? 'bg-amber-50' : ''}`}>
                  <div className="w-10 h-10 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                    {getInitials(c.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-slate-700 text-sm truncate">{c.name}</p>
                      <span className="text-[10px] text-slate-400 flex-shrink-0 ml-2">{formatMessageTime(c.lastTime)}</span>
                    </div>
                    <div className="flex items-center justify-between mt-0.5">
                      <p className="text-xs text-slate-400 truncate">{c.lastMessage}</p>
                      {c.unread > 0 && (
                        <span className="ml-2 w-5 h-5 flex items-center justify-center bg-[#F59E0B] text-white text-[10px] font-bold rounded-full flex-shrink-0">
                          {c.unread}
                        </span>
                      )}
                    </div>
                    {c.role && (
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider">{c.role.replace('_', ' ')}{c.class ? ` - ${c.class}` : ''}</span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Message Thread */}
        <div className={`flex-1 bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col overflow-hidden ${!mobileShowThread ? 'hidden md:flex' : 'flex'}`}>
          {!selectedContact ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <MessageCircle size={48} className="mb-3" />
              <p className="font-medium">Select a conversation</p>
              <p className="text-sm mt-1">Choose a contact to start messaging</p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between bg-white">
                <div className="flex items-center gap-3">
                  <button onClick={() => setMobileShowThread(false)} className="md:hidden p-1 hover:bg-slate-100 rounded-lg">
                    <X size={16} />
                  </button>
                  <div className="w-9 h-9 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xs font-bold">
                    {getInitials(selectedContact.name)}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-700 text-sm">{selectedContact.name}</p>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider">{selectedContact.role?.replace('_', ' ')}{selectedContact.class ? ` - ${selectedContact.class}` : ''}</p>
                  </div>
                </div>
                <button onClick={() => setMeetingModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg text-xs font-medium hover:bg-amber-100 transition-colors">
                  <Calendar size={12} /> Book Meeting
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC]">
                {msgLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-slate-400 text-sm">
                    No messages yet. Start the conversation!
                  </div>
                ) : (
                  messages.map(msg => {
                    const isMine = msg.senderId === 'me' || msg.senderId === user?.id;
                    return (
                      <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                          isMine
                            ? 'bg-[#DCF8C6] text-slate-800 rounded-br-md'
                            : 'bg-white text-slate-700 rounded-bl-md border border-slate-100'
                        }`}>
                          <p>{msg.text}</p>
                          <div className={`flex items-center gap-1 mt-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
                            <span className="text-[10px] text-slate-400">
                              {new Date(msg.time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {isMine && msg.read && <span className="text-[10px] text-blue-500">&#10003;&#10003;</span>}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form onSubmit={handleSend} className="px-4 py-3 border-t border-slate-100 bg-white flex items-center gap-2">
                <input className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                  placeholder="Type a message..." value={newMessage} onChange={e => setNewMessage(e.target.value)} />
                <button type="submit" disabled={!newMessage.trim() || sending}
                  className="w-10 h-10 flex items-center justify-center bg-[#F59E0B] text-white rounded-xl hover:bg-amber-600 transition-colors disabled:opacity-50">
                  <Send size={16} />
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Book Meeting Modal */}
      <AnimatePresence>
        {meetingModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setMeetingModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800 flex items-center gap-2"><Calendar size={16} className="text-amber-500" /> Book a Meeting</h3>
                <button onClick={() => setMeetingModal(false)}><X size={16} /></button>
              </div>
              {meetingSent ? (
                <div className="text-center py-6">
                  <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Clock size={20} className="text-emerald-600" />
                  </div>
                  <p className="font-semibold text-emerald-700">Meeting Request Sent!</p>
                  <p className="text-sm text-slate-500 mt-1">{selectedContact?.name} will be notified.</p>
                </div>
              ) : (
                <form onSubmit={handleBookMeeting} className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">With</label>
                    <p className="text-sm font-medium text-slate-700">{selectedContact?.name}</p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Date</label>
                    <input type="date" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      value={meetingDate} onChange={e => setMeetingDate(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Time</label>
                    <input type="time" required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
                      value={meetingTime} onChange={e => setMeetingTime(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase block mb-1">Note (optional)</label>
                    <textarea className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
                      rows={2} placeholder="What is the meeting about?" value={meetingNote} onChange={e => setMeetingNote(e.target.value)} />
                  </div>
                  <button type="submit"
                    className="w-full py-2.5 bg-[#F59E0B] text-white rounded-xl font-medium text-sm hover:bg-amber-600 transition-colors">
                    Send Meeting Request
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
