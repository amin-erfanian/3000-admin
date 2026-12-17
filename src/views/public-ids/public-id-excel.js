// Excel format of the public ID import: the columns of the official file (ID, DescriptionOfID,
// Vat, Taxable, Type), and an optional `categories` column of category slugs.
import * as XLSX from 'xlsx';

export const COLUMNS = [
  'ID',
  'DescriptionOfID',
  'Vat',
  'Taxable',
  'Type',
  'categories',
];
const REQUIRED_COLUMNS = ['ID', 'Type'];

const toLatinDigits = (value) =>
  String(value ?? '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

// Compare texts without spaces, half-spaces, letter case or Arabic ی/ک
const normalizeText = (value) =>
  String(value ?? '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\s‌]/g, '')
    .toLowerCase();

// شناسه عمومی تولید داخل -> domestic, شناسه عمومی وارداتی -> imported; null when unknown
const parseType = (value) => {
  const text = normalizeText(value);
  if (text === 'domestic' || text.includes('داخل')) return 'domestic';
  if (text === 'imported' || text.includes('وارد')) return 'imported';
  return null;
};

// مشمول -> true, معاف -> false; an empty cell is مشمول; null when unknown
const parseTaxable = (value) => {
  if (typeof value === 'boolean') return value;
  const text = normalizeText(toLatinDigits(value));
  if (!text || ['مشمول', 'بله', 'yes', 'true', '1'].includes(text)) return true;
  if (['معاف', 'خیر', 'no', 'false', '0'].includes(text)) return false;
  return null;
};

// "10", "۱۰", "10%" -> 10; an empty cell is 0; null when not a number
const parseVat = (value) => {
  const text = toLatinDigits(value)
    .replace(/[%٪\s]/g, '')
    .replace('٫', '.');
  if (!text) return 0;
  const vat = Number(text);
  return Number.isFinite(vat) ? vat : null;
};

export const writeTemplate = (fileName) => {
  const sheet = XLSX.utils.json_to_sheet(
    [
      {
        ID: '2710000000001',
        DescriptionOfID: 'نمونه: گوشی تلفن همراه',
        Vat: 10,
        Taxable: 'مشمول',
        Type: 'شناسه عمومی تولید داخل',
        categories: 'mobile-phone',
      },
    ],
    { header: COLUMNS },
  );
  sheet['!cols'] = [
    { wch: 18 },
    { wch: 40 },
    { wch: 6 },
    { wch: 10 },
    { wch: 26 },
    { wch: 30 },
  ];
  const workbook = XLSX.utils.book_new();
  workbook.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(workbook, sheet, 'PublicIds');
  XLSX.writeFile(workbook, fileName);
};

export const readSheetRows = (buffer) => {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { defval: '' });
};

/**
 * Rows of an uploaded sheet -> the body of POST /admin/public-ids/batch.
 * Returns { error } when the file can't be used, otherwise { messages, publicIds }:
 * row errors (Persian, naming the Excel row) and the rows to send.
 */
export const parseSheetRows = (sheetRows) => {
  if (!sheetRows.length) return { error: 'فایل اکسل خالی است.' };

  // Column title in the file -> column, ignoring case and spaces
  const titleByColumn = {};
  // A row leaves out the columns it has no value in, so titles come from every row
  const titles = new Set(sheetRows.flatMap((row) => Object.keys(row)));
  titles.delete('__rowNum__');
  for (const title of titles) {
    const column = COLUMNS.find(
      (name) => normalizeText(name) === normalizeText(title),
    );
    if (column && !titleByColumn[column]) titleByColumn[column] = title;
  }
  const missing = REQUIRED_COLUMNS.filter((column) => !titleByColumn[column]);
  if (missing.length) {
    return {
      error: `ستون‌های ${missing.join('، ')} در فایل اکسل وجود ندارند.`,
    };
  }

  const cell = (row, column) =>
    titleByColumn[column] ? row[titleByColumn[column]] : '';

  const messages = [];
  const publicIds = [];
  const rowById = new Map();

  sheetRows.forEach((sheetRow, index) => {
    const rowNumber = Number.isInteger(sheetRow.__rowNum__)
      ? sheetRow.__rowNum__ + 1
      : index + 2;
    const fail = (message) => messages.push(`سطر ${rowNumber}: ${message}`);

    const id = toLatinDigits(cell(sheetRow, 'ID')).replace(/\s/g, '');
    const typeText = String(cell(sheetRow, 'Type') ?? '').trim();
    // Fully empty rows are skipped
    if (!id && !typeText && !String(cell(sheetRow, 'DescriptionOfID')).trim()) {
      return;
    }

    if (!/^\d+$/.test(id)) return fail(`شناسه «${id}» باید فقط عدد باشد.`);
    if (rowById.has(id)) {
      return fail(`شناسه «${id}» در سطر ${rowById.get(id)} هم آمده است.`);
    }
    rowById.set(id, rowNumber);

    const type = parseType(typeText);
    if (!type) return fail(`نوع «${typeText}» نامعتبر است.`);
    const taxable = parseTaxable(cell(sheetRow, 'Taxable'));
    if (taxable === null) return fail('Taxable باید مشمول یا معاف باشد.');
    const vat = parseVat(cell(sheetRow, 'Vat'));
    if (vat === null || vat < 0 || vat > 100) {
      return fail('Vat باید عددی بین ۰ تا ۱۰۰ باشد.');
    }

    publicIds.push({
      row: rowNumber,
      id,
      description: String(cell(sheetRow, 'DescriptionOfID') ?? '').trim(),
      vat,
      taxable,
      type,
      categories: String(cell(sheetRow, 'categories') ?? '')
        .split(/[;؛,،\n]/)
        .map((slug) => slug.trim())
        .filter(Boolean),
    });
  });

  if (!messages.length && !publicIds.length) {
    messages.push('هیچ شناسه‌ای در فایل اکسل یافت نشد.');
  }

  return { messages, publicIds };
};
