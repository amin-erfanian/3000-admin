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
      <div class="options-title">گزینه‌ها</div>
      <div class="options-list">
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
    if (hasOptions.value && !cleanOptions.length) {
      optionsError.value = 'برای نوع انتخابی حداقل یک گزینه وارد کنید.';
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
      options: hasOptions.value ? cleanOptions : [],
      showToBuyer: showToBuyer.value,
      ...(isEdit.value && { isActive: isActive.value }),
    });
  };
</script>

<style scoped>
  .definition-form {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 12px;
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    border-radius: 8px;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
    align-items: start;
  }

  .field-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .field-label {
    font-size: 12px;
    font-weight: 600;
    color: #6b7280;
  }

  .field-error {
    font-size: 11px;
    color: var(--palette-error);
  }

  .field-hint {
    font-size: 11px;
    color: #92400e;
  }

  .field-value {
    font-size: 13px;
    color: #374151;
    background: white;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    padding: 7px 10px;
  }

  .value-mono {
    font-family: monospace;
  }

  input[type='text'],
  .type-select {
    width: 100%;
    padding: 7px 10px;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    font-size: 13px;
    background: white;
  }

  input[type='text']::placeholder {
    font-size: 11px;
    color: #9ca3af;
  }

  input[type='text']:focus,
  .type-select:focus {
    outline: none;
    border-color: #3b82f6;
  }

  .checkboxes {
    justify-content: flex-end;
    padding-top: 20px;
    gap: 8px;
  }

  .checkbox-inline {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: #374151;
    cursor: pointer;
  }

  .autocomplete {
    position: relative;
  }

  .autocomplete-list {
    position: absolute;
    top: 100%;
    right: 0;
    z-index: 30;
    margin-top: 4px;
    width: 100%;
    min-width: 200px;
    max-height: 220px;
    overflow-y: auto;
    background: white;
    border: 1px solid #d1d5db;
    border-radius: 8px;
    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
  }

  .autocomplete-option {
    padding: 10px 14px;
    font-size: 13px;
    cursor: pointer;
  }

  .autocomplete-option:hover {
    background: #f3f4f6;
  }

  .options-row {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    background: white;
    border: 1px solid #bfdbfe;
    border-radius: 8px;
  }

  .options-title {
    font-size: 13px;
    font-weight: 600;
    color: #374151;
  }

  .options-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .option-item {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .option-item input {
    width: 180px;
  }

  .btn-option-remove {
    width: 24px;
    height: 24px;
    border: none;
    border-radius: 6px;
    background: #fee2e2;
    color: #991b1b;
    font-size: 15px;
    line-height: 1;
    cursor: pointer;
  }

  .btn-add-option {
    padding: 7px 12px;
    border: 1px dashed #93c5fd;
    border-radius: 6px;
    background: #eff6ff;
    color: #1e40af;
    font-size: 12px;
    cursor: pointer;
  }

  .btn-add-option:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .form-actions {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 8px;
  }

  .row-error {
    margin-inline-end: auto;
    color: #991b1b;
    font-size: 13px;
  }

  .btn-primary,
  .btn-secondary {
    height: 32px;
    padding: 6px 12px;
    border: none;
    border-radius: 6px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
  }

  .btn-primary {
    background: #3b82f6;
    color: white;
  }

  .btn-primary:hover {
    background: #2563eb;
  }

  .btn-primary:disabled {
    background: #9ca3af;
    cursor: not-allowed;
  }

  .btn-secondary {
    background: #e5e7eb;
    color: #374151;
  }

  .btn-secondary:hover {
    background: #d1d5db;
  }

  @media (max-width: 760px) {
    .form-grid {
      grid-template-columns: 1fr 1fr;
    }
  }

  @media (max-width: 460px) {
    .form-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
