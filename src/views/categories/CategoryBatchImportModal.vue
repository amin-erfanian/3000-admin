<template>
  <div v-if="show" class="modal-overlay" @click.self="close">
    <div class="modal">
      <div class="modal-header">
        <h3>ثبت تجمیعی دسته‌بندی‌ها</h3>
        <button @click="close" class="btn-close">&times;</button>
      </div>

      <div class="modal-body">
        <div class="hint">
          <p>
            فایل نمونه شامل همه دسته‌بندی‌های موجود است. دسته‌بندی‌های جدید را
            در سطرهای پایین آن اضافه کنید و همان فایل را بارگذاری کنید.
          </p>
          <ul>
            <li>
              <b>parent</b>: برای مشخص کردن دسته‌بندی پدر، باید اسلاگ پدر رو در
              این قسمت قرار دهید؛ خالی بودن به معنای دسته‌بندی در سطح اول است.
            </li>
            <li>
              <b>type</b>: نوع دسته‌بندی؛ خالی بودن به معنای
              <code dir="ltr">final</code> است و نام فارسی نوع هم پذیرفته
              می‌شود. کالا فقط در دسته‌بندی نهایی ثبت می‌شود.
              <ul>
                <li v-for="(item, key) in CATEGORY_TYPE" :key="key">
                  <code dir="ltr">{{ key }}</code> ({{ item.label }}):
                  {{ item.hint }}
                </li>
              </ul>
            </li>
            <li>
              <b>order</b>: ترتیب نمایش در میان هم‌سطح‌ها، به صورت عدد صحیح؛ عدد
              کوچک‌تر بالاتر نمایش داده می‌شود و خالی بودن به معنای ۰ است.
            </li>
            <li>
              <b>publicIds</b>: شناسه‌های عمومی دسته‌بندی، جدا شده با
              <code>;</code>. مثال:
              <code dir="ltr">2710000000001; 2710000000002</code>
              <br />
              شناسه‌ها باید از قبل در صفحه «شناسه‌های عمومی» ثبت شده باشند.
            </li>
            <li> دسته‌بندی‌هایی که از قبل وجود دارند تغییری نخواهند کرد. </li>
            <li
              >در صورتی که رکورد نادرست در اکسل باشد هیچ کدام از دسته‌بندی‌های
              جدید ثبت نخواهند شد.</li
            >
          </ul>
        </div>

        <div class="actions">
          <button @click="downloadTemplate" class="btn-primary">
            دانلود فایل نمونه اکسل
          </button>
          <input
            ref="fileInput"
            type="file"
            accept=".xlsx,.xls,.csv"
            class="file-input"
            @change="onFile"
          />
          <button
            :disabled="importing"
            class="btn-success"
            @click="fileInput?.click()"
          >
            {{ importing ? 'در حال ثبت...' : 'انتخاب فایل اکسل' }}
          </button>
        </div>

        <div v-if="errors.length" class="errors">
          <p class="errors__title">هیچ دسته‌بندی‌ای ثبت نشد:</p>
          <ul>
            <li v-for="(message, index) in errors" :key="index">
              {{ message }}
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref, watch } from 'vue';
  import { toast } from 'vue3-toastify';
  import * as XLSX from 'xlsx';
  import { createCategoriesBatch } from '@/services/category.service';
  import { getPublicIdCategoryLinks } from '@/services/public-id.service';
  import { CATEGORY_TYPE } from '@/constants/category.constants';
  import {
    buildTemplateWorkbook,
    flattenTree,
    parseSheetRows,
    readSheetRows,
  } from './category-batch-excel';

  const props = defineProps({
    show: { type: Boolean, default: false },
    // Category tree (roots with nested `children`), as getCategoryTree returns it
    categories: { type: Array, default: () => [] },
  });

  const emit = defineEmits(['close', 'imported']);

  const MAX_SHOWN_ERRORS = 30;

  const fileInput = ref(null);
  const importing = ref(false);
  const errors = ref([]);

  watch(
    () => props.show,
    (show) => {
      if (show) errors.value = [];
    },
  );

  const close = () => emit('close');

  // The template lists each category's public IDs, which live on the PublicId side
  const downloadTemplate = async () => {
    const publicIdsByCategory = await getPublicIdCategoryLinks().catch(
      () => null,
    );
    if (!publicIdsByCategory) return; // error toasted by the http interceptor
    XLSX.writeFile(
      buildTemplateWorkbook(props.categories, publicIdsByCategory),
      'categories-template.xlsx',
    );
  };

  const showErrors = (messages) => {
    const shown = messages.slice(0, MAX_SHOWN_ERRORS);
    if (messages.length > shown.length) {
      shown.push(`و ${messages.length - shown.length} خطای دیگر`);
    }
    errors.value = shown;
  };

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    // Allow selecting the same file again after fixing it
    event.target.value = '';
    if (!file) return;

    errors.value = [];

    let sheetRows;
    try {
      sheetRows = readSheetRows(await file.arrayBuffer());
    } catch {
      toast.error('خواندن فایل اکسل ناموفق بود.');
      return;
    }

    const existingSlugs = new Set(
      flattenTree(props.categories).map((row) => row.slug),
    );
    const { error, messages, categories } = parseSheetRows(
      sheetRows,
      existingSlugs,
    );

    if (error) {
      toast.error(error);
      return;
    }
    if (messages.length) {
      showErrors(messages);
      return;
    }
    if (!categories.length) {
      toast.info('دسته‌بندی جدیدی در فایل اکسل یافت نشد.');
      return;
    }

    importing.value = true;
    try {
      const result = await createCategoriesBatch(categories);
      const count = result?.count ?? categories.length;
      // Rows whose slug belongs to a category the tree doesn't show (an
      // inactive one) are skipped by the server
      const skipped = result?.skipped ?? 0;
      toast.success(
        skipped
          ? `${count} دسته‌بندی جدید ثبت شد. ${skipped} سطر به دلیل اسلاگ موجود نادیده گرفته شد.`
          : `${count} دسته‌بندی جدید ثبت شد.`,
      );
      emit('imported');
    } catch (err) {
      const message =
        err?.data?.message?.fa || 'ثبت تجمیعی دسته‌بندی‌ها ناموفق بود.';
      showErrors(String(message).split('\n'));
    } finally {
      importing.value = false;
    }
  };
