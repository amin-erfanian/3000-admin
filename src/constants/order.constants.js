// Order statuses (server/models/order.js), in the order an order moves through them
export const ORDER_STATUS = {
  registered: { label: 'ثبت شده', tone: 'warning' },
  'ready-to-collect': { label: 'آماده برای جمع آوری', tone: 'info' },
  collected: { label: 'جمع آوری شده و آماده ارسال', tone: 'info' },
  shipped: { label: 'ارسال شده', tone: 'info' },
  delivered: { label: 'تحویل شده', tone: 'success' },
};

export const ORDER_STATUS_OPTIONS = Object.entries(ORDER_STATUS).map(
  ([key, { label }]) => ({ key, label }),
);

// The step an admin records next (server: Order.ADMIN_TRANSITIONS).
// registered → ready-to-collect is the seller's to set.
export const NEXT_ADMIN_ACTION = {
  'ready-to-collect': { status: 'collected', label: 'ثبت جمع آوری' },
  collected: { status: 'shipped', label: 'ثبت ارسال' },
  shipped: { status: 'delivered', label: 'ثبت تحویل' },
};

export const STATUS_CHANGE_BY = {
  buyer: 'خریدار',
  seller: 'فروشنده',
  admin: 'مدیر',
  system: 'سیستم',
};

// All amounts are stored in rials
export const formatRial = (value) =>
  value === null || value === undefined
    ? '—'
    : `${Number(value).toLocaleString('fa-IR')} ریال`;

// e.g. "۹ آذر ۱۴۰۵، ساعت ۱۴:۳۰"
export const formatOrderDate = (date) => {
  if (!date) return '—';
  const value = new Date(date);
  const day = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(
    value,
  );
  const time = new Intl.DateTimeFormat('fa-IR', { timeStyle: 'short' }).format(
    value,
  );
  return `${day}، ساعت ${time}`;
};

export const getBuyerName = (user) => {
  const { firstName = '', lastName = '' } = user?.profile || {};
  return `${firstName} ${lastName}`.trim() || 'خریدار';
};
