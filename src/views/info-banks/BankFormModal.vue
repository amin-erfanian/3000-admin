<template>
  <DialogSheet
    v-model="isOpen"
    :title="isEdit ? 'ویرایش بانک اطلاعات' : 'افزودن بانک اطلاعات'"
    width="640px"
    sheet-height="85vh"
  >
    <div class="bank-form">
      <div class="bank-form__row">
        <BaseTextInput
          name="bankTitle"
          label="عنوان"
          required
          variant="outlined"
          v-model="title"
          placeholder="مثال: کشورها"
          :isError="!!errors.title"
          :hint="errors.title"
        />
        <BaseTextInput
          name="bankKey"
          label="کلید"
          required
          direction="ltr"
          variant="outlined"
          v-model="key"
          placeholder="countries"
          :isError="!!errors.key"
          :hint="errors.key"
        />
      </div>

      <BaseTextInput
        name="bankDescription"
        label="توضیحات"
        variant="outlined"
        v-model="description"
        placeholder="کاربرد این بانک، منبع داده‌ها و ..."
      />

      <div class="bank-form__fields">
        <BaseLabel label="فیلدهای هر مورد" />
        <p class="bank-form__hint">
          هر مورد کد و عنوان دارد؛ عنوان، گزینه‌ای است که فروشنده انتخاب
          می‌کند. فیلدهای زیر اطلاعات تکمیلی هر مورد هستند.
        </p>

        <div
          v-for="(field, index) in fields"
          :key="index"
          class="bank-form__field"
        >
          <input
            v-model="field.label"
            type="text"
            class="bank-form__input"
            placeholder="عنوان فیلد، مثال: سازنده"
          />
          <input
            v-model="field.key"
            type="text"
            dir="ltr"
            class="bank-form__input"
            placeholder="manufacturer"
          />
          <select v-model="field.type" class="bank-form__input">
            <option value="text">متن</option>
            <option value="list">فهرست</option>
          </select>
          <button
            type="button"
            class="bank-form__remove"
            title="حذف فیلد"
            @click="fields.splice(index, 1)"
          >
            ×
          </button>
        </div>

        <button type="button" class="bank-form__add" @click="addField">
          + افزودن فیلد
        </button>
        <span v-if="errors.fields" class="bank-form__error">
          {{ errors.fields }}
        </span>
        <span v-if="isEdit && removedKeys.length" class="bank-form__warning">
          مقادیر فیلدهای حذف‌شده ({{ removedKeys.join('، ') }}) در موردها
          می‌مانند ولی نمایش داده نمی‌شوند.
        </span>
      </div>
    </div>

    <template #footer>
      <div class="bank-form__footer">
        <BaseButton variant="outlined" size="small" @click="isOpen = false">
          انصراف
        </BaseButton>
        <BaseButton
          variant="filled"
          size="small"
          :isLoading="saving"
          @click="submit"
        >
          {{ isEdit ? 'ذخیره تغییرات' : 'ثبت بانک' }}
        </BaseButton>
      </div>
    </template>
  </DialogSheet>
</template>