</script>

<style scoped>
  .modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
  }

  .modal {
    background: white;
    border-radius: 12px;
    width: 90%;
    max-width: 560px;
    max-height: 90vh;
    overflow: auto;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px 24px;
    border-bottom: 1px solid #e5e7eb;
  }

  .modal-header h3 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
  }

  .modal-body {
    padding: 24px;
  }

  .btn-close {
    background: none;
    border: none;
    font-size: 28px;
    cursor: pointer;
    color: #6b7280;
    padding: 0;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .btn-close:hover {
    color: #374151;
  }

  .hint {
    margin: 0 0 20px;
    font-size: 14px;
    color: #4b5563;
    line-height: 1.8;
  }

  .hint p {
    margin: 0 0 8px;
  }

  .hint ul {
    margin: 0;
    padding-inline-start: 20px;
  }

  .hint code {
    direction: rtl;
    text-align: right;
    background: #f3f4f6;
    padding: 1px 6px;
    border-radius: 4px;
    font-size: 13px;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .file-input {
    display: none;
  }

  .btn-primary,
  .btn-success {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 10px 20px;
    color: white;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
    transition: background 0.2s;
  }

  .btn-primary {
    background: #3b82f6;
  }

  .btn-primary:hover {
    background: #2563eb;
  }

  .btn-success {
    background: #16a34a;
  }

  .btn-success:hover {
    background: #15803d;
  }

  .btn-success:disabled {
    background: #9ca3af;
    cursor: not-allowed;
  }

  .errors {
    margin-top: 20px;
    padding: 12px 16px;
    background: #fee2e2;
    color: #991b1b;
    border-radius: 8px;
    font-size: 13px;
    line-height: 1.8;
  }

  .errors__title {
    margin: 0 0 4px;
    font-weight: 600;
  }

  .errors ul {
    margin: 0;
    padding-inline-start: 20px;
  }
</style>
