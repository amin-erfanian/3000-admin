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

<style lang="scss" scoped>
  .modal-overlay {
    @include modal-overlay;
  }

  .modal {
    @include modal-box(600px);
  }

  .modal-header {
    @include modal-header;

    h3 {
      @include section-title;
    }
  }

  .modal-body {
    @include modal-body;
  }

  .btn-close {
    @include icon-button;
    font-size: 24px;
  }

  .hint {
    margin-bottom: space(6);
    @include typography(body-medium);
    color: var(--palette-text-on-main-20);

    p {
      margin-bottom: space(3);
    }

    ul {
      @include stack(2);
      padding-inline-start: space(5);
      list-style: disc;

      ul {
        margin-top: space(1);
        gap: space(1);
      }
    }

    code {
      padding: 0 space(1.5);
      border-radius: $radius-1x;
      background-color: var(--palette-surface-variant);
      @include typography(body-small);
    }
  }

  .actions {
    @include row(2, flex-end);
  }

  .file-input {
    display: none;
  }

  .btn-primary,
  .btn-success {
    @include button;
  }

  .btn-primary {
    @include button-filled;
  }

  .btn-success {
    @include button-outlined;
  }

  .errors {
    margin-top: space(4);
    @include notice(error);

    &__title {
      margin-bottom: space(1);
      font-weight: 700;
    }

    ul {
      padding-inline-start: space(5);
      list-style: disc;
    }
  }
</style>
