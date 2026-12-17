// Excel format of the attribute batch import (ثبت تجمیعی ویژگی‌ها).
// One row per attribute in a category: the attribute's definition, then its settings in that
// category. A key repeated on several rows is one attribute: its first row defines it, every
// row links it to that row's category. Keys that already exist are only linked, not changed.
import * as XLSX from 'xlsx';
import {
  ATTRIBUTE_TYPE,
  OPTION_TYPES,
  FILTERABLE_TYPES,
  parseAttributeType,
} from '@/constants/attribute.constants';

// Column title in the template, and the other titles accepted for it in an uploaded file
export const COLUMNS = [
  { field: 'categoryTitle', title: 'نام دسته بندی', aliases: [] },
  { field: 'categoryId', title: 'شناسه دسته‌بندی', aliases: ['categoryId'] },
  { field: 'code', title: 'شناسه ویژگی', aliases: ['code'] },
  { field: 'key', title: 'key', aliases: ['کلید'] },
  { field: 'label', title: 'نام ویژگی', aliases: ['label', 'عنوان'] },
  { field: 'header', title: 'گروه', aliases: ['header', 'هدر'] },
  { field: 'type', title: 'نوع', aliases: ['type'] },
  { field: 'options', title: 'گزینه‌ها', aliases: ['options'] },
  // Key of the بانک اطلاعات a select takes its options from, e.g. countries
  { field: 'bank', title: 'بانک اطلاعات', aliases: ['bank'] },
  { field: 'unit', title: 'واحد', aliases: ['unit'] },
  { field: 'placeholder', title: 'پلیس‌هولدر', aliases: ['placeholder'] },
  { field: 'showToBuyer', title: 'نمایش به خریدار', aliases: ['showToBuyer'] },
  { field: 'required', title: 'اجباری بودن', aliases: ['required', 'اجباری'] },
  { field: 'filterable', title: 'قابل فیلتر', aliases: ['filterable'] },
  { field: 'isMain', title: 'مشخصات اصلی', aliases: ['isMain'] },
  { field: 'order', title: 'ترتیب', aliases: ['order'] },
];

