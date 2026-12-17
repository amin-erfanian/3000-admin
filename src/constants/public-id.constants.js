// Public ID (شناسه عمومی) types (server: PublicId.TYPES, the same values as a product's origin)
export const PUBLIC_ID_TYPE = {
  domestic: 'تولید داخل',
  imported: 'وارداتی',
};

export const PUBLIC_ID_TYPE_OPTIONS = Object.entries(PUBLIC_ID_TYPE).map(
  ([value, name]) => ({ name, value }),
);

// مشمول with its VAT percent, or معاف
export const taxLabel = ({ taxable, vat }) =>
  taxable ? `مشمول (${vat ?? 0}٪)` : 'معاف';
