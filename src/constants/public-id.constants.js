// Public ID (شناسه عمومی) types (server: PublicId.TYPES, the same values as a product's origin)
export const PUBLIC_ID_TYPE = {
  domestic: 'تولید داخل',
  imported: 'وارداتی',
};

export const PUBLIC_ID_TYPE_OPTIONS = Object.entries(PUBLIC_ID_TYPE).map(
  ([value, name]) => ({ name, value }),
);

// "2710000000001 — گوشی تلفن همراه (تولید داخل)"
export const publicIdLabel = ({ id, description, type }) =>
  [
    id,
    description && `— ${description}`,
    PUBLIC_ID_TYPE[type] && `(${PUBLIC_ID_TYPE[type]})`,
  ]
    .filter(Boolean)
    .join(' ');

// مشمول with its VAT percent, or معاف
export const taxLabel = ({ taxable, vat }) =>
  taxable ? `مشمول (${vat ?? 0}٪)` : 'معاف';