<script setup>
  import { computed, ref, watch } from 'vue';
  import { toast } from 'vue3-toastify';

  import BaseButton from '@/components/common/base/base-button.vue';
  import BaseLabel from '@/components/common/base/base-label.vue';
  import BaseTextInput from '@/components/common/base/base-text-input.vue';
  import DialogSheet from '@/components/general/dialog-sheet.vue';
  import { usePromise } from '@/composables';
  import {
    createInfoBank,
    updateInfoBank,
  } from '@/services/info-bank.service';

  const props = defineProps({
    modelValue: { type: Boolean, required: true },
    // The bank being edited, or null to add one
    bank: { type: Object, default: null },
  });

  const emit = defineEmits(['update:modelValue', 'saved']);

  const isOpen = computed({
    get: () => props.modelValue,
    set: (value) => emit('update:modelValue', value),
  });

  const isEdit = computed(() => !!props.bank?._id);

  // Same rule as the server: a letter, then letters, digits or underscores
  const KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_]*$/;
  const RESERVED_KEYS = ['code', 'title', 'isActive', 'order'];

  const key = ref('');
  const title = ref('');
  const description = ref('');
  const fields = ref([]);
  const errors = ref({});

  watch(
    () => props.modelValue,
    (open) => {
      if (!open) return;
      key.value = props.bank?.key ?? '';
      title.value = props.bank?.title ?? '';
      description.value = props.bank?.description ?? '';
      fields.value = (props.bank?.fields ?? []).map((field) => ({ ...field }));
      errors.value = {};
    },
    { immediate: true },
  );

  const removedKeys = computed(() => {
    const current = new Set(fields.value.map((field) => field.key.trim()));
    return (props.bank?.fields ?? [])
      .map((field) => field.key)
      .filter((fieldKey) => !current.has(fieldKey));
  });

  const addField = () => fields.value.push({ key: '', label: '', type: 'text' });

  // Rows left fully empty are dropped
  const cleanFields = () =>
    fields.value
      .map((field) => ({
        key: field.key.trim(),
        label: field.label.trim(),
        type: field.type,
      }))
      .filter((field) => field.key || field.label);

  const validate = (list) => {
    const result = {};
    if (!title.value.trim()) result.title = 'عنوان الزامی است';
    if (!KEY_PATTERN.test(key.value.trim())) {
      result.key = 'حرف انگلیسی، سپس حرف، عدد یا زیرخط';
    }
    const keys = list.map((field) => field.key);
    if (list.some((field) => !field.label)) {
      result.fields = 'عنوان همه فیلدها الزامی است.';
    } else if (list.some((field) => !KEY_PATTERN.test(field.key))) {
      result.fields =
        'کلید فیلدها باید با حرف انگلیسی شروع شود و فقط حرف، عدد و زیرخط داشته باشد.';
    } else if (list.some((field) => RESERVED_KEYS.includes(field.key))) {
      result.fields = `کلیدهای ${RESERVED_KEYS.join('، ')} رزرو شده‌اند.`;
    } else if (keys.some((fieldKey, index) => keys.indexOf(fieldKey) !== index)) {
      result.fields = 'کلید فیلدها نباید تکراری باشد.';
    }
    return result;
  };

  const { loading: creating, execute: create } = usePromise(createInfoBank);
  const { loading: updating, execute: update } = usePromise(updateInfoBank);
  const saving = computed(() => creating.value || updating.value);

  const submit = async () => {
    const list = cleanFields();
    errors.value = validate(list);
    if (Object.keys(errors.value).length) return;

    const payload = {
      key: key.value.trim(),
      title: title.value.trim(),
      description: description.value.trim(),
      fields: list,
    };
    // Errors are toasted by the http interceptor
    const saved = isEdit.value
      ? await update(props.bank._id, payload)
      : await create(payload);
    if (!saved) return;

    toast.success(isEdit.value ? 'بانک اطلاعات ویرایش شد' : 'بانک اطلاعات ثبت شد');
    emit('saved', saved);
    isOpen.value = false;
  };
</script>

<style lang="scss" scoped>
  .bank-form {
    @include flex(column);
    gap: space(5);

    &__row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: space(3);

      @media (max-width: 560px) {
        grid-template-columns: 1fr;
      }
    }

    &__fields {
      @include flex(column);
      gap: space(2);
    }

    &__hint {
      @include typography(body-small);
      color: var(--palette-text-on-main-30);
    }

    &__field {
      display: grid;
      grid-template-columns: 1fr 1fr 96px 28px;
      gap: space(2);
      align-items: center;
    }

    &__input {
      width: 100%;
      min-height: 36px;
      padding: 0 space(2);
      border: 1px solid var(--palette-border-20);
      border-radius: $radius-2x;
      background: transparent;
      @include typography(body-medium);

      &:focus {
        outline: none;
        border-color: var(--palette-primary);
      }
    }

    &__remove {
      width: 28px;
      height: 28px;
      border: none;
      border-radius: $radius-2x;
      background: var(--palette-error-container, #fee2e2);
      color: var(--palette-error, #991b1b);
      font-size: 16px;
      cursor: pointer;
    }

    &__add {
      align-self: flex-start;
      padding: space(1) space(3);
      border: 1px dashed var(--palette-primary);
      border-radius: $radius-2x;
      background: transparent;
      color: var(--palette-primary);
      @include typography(body-small);
      cursor: pointer;
    }

    &__error {
      @include typography(body-small);
      color: var(--palette-error);
    }

    &__warning {
      @include typography(body-small);
      color: #92400e;
    }

    &__footer {
      width: 100%;
      @include flex($justify: flex-end);
      gap: space(2);
    }
  }
</style>
