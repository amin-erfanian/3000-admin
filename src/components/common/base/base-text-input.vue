<template>
  <div class="field-wrapper">
    <BaseLabel v-if="label || required" :label="label" :required="required" />
    <div
      class="field-wrapper__field field"
      :class="[fieldVariant, fieldSize, hasError]"
    >
      <slot name="prepend">
        <base-icon
          v-if="prependIcon"
          :icon-name="prependIcon"
          class="field__icon"
        />
      </slot>
      <input
        class="field__input"
        :id="name"
        :dir="direction"
        :autocomplete="autocomplete"
        v-bind="$attrs"
        :value="displayValue"
        @input="handleInput"
      />
      <slot name="append">
        <base-icon
          v-if="appendIcon"
          :icon-name="appendIcon"
          class="field__icon"
        />
      </slot>
    </div>
    <span v-if="hint" class="field-wrapper__hint">{{ hint }}</span>
  </div>
</template>

<script setup>
  import { computed } from 'vue';
  import BaseIcon from '@/components/common/base/base-icon.vue';
  import BaseLabel from '@/components/common/base/base-label.vue';

  const props = defineProps({
    direction: {
      type: String,
      default: 'rtl',
    },
    name: {
      type: String,
      required: true,
    },
    label: {
      type: String,
      default: '',
    },
    required: {
      type: Boolean,
      default: false,
    },
    autocomplete: {
      type: String,
      default: 'off',
    },
    prependIcon: {
      type: String,
      default: '',
    },
    appendIcon: {
      type: String,
      default: '',
    },
    variant: {
      type: String,
      default: 'text',
      validator: (value) => ['outlined', 'text'].includes(value),
    },
    size: {
      type: String,
      default: 'small',
      validator: (value) => ['x-small', 'small', 'medium'].includes(value),
    },
    modelValue: {
      type: String,
      default: '',
    },
    hint: {
      type: String,
      default: '',
    },
    hintBackground: {
      type: String,
      default: 'container-background',
    },
    isError: {
      type: Boolean,
      default: false,
    },
    supportsPersianDigits: {
      type: Boolean,
      default: false,
    },
    isNumber: {
      type: Boolean,
      default: false,
    },
    // With isNumber: show thousands separators; the model value stays plain digits
    useSeparator: {
      type: Boolean,
      default: false,
    },
  });

  const hasError = computed(() => ({
    'field--has-error': props.isError,
  }));

  const emit = defineEmits(['update:modelValue']);

  const withSeparator = computed(() => props.isNumber && props.useSeparator);

  const addCommas = (value) =>
    String(value ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  const displayValue = computed(() =>
    withSeparator.value ? addCommas(props.modelValue) : props.modelValue,
  );

  function handleInput(event) {
    const input = event.target;
    let value = input.value;
    // Digits before the caret, so it stays in place after commas are added or removed
    const digitsBeforeCaret = withSeparator.value
      ? value.slice(0, input.selectionStart ?? value.length).replace(/[^0-9۰-۹]/g, '').length
      : 0;

    if (props.supportsPersianDigits) {
      value = convertPersianToEnglishDigits(value);
    }

    if (props.isNumber) {
      value = filterOnlyDigits(value);
    }

    input.value = withSeparator.value ? addCommas(value) : value;

    if (withSeparator.value && document.activeElement === input) {
      let position = 0;
      let digits = 0;
      while (position < input.value.length && digits < digitsBeforeCaret) {
        if (input.value[position] !== ',') digits++;
        position++;
      }
      input.setSelectionRange(position, position);
    }

    emit('update:modelValue', value);
  }

  const fieldVariant = computed(() => `field--${props.variant}`);
  const fieldSize = computed(() => `field--${props.size}`);

  const convertPersianToEnglishDigits = (str) => {
    const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
    const englishDigits = '0123456789';

    return str.replace(
      /[۰-۹]/g,
      (d) => englishDigits[persianDigits.indexOf(d)],
    );
  };

  const filterOnlyDigits = (str) => {
    return str.replace(/[^0-9]/g, '');
  };
</script>

<style lang="scss" scoped>
  .field-wrapper {
    width: 100%;
    @include flex(column);
    gap: space(1.5);

    // Below the input, in the flow, so it never covers the border or the next field
    &__hint {
      width: 100%;
      direction: rtl;
      text-align: right;
      @include typography(body-small);
      color: var(--palette-text-on-main-40);
    }

    .field--has-error + &__hint {
      color: var(--palette-error);
    }

    .field {
      @include field;
      position: relative;
      @include flex($align: center);
      gap: space(2);

      &--text {
        border-color: transparent;
      }

      &--has-error,
      &--has-error:hover,
      &--has-error:focus-within {
        border-color: var(--palette-error);
      }

      &__icon {
        flex-shrink: 0;
        font-size: 18px;
        color: var(--palette-text-on-main-40);
      }

      &__input {
        width: 100%;
        min-width: 0;
        height: 100%;
        padding: 0;
        border: none;
        outline: none;
        background-color: transparent;
        color: var(--palette-text-on-main-10);
        @include typography(body-medium);

        &::placeholder {
          color: var(--palette-disabled);
        }

        &:-webkit-autofill {
          -webkit-background-clip: text;
          -webkit-text-fill-color: var(--palette-text-on-main-20);
        }
      }

      &:has(&__input:disabled) {
        opacity: 0.6;
        background-color: var(--palette-surface-variant);
      }
    }
  }
</style>
