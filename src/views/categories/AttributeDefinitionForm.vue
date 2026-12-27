<template>
  <!-- What an attribute is. Saved to the attribute catalog, so an edit applies to every
       category that uses the attribute. -->
  <div class="definition-form">
    <div class="form-grid">
      <div class="field-cell">
        <label class="field-label">کلید</label>
        <span v-if="isEdit" class="field-value value-mono">{{ key }}</span>
        <template v-else>
          <input
            v-model="key"
            type="text"
            placeholder="کلید یکتای ذخیره‌سازی، مثال: screen_size"
            @input="key = normalizeKey(key)"
          />
          <span v-if="keyError" class="field-error">{{ keyError }}</span>
        </template>
      </div>

      <div class="field-cell">
        <label class="field-label">عنوان</label>
        <input v-model="label" type="text" placeholder="عنوان نمایشی" />
        <span v-if="labelError" class="field-error">{{ labelError }}</span>
      </div>

      <div class="field-cell autocomplete">
        <label class="field-label">گروه (هدر)</label>
        <input
          v-model="header"
          type="text"
          placeholder="مثال: مشخصات فنی"
          @focus="showHeaderDropdown = true"
          @blur="showHeaderDropdown = false"
          @keydown.escape="showHeaderDropdown = false"
        />
        <div
          v-if="showHeaderDropdown && headerSuggestions.length"
          class="autocomplete-list"
        >
          <div
            v-for="item in headerSuggestions"
            :key="item"
            class="autocomplete-option"
            @mousedown.prevent="selectHeader(item)"
          >
            {{ item }}
          </div>
        </div>
      </div>

      <div class="field-cell">
        <label class="field-label">شناسه ویژگی</label>
        <input v-model="code" type="text" placeholder="مثال: AT0004" />
      </div>

      <div class="field-cell">
        <label class="field-label">نوع</label>
        <select v-model="type" class="type-select">
          <option
            v-for="option in ATTRIBUTE_TYPE_OPTIONS"
            :key="option.value"
            :value="option.value"
          >
            {{ option.name }}
          </option>
        </select>
        <span v-if="isEdit && type !== initial.type" class="field-hint">
          تغییر نوع، مقدار ذخیره‌شده کالاهای فعلی را تغییر نمی‌دهد.
        </span>
      </div>

      <div v-if="type === 'number'" class="field-cell">
        <label class="field-label">واحد</label>
        <input v-model="unit" type="text" placeholder="مثال: وات، گرم، اینچ" />
      </div>

      <div class="field-cell">
        <label class="field-label">پلیس‌هولدر</label>
        <input
          v-model="placeholder"
          type="text"
          placeholder="مثال: مقدار را وارد کنید"
        />
        <span v-if="placeholderError" class="field-error">{{
          placeholderError
        }}</span>
      </div>

      <div class="field-cell checkboxes">
        <label class="checkbox-inline">
          <input v-model="showToBuyer" type="checkbox" />
          نمایش به خریدار
        </label>
        <label v-if="isEdit" class="checkbox-inline">
          <input v-model="isActive" type="checkbox" />
          فعال
        </label>
      </div>
    </div>

    <div v-if="hasOptions" class="options-row">
      <div class="options-header">
        <div class="options-title">گزینه‌ها</div>
        <select v-model="bankId" class="type-select options-source">
          <option value="">وارد کردن دستی</option>
          <option v-for="bank in banks" :key="bank._id" :value="bank._id">
            از بانک اطلاعات: {{ bank.title }}
          </option>
        </select>
      </div>
      <p v-if="selectedBank" class="options-bank-note">
        گزینه‌ها عنوان {{ selectedBank.activeItemCount }} مورد فعال بانک «{{
          selectedBank.title
        }}» هستند و با تغییر بانک به‌روز می‌شوند.
        <router-link to="/info-banks" target="_blank">مدیریت بانک‌ها</router-link>
      </p>
      <p v-else-if="bankId && banksLoading" class="options-bank-note">
        در حال بارگذاری بانک‌ها...
      </p>
      <div v-else class="options-list">
        <div
          v-for="(option, index) in options"
          :key="index"
          class="option-item"
        >
          <input
            v-model="options[index]"
            type="text"
            placeholder="مقدار گزینه"
            @blur="options[index] = options[index].trim()"
          />
          <button
            type="button"
            class="btn-option-remove"
            @click="removeOption(index)"
          >
            ×
          </button>
        </div>
        <button
          type="button"
          class="btn-add-option"
          :disabled="!canAddOption"
          @click="options.push('')"
        >
          + افزودن گزینه
        </button>
      </div>
      <span v-if="optionsError" class="field-error">{{ optionsError }}</span>
    </div>

    <div class="form-actions">
      <span v-if="error" class="row-error">{{ error }}</span>
      <button class="btn-primary btn-sm" :disabled="busy" @click="submit">
        {{ busy ? 'در حال ذخیره...' : isEdit ? 'ذخیره ویژگی' : 'ساخت ویژگی' }}
      </button>
      <button class="btn-secondary btn-sm" @click="$emit('cancel')">
        انصراف
      </button>
    </div>
  </div>
