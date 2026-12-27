<template>
  <div class="digit-input-container" :style="{ width: width }">
    <input
      ref="input"
      type="text"
      :value="displayValue"
      @input="handleInput"
      class="digit-input"
      :style="{ width: hasArrows ? `calc(${width} - 40px)` : width }"
      :id="name"
    />
    <div class="arrows" v-if="hasArrows">
      <button @click="incrementValue" class="arrow-button">▲</button>
      <button @click="decrementValue" class="arrow-button">▼</button>
    </div>
  </div>
</template>

<script setup>
  import persianToEnglishDigits from '@/utilities/persian-to-english-digits.utilities';
  import { ref, defineProps, defineEmits, computed } from 'vue';

  const props = defineProps({
    width: {
      type: String,
      default: '100%',
    },
    modelValue: {
      type: String,
      default: '',
    },
    name: {
      type: String,
      required: true,
    },
    hasArrows: {
      type: Boolean,
      default: false,
    },
    // Show thousands separators in the input; the model value stays plain digits
    separator: {
      type: Boolean,
      default: false,
    },
  });

  const emit = defineEmits(['update:modelValue']);
  const input = ref(null);

  const formatDigits = (value) =>
    props.separator
      ? String(value ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
      : String(value ?? '');

  function handleInput(event) {
    const inputValue = event.target.value;
    const caret = event.target.selectionStart ?? inputValue.length;
    // Digits before the caret, used to restore its position after formatting
    const digitsBeforeCaret = inputValue
      .slice(0, caret)
      .replace(/[^۰-۹0-9]/g, '').length;

    const filteredValue = inputValue.replace(/[^۰-۹0-9]/g, '');
    const convertedValue = persianToEnglishDigits(filteredValue);
    emit('update:modelValue', convertedValue);

    if (!input.value) return;

    const formatted = formatDigits(convertedValue);
    input.value.value = formatted;

    if (props.separator) {
      let position = 0;
      let digits = 0;
      while (position < formatted.length && digits < digitsBeforeCaret) {
        if (formatted[position] !== ',') digits++;
        position++;
      }
      input.value.setSelectionRange(position, position);
    }
  }

  function incrementValue() {
    const numericValue = parseInt(props.modelValue, 10) || 0;
    const newValue = (numericValue + 1).toString();
    emit('update:modelValue', newValue);
  }

  function decrementValue() {
    const numericValue = parseInt(props.modelValue, 10) || 0;
    const newValue = (numericValue - 1).toString();
    emit('update:modelValue', newValue);
  }

  const displayValue = computed(() => formatDigits(props.modelValue));
</script>

<style lang="scss" scoped>
  // The bordered box around it is `field`, set by the parent
  .digit-input-container {
    display: flex;
    align-items: center;
    height: 100%;
    overflow: hidden;
    width: v-bind('props.width');

    .arrows {
      display: flex;
      flex-direction: column;

      .arrow-button {
        border: none;
        background: none;
        cursor: pointer;
        font-size: 10px;
        color: var(--palette-icon);
      }
    }

    .digit-input {
      flex-grow: 1;
      min-width: 0;
      height: 100%;
      padding: 0;
      border: none;
      outline: none;
      @include typography(body-medium);
      color: var(--palette-text-on-main-10);
    }
  }
</style>
