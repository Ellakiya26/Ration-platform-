export const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

export const formatMonth = (month, year) => `${MONTHS[month - 1]} ${year}`;

export const formatDate = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const formatDateTime = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

export const getStatusBadgeClass = (status) => {
  const map = {
    'Pending':   'badge badge-pending',
    'Ready':     'badge badge-ready',
    'Picked Up': 'badge badge-pickedup',
    'Cancelled': 'badge badge-cancelled',
  };
  return map[status] || 'badge';
};

export const getInitials = (name = '') =>
  name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();

export const currentMonthYear = () => {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
};

export const apiError = (err) =>
  err?.response?.data?.message || err?.message || 'An unexpected error occurred.';
