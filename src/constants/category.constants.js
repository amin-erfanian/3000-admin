// Category types (server: Category.TYPES)
export const CATEGORY_TYPE = {
  parent: { label: 'والد', hint: 'زیرمجموعه دارد؛ کالا در آن ثبت نمی‌شود' },
  final: { label: 'نهایی', hint: 'کالا در آن ثبت می‌شود' },
  display: { label: 'نمایشی', hint: 'میانبر منو به دسته‌بندی دیگر' },
  collection: { label: 'مجموعه پویا', hint: 'کالاها بر اساس قاعده انتخاب می‌شوند' },
};

export const DEFAULT_CATEGORY_TYPE = 'final';

// Options for BaseSelect ({ name, value })
export const CATEGORY_TYPE_OPTIONS = Object.entries(CATEGORY_TYPE).map(
  ([value, { label }]) => ({ name: label, value }),
);

// Excel cells may hold the type key (final) or its Persian label (نهایی)
export const parseCategoryType = (value) => {
  const text = String(value ?? '').trim();
  if (!text) return DEFAULT_CATEGORY_TYPE;
  if (CATEGORY_TYPE[text.toLowerCase()]) return text.toLowerCase();
  const entry = Object.entries(CATEGORY_TYPE).find(
    ([, { label }]) => label === text,
  );
  return entry ? entry[0] : null;
};
