<template>
  <DialogSheet
    v-model="isOpen"
    :title="isEdit ? 'ویرایش مورد' : `افزودن مورد به «${bank?.title ?? ''}»`"
    width="560px"
    sheet-height="85vh"
  >
    <div class="item-form">
      <BaseTextInput
        name="itemTitle"
        label="عنوان (گزینه قابل انتخاب)"
        required
        variant="outlined"
        v-model="title"
        :isError="!!errors.title"
        :hint="errors.title"
      />
      <p v-if="isEdit && titleChanged" class="item-form__note">
        کالاهایی که «{{ item.title }}» را انتخاب کرده‌اند هم به عنوان جدید
        تغییر می‌کنند.
      </p>

      <BaseTextInput
        name="itemCode"
        label="کد"
        :required="isEdit"
        direction="ltr"
        variant="outlined"
        v-model="code"
        :placeholder="isEdit ? '' : 'خالی بماند تا خودکار ساخته شود'"
        :isError="!!errors.code"
        :hint="errors.code"
      />

      <template v-for="field in bank?.fields ?? []" :key="field.key">
        <BaseTextInput
          :name="`itemField-${field.key}`"
          :label="field.label"
          variant="outlined"
          v-model="values[field.key]"
          :placeholder="
            field.type === 'list' ? 'مقادیر را با ویرگول جدا کنید' : ''
          "
        />
      </template>

      <label class="item-form__active">
        <input v-model="isActive" type="checkbox" />
        فعال (در گزینه‌های ویژگی‌ها نمایش داده شود)
      </label>
    </div>

    <template #footer>
      <div class="item-form__footer">
        <BaseButton variant="outlined" size="small" @click="isOpen = false">
          انصراف
        </BaseButton>
        <BaseButton
          variant="filled"
          size="small"
          :isLoading="saving"
          @click="submit"
        >
          {{ isEdit ? 'ذخیره تغییرات' : 'ثبت مورد' }}
        </BaseButton>
      </div>
    </template>
  </DialogSheet>
</template>

<script setup>
  import { computed, ref, watch } from 'vue';
  import { toast } from 'vue3-toastify';

  import BaseButton from '@/components/common/base/base-button.vue';
  import BaseTextInput from '@/components/common/base/base-text-input.vue';
  import DialogSheet from '@/components/general/dialog-sheet.vue';
  import { usePromise } from '@/composables';
  import {
    createInfoBankItem,
    updateInfoBankItem,
  } from '@/services/info-bank.service';

  const props = defineProps({
    modelValue: { type: Boolean, required: true },
    bank: { type: Object, default: null },
    // The item being edited, or null to add one
    item: { type: Object, default: null },
  });

  const emit = defineEmits(['update:modelValue', 'saved']);

  const isOpen = computed({
    get: () => props.modelValue,
    set: (value) => emit('update:modelValue', value),
  });

  const isEdit = computed(() => !!props.item?._id);

  const title = ref('');
  const code = ref('');
  const isActive = ref(true);
  // Field values as typed; a list field is one text with values separated by commas
  const values = ref({});
  const errors = ref({});

  const toText = (value) =>
    Array.isArray(value) ? value.join('، ') : String(value ?? '');

  watch(
    () => props.modelValue,
    (open) => {
      if (!open) return;
      title.value = props.item?.title ?? '';
      code.value = props.item?.code ?? '';
      isActive.value = props.item?.isActive !== false;
      values.value = Object.fromEntries(
        (props.bank?.fields ?? []).map((field) => [
          field.key,
          toText(props.item?.data?.[field.key]),
        ]),
      );
      errors.value = {};
    },
    { immediate: true },
  );

  const titleChanged = computed(
    () => title.value.trim() !== (props.item?.title ?? ''),
  );

  const { loading: creating, execute: create } =
    usePromise(createInfoBankItem);
  const { loading: updating, execute: update } =
    usePromise(updateInfoBankItem);
  const saving = computed(() => creating.value || updating.value);

  const submit = async () => {
    errors.value = {};
    if (!title.value.trim()) errors.value.title = 'عنوان الزامی است';
    if (isEdit.value && !code.value.trim()) errors.value.code = 'کد الزامی است';
    if (Object.keys(errors.value).length) return;

    // The server splits list fields on commas
    const payload = {
      title: title.value.trim(),
      code: code.value.trim(),
      data: { ...values.value },
      isActive: isActive.value,
    };
    // Errors (e.g. a repeated title) are toasted by the http interceptor
    const saved = isEdit.value
      ? await update(props.bank._id, props.item._id, payload)
      : await create(props.bank._id, payload);
    if (!saved) return;

    toast.success(isEdit.value ? 'مورد ویرایش شد' : 'مورد ثبت شد');
    emit('saved', saved);
    isOpen.value = false;
  };
</script>

<style lang="scss" scoped>
  .item-form {
    @include flex(column);
    gap: space(4);

    &__note {
      margin-top: calc(-1 * #{space(2)});
      @include typography(body-small);
      color: #92400e;
    }

    &__active {
      @include flex($align: center);
      gap: space(2);
      @include typography(body-medium);
      color: var(--palette-text-on-main-10);
      cursor: pointer;
    }

    &__footer {
      width: 100%;
      @include flex($justify: flex-end);
      gap: space(2);
    }
  }
</style>