</template>

<script setup>
  import { computed, ref, watch } from 'vue';
  import { useForm, useField } from 'vee-validate';
  import {
    ATTRIBUTE_TYPE_OPTIONS,
    OPTION_TYPES,
  } from '@/constants/attribute.constants';
  import { usePromise } from '@/composables';
  import { getInfoBanks } from '@/services/info-bank.service';

  const props = defineProps({
    // The attribute being edited; null to create one
    initial: { type: Object, default: null },
    // Known headers, for the header autocomplete
    headers: { type: Array, default: () => [] },
    busy: { type: Boolean, default: false },
    error: { type: String, default: '' },
  });

  const emit = defineEmits(['submit', 'cancel']);

  const isEdit = computed(() => !!props.initial?._id);
  const initial = computed(() => props.initial ?? {});

  const { validate } = useForm({
    initialValues: {
      key: initial.value.key ?? '',
      label: initial.value.label ?? '',
      placeholder: initial.value.placeholder ?? '',
    },
  });
  const { value: key, errorMessage: keyError } = useField(
    'key',
    isEdit.value ? undefined : 'required|attrKey',
    { label: 'کلید' },
  );
  const { value: label, errorMessage: labelError } = useField(
    'label',
    'required',
    { label: 'عنوان' },
  );
  const { value: placeholder, errorMessage: placeholderError } = useField(
    'placeholder',
    'persianOrEnglish',
    { label: 'پلیس‌هولدر' },
  );

  const header = ref(initial.value.header ?? '');
  const code = ref(initial.value.code ?? '');
  const type = ref(initial.value.type ?? 'text');
  const unit = ref(initial.value.unit ?? '');
  const showToBuyer = ref(initial.value.showToBuyer !== false);
  const isActive = ref(initial.value.isActive !== false);
  const options = ref([...(initial.value.options ?? [])]);
  const optionsError = ref('');

  const hasOptions = computed(() => OPTION_TYPES.includes(type.value));

  // The بانک اطلاعات the options come from ('' when typed by hand). The attribute may
  // come with its bank populated or as an id.
  const bankId = ref(initial.value.bank?._id ?? initial.value.bank ?? '');
  const {
    data: bankList,
    loading: banksLoading,
    execute: fetchBanks,
  } = usePromise(getInfoBanks);
  const banks = computed(() => bankList.value ?? []);
  const selectedBank = computed(() =>
    banks.value.find((bank) => bank._id === bankId.value),
  );
  const usesBank = computed(() => hasOptions.value && !!bankId.value);

  watch(
    hasOptions,
    (value) => {
      if (value && !bankList.value) fetchBanks();
    },
    { immediate: true },
  );

  // Option types always show at least one option row
  watch(
    hasOptions,
    (value) => {
      if (value && !options.value.length) options.value = [''];
    },
    { immediate: true },
  );

  const canAddOption = computed(() =>
    options.value.every((option) => !!option.trim()),
  );

  const removeOption = (index) => {
    if (options.value.length <= 1) {
      options.value = [''];
      return;
    }
    options.value.splice(index, 1);
  };

  const normalizeKey = (value) =>
    String(value ?? '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_');

  const showHeaderDropdown = ref(false);
  const headerSuggestions = computed(() => {
    const query = header.value.trim().toLowerCase();
    return props.headers.filter(
      (item) => item !== header.value && item.toLowerCase().includes(query),
    );
  });
  const selectHeader = (item) => {
    header.value = item;
    showHeaderDropdown.value = false;
  };

  const submit = async () => {
    optionsError.value = '';
    const { valid } = await validate();

    const cleanOptions = [
      ...new Set(options.value.map((option) => option.trim()).filter(Boolean)),
    ];
    if (hasOptions.value && !usesBank.value && !cleanOptions.length) {
      optionsError.value =
        'برای نوع انتخابی حداقل یک گزینه وارد کنید یا بانک اطلاعات را انتخاب کنید.';
      return;
    }
    if (!valid) return;

    emit('submit', {
      ...(!isEdit.value && { key: key.value.trim() }),
      label: label.value.trim(),
      header: header.value.trim(),
      code: code.value.trim(),
      type: type.value,
      unit: type.value === 'number' ? unit.value.trim() : '',
      placeholder: placeholder.value?.trim() || '',
      // With a bank the server fills the options from it
      bank: usesBank.value ? bankId.value : null,
      options: hasOptions.value && !usesBank.value ? cleanOptions : [],
      showToBuyer: showToBuyer.value,
      ...(isEdit.value && { isActive: isActive.value }),
    });
  };