// Compare titles without spaces, half-spaces, letter case or Arabic ی/ک
const normalizeTitle = (value) =>
  String(value ?? '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\s‌]/g, '')
    .toLowerCase();

const toLatinDigits = (value) =>
  String(value)
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

// بله/خیر, yes/no, true/false, 1/0. An empty cell gives `fallback`; anything else null.
const parseYesNo = (value, fallback) => {
  if (typeof value === 'boolean') return value;
  const text = normalizeTitle(toLatinDigits(value ?? ''));
  if (!text) return fallback;
  if (['بله', 'yes', 'true', '1', 'دارد', '✓'].includes(text)) return true;
  if (['خیر', 'no', 'false', '0', 'ندارد'].includes(text)) return false;
  return null;
};

const normalizeKey = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');

/** Template rows: one per final category, with the attribute columns left empty */
export const templateRows = (finalCategories) =>
  finalCategories.map((category) =>
    Object.fromEntries(
      COLUMNS.map(({ field, title }) => [
        title,
        field === 'categoryTitle'
          ? category.titleFa
          : field === 'categoryId'
            ? category._id
            : '',
      ]),
    ),
  );

export const writeTemplate = (finalCategories, fileName) => {
  const sheet = XLSX.utils.json_to_sheet(templateRows(finalCategories), {
    header: COLUMNS.map((column) => column.title),
  });
  const workbook = XLSX.utils.book_new();
  workbook.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(workbook, sheet, 'Attributes');
  XLSX.writeFile(workbook, fileName);
};

/**
 * Reads the rows of the first sheet (objects keyed by column title, as from
 * XLSX.utils.sheet_to_json with defval: '') into the body of POST /admin/attributes/batch.
 * `finalCategoryIds` is a Set of the ids of final categories.
 * Returns { attributes, errors }; errors are Persian messages naming the Excel row.
 */
export const parseRows = (rows, finalCategoryIds) => {
  const errors = [];
  if (!rows.length) return { attributes: [], errors: ['فایل اکسل خالی است.'] };

  // Column title in the file -> field
  const titleByField = {};
  for (const title of Object.keys(rows[0])) {
    const normalized = normalizeTitle(title);
    const column = COLUMNS.find((item) =>
      [item.title, ...item.aliases].some(
        (name) => normalizeTitle(name) === normalized,
      ),
    );
    if (column && !titleByField[column.field]) {
      titleByField[column.field] = title;
    }
  }

  const missing = ['categoryId', 'key', 'label', 'type'].filter(
    (field) => !titleByField[field],
  );
  if (missing.length) {
    const titles = missing.map(
      (field) => `«${COLUMNS.find((c) => c.field === field).title}»`,
    );
    return {
      attributes: [],
      errors: [`ستون‌های ${titles.join('، ')} در فایل اکسل الزامی هستند.`],
    };
  }

  const cell = (row, field) =>
    titleByField[field] ? String(row[titleByField[field]] ?? '').trim() : '';
  const rawCell = (row, field) =>
    titleByField[field] ? row[titleByField[field]] : '';

  const byKey = new Map();

  rows.forEach((row, index) => {
    const line = index + 2; // row 1 is the titles
    const fail = (message) => errors.push(`سطر ${line}: ${message}`);

    const key = normalizeKey(cell(row, 'key'));
    const label = cell(row, 'label');
    const typeText = cell(row, 'type');

    // Template rows left empty are skipped
    if (!key && !label && !typeText) return;

    const categoryId = cell(row, 'categoryId');
    if (!categoryId) return fail('«شناسه دسته‌بندی» الزامی است.');
    if (!finalCategoryIds.has(categoryId)) {
      return fail(
        'دسته‌بندی یافت نشد یا نهایی نیست؛ فقط دسته‌بندی‌های نهایی ویژگی دارند.',
      );
    }
    if (!key) return fail('«key» الزامی است.');
    if (!/^[a-z0-9_]+$/.test(key)) {
      return fail(
        `کلید «${key}» فقط می‌تواند حروف کوچک انگلیسی، عدد و زیرخط داشته باشد.`,
      );
    }

    const required = parseYesNo(rawCell(row, 'required'), false);
    const filterable = parseYesNo(rawCell(row, 'filterable'), false);
    const isMain = parseYesNo(rawCell(row, 'isMain'), false);
    const showToBuyer = parseYesNo(rawCell(row, 'showToBuyer'), true);
    for (const [value, field] of [
      [required, 'required'],
      [filterable, 'filterable'],
      [isMain, 'isMain'],
      [showToBuyer, 'showToBuyer'],
    ]) {
      if (value === null) {
        const title = COLUMNS.find((c) => c.field === field).title;
        return fail(`مقدار «${title}» باید بله یا خیر باشد.`);
      }
    }

    const orderText = toLatinDigits(cell(row, 'order'));
    const order = orderText ? Number(orderText) : 0;
    if (!Number.isFinite(order)) return fail('«ترتیب» باید عدد باشد.');

    const link = {
      category: categoryId,
      required,
      filterable,
      isMain,
      order,
    };

    // A later row of the same key only links it to another category
    const existing = byKey.get(key);
    if (existing) {
      if (existing.categories.some((c) => c.category === categoryId)) {
        return fail(`ویژگی «${key}» برای این دسته‌بندی تکراری است.`);
      }
      if (filterable && !FILTERABLE_TYPES.includes(existing.type)) {
        return fail(
          `ویژگی «${key}» از نوع ${ATTRIBUTE_TYPE[existing.type]} است و نمی‌تواند قابل فیلتر باشد.`,
        );
      }
      existing.categories.push(link);
      return;
    }

    if (!label) return fail('«نام ویژگی» الزامی است.');
    const type = parseAttributeType(typeText);
    if (!type) {
      return fail(
        `نوع «${typeText}» نامعتبر است؛ یکی از ${Object.values(ATTRIBUTE_TYPE).join('، ')} مجاز است.`,
      );
    }

    // A bank gives the options; checked by the server
    const bank = cell(row, 'bank');
    if (bank && !OPTION_TYPES.includes(type)) {
      return fail(
        `ویژگی «${label}» از نوع ${ATTRIBUTE_TYPE[type]} است و بانک اطلاعات ندارد؛ فقط انتخابی و چندانتخابی.`,
      );
    }

    // Options share one cell, separated by commas (Latin "," or Persian "،")
    const options = OPTION_TYPES.includes(type) && !bank
      ? [
          ...new Set(
            cell(row, 'options')
              .split(/[,،]/)
              .map((option) => option.trim())
              .filter(Boolean),
          ),
        ]
      : [];
    if (OPTION_TYPES.includes(type) && !bank && !options.length) {
      return fail(
        `ویژگی «${label}» از نوع انتخابی است و حداقل یک گزینه یا بانک اطلاعات لازم دارد.`,
      );
    }
    if (filterable && !FILTERABLE_TYPES.includes(type)) {
      return fail(
        `ویژگی «${label}» از نوع ${ATTRIBUTE_TYPE[type]} است و نمی‌تواند قابل فیلتر باشد.`,
      );
    }

    byKey.set(key, {
      key,
      code: cell(row, 'code'),
      label,
      header: cell(row, 'header'),
      type,
      options,
      bank,
      unit: type === 'number' ? cell(row, 'unit') : '',
      placeholder: cell(row, 'placeholder'),
      showToBuyer,
      categories: [link],
    });
  });

  if (!errors.length && !byKey.size) {
    errors.push('هیچ ویژگی برای ثبت در فایل اکسل یافت نشد.');
  }

  return { attributes: [...byKey.values()], errors };
};
