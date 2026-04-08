export const formatUGX = (amount) => {
  if (amount === null || amount === undefined) return 'UGX 0';
  return `UGX ${Number(amount).toLocaleString('en-UG')}`;
};

export const formatDate = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export const formatDateTime = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const gradeColor = (grade) => {
  if (!grade) return 'text-slate-500';
  if (grade.startsWith('D')) return 'text-emerald-600 font-bold';
  if (grade.startsWith('C')) return 'text-blue-600 font-semibold';
  if (grade.startsWith('P')) return 'text-amber-600 font-medium';
  return 'text-red-600 font-medium';
};

export const gradeLabel = (grade) => {
  const labels = { D1:'Distinction 1',D2:'Distinction 2',C3:'Credit 3',C4:'Credit 4',C5:'Credit 5',C6:'Credit 6',P7:'Pass 7',P8:'Pass 8',F9:'Fail 9' };
  return labels[grade] || grade;
};

export const feeStatusBadge = (status) => {
  const map = { PAID:'badge-paid', PARTIAL:'badge-partial', OVERDUE:'badge-overdue', PENDING:'badge-pending' };
  return map[status] || 'badge-pending';
};

export const getInitials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2) || '??';
