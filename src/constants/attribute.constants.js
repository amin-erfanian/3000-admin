// Attribute types (server: Attribute.TYPES). Labels match the attributes Excel.
export const ATTRIBUTE_TYPE = {
  text: 'متنی',
  number: 'عددی',
  select: 'انتخابی',
  multiselect: 'چندانتخابی',
  boolean: 'بله/خیر',
  date: 'تاریخ',
};

export const ATTRIBUTE_TYPE_OPTIONS = Object.entries(ATTRIBUTE_TYPE).map(
  ([value, label]) => ({ name: label, value }),
);

// Types whose values are one of `options` (server: Attribute.OPTION_TYPES)
export const OPTION_TYPES = ['select', 'multiselect'];

// Types a category may mark as filterable (server: Attribute.FILTERABLE_TYPES)
export const FILTERABLE_TYPES = ['number', 'select', 'multiselect', 'boolean'];

export const typeLabel = (type) => ATTRIBUTE_TYPE[type] ?? type;

// Excel cells may hold the type key (number) or its Persian label (عددی).
// Returns null for an unknown type.
export const parseAttributeType = (value) => {
  const text = String(value ?? '').trim();
  if (ATTRIBUTE_TYPE[text.toLowerCase()]) return text.toLowerCase();
  const normalized = text.replace(/\s/g, '').replace(/ي/g, 'ی');
  const entry = Object.entries(ATTRIBUTE_TYPE).find(
    ([, label]) => label.replace(/\s/g, '') === normalized,
  );
  return entry ? entry[0] : null;
};

// Display order of a category's attribute links: by the header's position in `headers`
// (headers not listed come after, by name), then by `order`, then by label.
// Same rule as the server (utilities/category-attributes.js).
export const sortAttributeLinks = (links, headers = []) => {
  const rank = new Map(headers.map((header, index) => [header, index]));
  const headerOf = (link) => link.attribute?.header ?? '';
  const rankOf = (link) => rank.get(headerOf(link)) ?? headers.length;

  return [...links].sort(
    (a, b) =>
      rankOf(a) - rankOf(b) ||
      headerOf(a).localeCompare(headerOf(b), 'fa') ||
      (a.order ?? 0) - (b.order ?? 0) ||
      (a.attribute?.label ?? '').localeCompare(b.attribute?.label ?? '', 'fa'),
  );
};

// Variant conditions (server: Variant.CONDITIONS)
export const VARIANT_CONDITION = {
  new: 'نو',
  used: 'کارکرده',
  refurbished: 'بازسازی‌شده',
};
