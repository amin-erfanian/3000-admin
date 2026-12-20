import BASE_URL from '@/constants/common/base/base-urls.constants';

// Seller.status on the server; `tone` picks the badge color
export const SELLER_STATUS = {
  pending: { label: 'در انتظار بررسی', tone: 'warning' },
  active: { label: 'فعال', tone: 'success' },
  suspended: { label: 'تعلیق شده', tone: 'danger' },
  rejected: { label: 'رد شده', tone: 'neutral' },
};

export const SELLER_STATUS_OPTIONS = Object.entries(SELLER_STATUS).map(
  ([key, { label }]) => ({ key, label }),
);

export const SELLER_TYPE = {
  real: 'حقیقی',
  legal: 'حقوقی',
  unknown: 'نامشخص',
};

export const SELLER_TYPE_OPTIONS = [
  { name: 'همه انواع', value: '' },
  ...Object.entries(SELLER_TYPE).map(([value, name]) => ({ name, value })),
];

export const REGISTRATION_OPTIONS = [
  { name: 'همه ثبت‌نام‌ها', value: '' },
  { name: 'ثبت‌نام کامل', value: 'complete' },
  { name: 'ثبت‌نام ناقص', value: 'incomplete' },
];

export const SELLER_SORT_OPTIONS = [
  { name: 'جدیدترین', value: 'newest' },
  { name: 'قدیمی‌ترین', value: 'oldest' },
  { name: 'نام فروشگاه', value: 'title' },
];

// National ID for a real person (کد ملی), company ID for a legal one (شناسه ملی)
export const nationalIdLabel = (type) =>
  type === 'legal' ? 'شناسه ملی' : 'کد ملی';

// Logos are stored as /uploads/... paths on the API server
export const sellerLogoUrl = (logo) => {
  if (!logo) return null;
  return /^https?:\/\//i.test(logo) ? logo : `${BASE_URL}${logo}`;
};

export const sellerAddressText = (address) =>
  [address?.province, address?.city, address?.street]
    .filter(Boolean)
    .join('، ');

export const toFaNumber = (value) => Number(value ?? 0).toLocaleString('fa-IR');

// e.g. "۹ آذر ۱۴۰۵"
export const formatSellerDate = (date) =>
  date
    ? new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(
        new Date(date),
      )
    : '—';
