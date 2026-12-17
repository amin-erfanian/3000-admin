<template>
  <DialogSheet
    v-model="isOpen"
    :title="isEdit ? 'ویرایش شناسه عمومی' : 'افزودن شناسه عمومی'"
    width="620px"
    sheet-height="88vh"
  >
    <div class="public-id-form">
      <div class="public-id-form__row">
        <BaseTextInput
          name="publicIdCode"
          label="شناسه"
          required
          direction="ltr"
          variant="outlined"
          supportsPersianDigits
          v-model="code"
          placeholder="۱۳ رقم"
          :isError="!!errors.code"
          :hint="errors.code"
        />
        <div class="public-id-form__field">
          <BaseLabel label="نوع" required />
          <BaseSelect
            :options="PUBLIC_ID_TYPE_OPTIONS"
            v-model="typeOption"
            label="انتخاب کنید"
          />
          <span v-if="errors.type" class="public-id-form__error">
            {{ errors.type }}
          </span>
        </div>
      </div>

      <BaseTextInput
        name="publicIdDescription"
        label="توضیحات"
        variant="outlined"
        v-model="description"
        placeholder="DescriptionOfID"
      />

      <div class="public-id-form__row">
        <BaseTextInput
          name="publicIdVat"
          label="مالیات بر ارزش افزوده (٪)"
          direction="ltr"
          variant="outlined"
          supportsPersianDigits
          v-model="vat"
          :isError="!!errors.vat"
          :hint="errors.vat"
        />
        <div class="public-id-form__checks">
          <label class="public-id-form__check">
            <input v-model="taxable" type="checkbox" />
            مشمول مالیات
          </label>
          <label class="public-id-form__check">
            <input v-model="isActive" type="checkbox" />
            فعال (برای فروشنده قابل انتخاب)
          </label>
        </div>
      </div>

      <div class="public-id-form__field">
        <BaseLabel label="دسته‌بندی‌ها" />
        <FinalCategoryPicker v-model="categories" :known-labels="knownLabels" />
        <span class="public-id-form__hint">
          فروشنده هنگام ثبت کالا در این دسته‌بندی‌ها می‌تواند این شناسه را
          انتخاب کند.
        </span>
      </div>
    </div>

    <template #footer>
      <div class="public-id-form__footer">
        <BaseButton variant="outlined" size="small" @click="isOpen = false">
          انصراف
        </BaseButton>
        <BaseButton
          variant="filled"
          size="small"
          :isLoading="saving"
          @click="submit"
        >
          {{ isEdit ? 'ذخیره تغییرات' : 'ثبت شناسه' }}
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
  import BaseSelect from '@/components/common/base/base-select.vue';
  import BaseTextInput from '@/components/common/base/base-text-input.vue';
  import DialogSheet from '@/components/general/dialog-sheet.vue';
  import FinalCategoryPicker from '@/components/general/final-category-picker.vue';
  import { usePromise } from '@/composables';
  import { PUBLIC_ID_TYPE_OPTIONS } from '@/constants/public-id.constants';
  import { createPublicId, updatePublicId } from '@/services/public-id.service';

  const props = defineProps({
    modelValue: { type: Boolean, required: true },
    // The public ID being edited (categories populated), or null to add one
    publicId: { type: Object, default: null },
  });

  const emit = defineEmits(['update:modelValue', 'saved']);

  const isOpen = computed({
    get: () => props.modelValue,
    set: (value) => emit('update:modelValue', value),
  });

  const isEdit = computed(() => !!props.publicId?._id);

  const code = ref('');
  const description = ref('');
  const typeOption = ref(null);
  const vat = ref('0');
  const taxable = ref(true);
  const isActive = ref(true);
  const categories = ref([]);
  const errors = ref({});

  // Titles of the linked categories, for ones the tree doesn't show (inactive)
  const knownLabels = computed(() =>
    Object.fromEntries(
      (props.publicId?.categories ?? [])
        .filter((category) => category && typeof category === 'object')
        .map((category) => [category._id, category.titleFa]),
    ),
  );

  watch(
    () => props.modelValue,
    (open) => {
      if (!open) return;
      const publicId = props.publicId;
      code.value = publicId?.id ?? '';
      description.value = publicId?.description ?? '';
      typeOption.value =
        PUBLIC_ID_TYPE_OPTIONS.find(
          (option) => option.value === publicId?.type,
        ) ?? null;
      vat.value = String(publicId?.vat ?? 0);
      taxable.value = publicId?.taxable !== false;
      isActive.value = publicId?.isActive !== false;
      categories.value = (publicId?.categories ?? []).map(
        (category) => category?._id ?? category,
      );
      errors.value = {};
    },
    { immediate: true },
  );

  const toLatinDigits = (value) =>
    String(value ?? '')
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

  const { loading: creating, execute: create } = usePromise(createPublicId);
  const { loading: updating, execute: update } = usePromise(updatePublicId);
  const saving = computed(() => creating.value || updating.value);

  const submit = async () => {
    const id = toLatinDigits(code.value).replace(/\s/g, '');
    const vatNumber = Number(toLatinDigits(vat.value).replace('٫', '.') || 0);

    errors.value = {};
    if (!/^\d+$/.test(id)) errors.value.code = 'شناسه باید فقط عدد باشد';
    if (!typeOption.value) errors.value.type = 'نوع شناسه را انتخاب کنید';
    if (!Number.isFinite(vatNumber) || vatNumber < 0 || vatNumber > 100) {
      errors.value.vat = 'عددی بین ۰ تا ۱۰۰';
    }
    if (Object.keys(errors.value).length) return;

    const payload = {
      id,
      description: description.value.trim(),
      type: typeOption.value.value,
      vat: vatNumber,
      taxable: taxable.value,
      isActive: isActive.value,
      categories: categories.value,
    };
    // Errors (e.g. a repeated ID) are toasted by the http interceptor
    const saved = isEdit.value
      ? await update(props.publicId._id, payload)
      : await create(payload);
    if (!saved) return;

    toast.success(
      isEdit.value ? 'شناسه عمومی ویرایش شد' : 'شناسه عمومی ثبت شد',
    );
    emit('saved', saved);
    isOpen.value = false;
  };
</script>

<style lang="scss" scoped>
  .public-id-form {
    @include flex(column);
    gap: space(5);

    &__row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: space(3);
      align-items: start;

      @media (max-width: 560px) {
        grid-template-columns: 1fr;
      }
    }

    &__field {
      @include flex(column);
      gap: space(2);
    }

    &__checks {
      @include flex(column);
      gap: space(2);
      padding-top: space(6);
    }

    &__check {
      @include flex($align: center);
      gap: space(2);
      @include typography(body-medium);
      color: var(--palette-text-on-main-10);
      cursor: pointer;
    }

    &__error {
      @include typography(body-small);
      color: var(--palette-error);
    }

    &__hint {
      @include typography(body-small);
      color: var(--palette-text-on-main-40);
    }

    &__footer {
      width: 100%;
      @include flex($justify: flex-end);
      gap: space(2);
    }
  }
</style>
