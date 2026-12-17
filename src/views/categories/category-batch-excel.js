// Excel format of the category batch import (ثبت تجمیعی دسته‌بندی‌ها).
// The downloaded template and the uploaded file use the same columns.
import * as XLSX from 'xlsx';
import {
  CATEGORY_TYPE,
  DEFAULT_CATEGORY_TYPE,
  parseCategoryType,
} from '@/constants/category.constants';

export const COLUMNS = [
  'titleFa',
  'titleEn',
  'slug',
  'parent',
  'type',
  'order',
  'commission',
  'publicIds',
];

// `type` and `order` are optional, so files made from the older template still import
const REQUIRED_COLUMNS = ['titleFa', 'slug', 'parent'];
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Persian (۰-۹) and Arabic (٠-٩) digits typed in Excel -> latin digits
const toLatinDigits = (value) =>
  String(value)
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

// The IDs of registered public IDs: `1234; 5678` <-> ['1234', '5678'].
// Files from the older template wrote `1234: description`; the description is dropped.
export const formatPublicIds = (ids = []) => ids.join('; ');

export const parsePublicIds = (value) => {
  const text = String(value ?? '').trim();
  if (!text) return [];
  return [
    ...new Set(
      text
        .split(/[;؛\n]/)
        .map((part) => toLatinDigits(part.split(':')[0]).replace(/\s/g, ''))
        .filter(Boolean),
    ),
  ];
};

// Categories of the tree in tree order (every parent before its children),
// as rows of the template. `parent` is the parent's slug.
// `publicIdsByCategory`: { [category id]: [ID, ...] }, from getPublicIdCategoryLinks
export const flattenTree = (
  categories,
  parentSlug = '',
  rows = [],
  publicIdsByCategory = {},
) => {
  for (const category of categories) {
    rows.push({
      titleFa: category.titleFa ?? '',
      titleEn: category.titleEn ?? '',
      slug: category.slug ?? '',
      parent: parentSlug,
      type: category.type ?? DEFAULT_CATEGORY_TYPE,
      order: category.order ?? 0,
      commission: category.commission ?? 0,
      publicIds: formatPublicIds(publicIdsByCategory[category._id]),
    });
    if (category.children?.length) {
      flattenTree(category.children, category.slug, rows, publicIdsByCategory);
    }
  }
  return rows;
};

export const buildTemplateWorkbook = (categories, publicIdsByCategory = {}) => {
  const sheet = XLSX.utils.json_to_sheet(
    flattenTree(categories, '', [], publicIdsByCategory),
    { header: COLUMNS },
  );
  sheet['!cols'] = [
    { wch: 28 },
    { wch: 24 },
    { wch: 24 },
    { wch: 24 },
    { wch: 12 },
    { wch: 8 },
    { wch: 12 },
    { wch: 40 },
  ];
  const workbook = XLSX.utils.book_new();
  workbook.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(workbook, sheet, 'Categories');
  return workbook;
};

export const readSheetRows = (buffer) => {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { defval: '' });
};

// Turns the rows of an uploaded sheet into the batch payload.
// Rows whose slug is in `existingSlugs` are left out (existing categories are
// never updated). Returns `{ error }` when the file can't be used at all,
// otherwise `{ messages, categories }`: row errors, and the new categories.
export const parseSheetRows = (sheetRows, existingSlugs) => {
  if (!sheetRows.length) return { error: 'فایل اکسل خالی است.' };

  const headers = Object.keys(sheetRows[0]).map((h) => String(h).trim());
  const missing = REQUIRED_COLUMNS.filter(
    (column) => !headers.includes(column),
  );
  if (missing.length) {
    return {
      error: `ستون‌های ${missing.join(
        '، ',
      )} در فایل اکسل وجود ندارند. از فایل نمونه استفاده کنید.`,
    };
  }

  const cell = (row, column) => {
    const key = Object.keys(row).find((h) => String(h).trim() === column);
    return key === undefined ? '' : String(row[key] ?? '').trim();
  };

  const seenSlugs = new Map();
  const messages = [];
  const newRows = [];

  sheetRows.forEach((sheetRow, index) => {
    // Excel row number. sheet_to_json drops blank rows, so the index alone
    // would be off after one; __rowNum__ is the 0-based row in the sheet.
    const rowNumber = Number.isInteger(sheetRow.__rowNum__)
      ? sheetRow.__rowNum__ + 1
      : index + 2;
    const at = `سطر ${rowNumber}`;
    const row = {
      row: rowNumber,
      titleFa: cell(sheetRow, 'titleFa'),
      titleEn: cell(sheetRow, 'titleEn'),
      slug: cell(sheetRow, 'slug'),
      parent: cell(sheetRow, 'parent'),
      type: cell(sheetRow, 'type'),
      order: toLatinDigits(cell(sheetRow, 'order')),
      commission: toLatinDigits(cell(sheetRow, 'commission')).replace('٫', '.'),
      publicIds: parsePublicIds(cell(sheetRow, 'publicIds')),
    };

    if (!row.slug) {
      // Fully empty rows are ignored; a filled row needs a slug
      if (
        row.titleFa ||
        row.titleEn ||
        row.parent ||
        row.type ||
        row.order ||
        row.commission
      ) {
        messages.push(`${at}: اسلاگ الزامی است.`);
      }
      return;
    }

    if (seenSlugs.has(row.slug)) {
      messages.push(
        `${at}: اسلاگ «${row.slug}» در سطر ${seenSlugs.get(
          row.slug,
        )} هم آمده است.`,
      );
      return;
    }
    seenSlugs.set(row.slug, rowNumber);

    if (existingSlugs.has(row.slug)) return;

    // Same checks as the server, so most mistakes are listed before sending.
    // An unknown parent is left to the server: it may be an inactive
    // category, which the tree doesn't include.
    if (!SLUG_REGEX.test(row.slug)) {
      messages.push(
        `${at}: اسلاگ «${row.slug}» فقط باید شامل حروف کوچک انگلیسی، اعداد و خط تیره باشد.`,
      );
    }
    if (!row.titleFa) messages.push(`${at}: عنوان فارسی الزامی است.`);

    const type = parseCategoryType(row.type);
    if (!type) {
      const allowed = Object.entries(CATEGORY_TYPE)
        .map(([key, { label }]) => `${key} (${label})`)
        .join('، ');
      messages.push(
        `${at}: نوع «${row.type}» نامعتبر است؛ مقادیر مجاز: ${allowed}.`,
      );
    }

    const order = row.order === '' ? 0 : Number(row.order);
    if (!Number.isInteger(order)) {
      messages.push(`${at}: ترتیب نمایش باید عدد صحیح باشد.`);
    }

    const commission = row.commission === '' ? 0 : Number(row.commission);
    if (!Number.isFinite(commission) || commission < 0 || commission > 100) {
      messages.push(`${at}: کمیسیون باید عددی بین ۰ تا ۱۰۰ باشد.`);
    }

    // Unregistered IDs are reported by the server
    const badIds = row.publicIds.filter((id) => !/^\d+$/.test(id));
    if (badIds.length) {
      messages.push(
        `${at}: شناسه عمومی باید فقط عدد باشد: ${badIds.join('، ')}`,
      );
    }

    if (row.parent && row.parent === row.slug) {
      messages.push(`${at}: دسته‌بندی نمی‌تواند والد خودش باشد.`);
    }

    newRows.push({ ...row, type, order, commission });
  });

  return { messages, categories: newRows };
};
