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

      <!-- <span v-if="hint" class="field__hint-bullet" /> -->
      <span
        v-if="hint"
        class="field__hint"
        :style="{ backgroundColor: `var(--palette-${props.hintBackground})` }"
      >
        {{ hint }}
      </span>
    </div>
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
    gap: space();

    &__label {
      @include flex($align: center);
      gap: space(2);
    }

    &__label-text {
      @include typography(body-medium);
      color: var(--palette-text-on-main-10);
    }

    &__label-star {
      @include typography(body-medium);
      color: var(--palette-error);
    }

    &__field {
      width: 100%;
      position: relative;
    }

    .field {
      --border-color: var(--palette-border-20);
      padding: space(2) space(4);
      gap: space(2.5);
      transition: all 0.2s ease;
      border-radius: $radius-2x;

      background-color: transparent;
      @include flex(row, nowrap, center, center);

      &__hint {
        position: absolute;
        padding: 0 space(2);
        bottom: 0;
        transform: translateY(50%);
        right: 16px;
        color: var(--border-color);
        @include typography(body-small);
      }

      &--has-error {
        --border-color: var(--palette-error);
      }

      &--x-small {
        min-height: 32px;
        padding: space(0.5) space(2);
        gap: space(1.5);

        .field__input {
          @include typography(body-small);
        }
      }

      &--small {
        min-height: 40px;
        padding: space(1) space(3);
        gap: space(2);
      }

      &--text {
        border: none;
      }

      &--outlined {
        border: 1px solid var(--border-color);
      }

      &__hint-bullet {
        position: absolute;
        left: 0;
        top: 50%;
        transform: translate(-50%, -50%);
        width: 10px;
        height: 10px;
        border-radius: $circle;
        background-color: var(--border-color);
      }

      &__icon {
        color: var(--palette-text-on-main-10);
      }

      &__input {
        border: none;
        outline: none;
        padding: 0;
        width: 100%;
        background-color: transparent;
        color: var(--palette-text-on-main-10);
        @include typography(body-medium);

        &--hidden {
          opacity: 0;
        }

        &:disabled {
          color: var(--palette-text-on-main-30);
        }

        &:-webkit-autofill {
          -webkit-background-clip: text;
          -webkit-text-fill-color: var(--palette-text-on-main-20);
        }
      }

      &:has(&__input:disabled) {
        opacity: 0.5;
        --border-color: var(--palette-text-on-main-30);
      }
    }
  }
</style>