</script>

<style lang="scss" scoped>
  .definition-form {
    padding: space(4);
    border: 1px solid var(--palette-border-20);
    border-radius: $control-radius;
    background-color: var(--palette-container-background);
    @include stack(4);
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    align-items: start;
    gap: space(4);
  }

  .field-cell {
    min-width: 0;
    @include stack(1.5);
  }

  .field-label {
    @include typography(body-medium);
    color: var(--palette-text-on-main-20);
  }

  .field-error {
    @include typography(body-small);
    color: var(--palette-error);
  }

  .field-hint {
    @include typography(body-small);
    color: var(--palette-warning);
  }

  .field-value {
    @include field;
    @include flex($align: center);
    background-color: var(--palette-surface-variant);
  }

  .value-mono {
    font-family: monospace;
  }

  input[type='text'],
  .type-select {
    @include native-select;
  }

  // Lines up with the inputs of the row, below the line of their labels
  .checkboxes {
    min-height: 70px;
    padding-top: space(7.5);
    justify-content: center;
    gap: space(1);
  }

  .checkbox-inline {
    @include checkbox-label;
  }

  .autocomplete {
    position: relative;
  }

  .autocomplete-list {
    position: absolute;
    top: 100%;
    right: 0;
    z-index: 30;
    width: 100%;
    min-width: 200px;
    max-height: 220px;
    margin-top: space(1);
    padding: space(1);
    overflow-y: auto;
    border: 1px solid var(--palette-border-20);
    border-radius: $control-radius;
    background-color: var(--palette-surface);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }

  .autocomplete-option {
    padding: space(2) space(3);
    border-radius: $radius-1x;
    @include typography(body-medium);
    cursor: pointer;

    &:hover {
      background-color: var(--palette-surface-variant);
    }
  }

  .options-row {
    padding: space(4);
    border: 1px solid var(--palette-border-10);
    border-radius: $control-radius;
    background-color: var(--palette-surface);
    @include stack(3);
  }

  .options-header {
    @include row(3, space-between);
  }

  .options-title {
    @include typography(body-medium);
    font-weight: 700;
    color: var(--palette-text-on-main-10);
  }

  .type-select.options-source {
    width: auto;
    min-width: 240px;
    max-width: 100%;
  }

  .options-bank-note {
    @include typography(body-medium);
    color: var(--palette-text-on-main-30);

    a {
      margin-inline-start: space(1);
      color: var(--palette-primary);
    }
  }

  .options-list {
    @include row(2);
  }

  .option-item {
    width: 220px;
    @include flex($align: center);
    gap: space(1);
  }

  .btn-option-remove {
    @include inline-button(error);
  }

  .btn-add-option {
    @include button;
    @include button-outlined;
  }

  .form-actions {
    @include flex($justify: flex-end, $align: center);
    gap: space(2);
  }

  .row-error {
    margin-inline-end: auto;
    @include typography(body-medium);
    color: var(--palette-error);
  }

  .btn-primary,
  .btn-secondary {
    @include button;
  }

  .btn-primary {
    @include button-filled;
  }

  .btn-secondary {
    @include button-neutral;
  }

  @media (max-width: 1100px) {
    .form-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 460px) {
    .form-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
