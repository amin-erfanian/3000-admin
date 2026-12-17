<template>
  <DialogSheet
    v-model="isOpen"
    title="ورود شناسه‌های عمومی از اکسل"
    width="640px"
    sheet-height="85vh"
  >
    <div class="public-id-import">
      <ul class="public-id-import__hint">
        <li>
          ستون‌های فایل رسمی:
          <code dir="ltr">ID</code>، <code dir="ltr">DescriptionOfID</code>،
          <code dir="ltr">Vat</code>، <code dir="ltr">Taxable</code> (مشمول یا
          معاف) و <code dir="ltr">Type</code> (شناسه عمومی تولید داخل یا
          وارداتی).
        </li>
        <li>
          ستون اختیاری <code dir="ltr">categories</code>: اسلاگ دسته‌بندی‌هایی
          که شناسه را استفاده می‌کنند، جدا شده با <code>;</code>. این
          دسته‌بندی‌ها به دسته‌بندی‌های فعلی شناسه اضافه می‌شوند.
        </li>
        <li>
          شناسه‌ای که از قبل ثبت شده با مقادیر فایل به‌روز می‌شود و دسته‌بندی‌ها
          و وضعیت آن حفظ می‌شود.
        </li>
        <li>اگر سطری نادرست باشد هیچ شناسه‌ای ثبت نمی‌شود.</li>
      </ul>

      <div class="public-id-import__actions">
        <BaseButton variant="outlined" size="small" @click="downloadTemplate">
          دانلود فایل نمونه
        </BaseButton>
        <input
          ref="fileInput"
          type="file"
          accept=".xlsx,.xls,.csv"
          class="public-id-import__file"
          @change="onFile"
        />
        <BaseButton
          variant="filled"
          size="small"
          :isLoading="importing || reading"
          @click="fileInput?.click()"
        >
          انتخاب فایل اکسل
        </BaseButton>
      </div>

      <div v-if="errors.length" class="public-id-import__errors">
        <p class="public-id-import__errors-title">هیچ شناسه‌ای ثبت نشد:</p>
        <ul>
          <li v-for="(message, index) in errors" :key="index">
            {{ message }}
          </li>
        </ul>
      </div>

      <p v-if="result" class="public-id-import__result">
        {{ result.total }} شناسه پردازش شد: {{ result.created }} شناسه جدید و
        {{ result.updated }} شناسه به‌روز شد.
      </p>
    </div>
  </DialogSheet>
</template>

<script setup>
  import { computed, ref, watch } from 'vue';
  import { toast } from 'vue3-toastify';

  import BaseButton from '@/components/common/base/base-button.vue';
  import DialogSheet from '@/components/general/dialog-sheet.vue';
  import { usePromise } from '@/composables';
  import { importPublicIds } from '@/services/public-id.service';
  import {
    parseSheetRows,
    readSheetRows,
    writeTemplate,
  } from './public-id-excel';

  const props = defineProps({
    modelValue: { type: Boolean, required: true },
  });

  const emit = defineEmits(['update:modelValue', 'imported']);

  const isOpen = computed({
    get: () => props.modelValue,
    set: (value) => emit('update:modelValue', value),
  });

  const fileInput = ref(null);
  const reading = ref(false);
  const errors = ref([]);
  const result = ref(null);

  watch(
    () => props.modelValue,
    (open) => {
      if (!open) return;
      errors.value = [];
      result.value = null;
    },
  );

  const { loading: importing, execute: runImport } = usePromise(
    importPublicIds,
    {
      throwOnError: false,
      onError: async (err) => {
        const message = err?.data?.message?.fa || 'خطا در ثبت شناسه‌های عمومی';
        errors.value = message.split('\n');
      },
    },
  );

  const downloadTemplate = () => writeTemplate('public-ids-template.xlsx');

  const onFile = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;

    errors.value = [];
    result.value = null;
    reading.value = true;
    let parsed;
    try {
      parsed = parseSheetRows(readSheetRows(await file.arrayBuffer()));
    } catch (err) {
      console.error('Failed to read the public ID file:', err);
      parsed = { error: 'فایل اکسل خوانده نشد.' };
    } finally {
      reading.value = false;
    }

    if (parsed.error) {
      errors.value = [parsed.error];
      return;
    }
    if (parsed.messages.length) {
      errors.value = parsed.messages;
      return;
    }

    const response = await runImport(parsed.publicIds);
    if (!response) return;

    result.value = response;
    toast.success('شناسه‌های عمومی ثبت شد');
    emit('imported');
  };
</script>

<style lang="scss" scoped>
  .public-id-import {
    @include flex(column);
    gap: space(4);

    &__hint {
      @include flex(column);
      gap: space(2);
      padding-inline-start: space(4);
      list-style: disc;
      @include typography(body-small);
      color: var(--palette-text-on-main-20);

      code {
        padding: 0 space(1);
        border-radius: 4px;
        background: var(--palette-surface-variant, #f3f4f6);
      }
    }

    &__actions {
      @include flex($align: center);
      gap: space(2);
    }

    &__file {
      display: none;
    }

    &__errors {
      padding: space(3);
      border-radius: $radius-2x;
      background: #fef2f2;
      color: #991b1b;
      @include typography(body-small);

      ul {
        @include flex(column);
        gap: space(1);
        margin-top: space(2);
        padding-inline-start: space(4);
        list-style: disc;
      }
    }

    &__errors-title {
      font-weight: 700;
    }

    &__result {
      padding: space(3);
      border-radius: $radius-2x;
      background: #ecfdf5;
      color: #065f46;
      @include typography(body-small);
    }
  }
</style>
