<template>
  <label :class="['radio-button', { 'radio-button--checked': isChecked }]">
    <input
      type="radio"
      :value="value"
      :checked="isChecked"
      @change="handleChange"
      :name="name"
      :id="id"
      class="radio-button__input"
    />
    <span class="radio-button__label">
      <slot>{{ label }}</slot>
    </span>
  </label>
</template>

<script setup>
  import { computed } from 'vue';

  const props = defineProps({
    value: {
      type: [String, Number, Boolean],
      required: true,
    },
    modelValue: {
      type: [String, Number, Boolean],
      default: null,
    },
    label: {
      type: String,
      default: '',
    },
    name: {
      type: String,
      required: true,
    },
    id: {
      type: String,
    },
  });

  const emit = defineEmits(['update:modelValue']);

  const isChecked = computed(() => props.modelValue === props.value);

  const handleChange = () => {
    emit('update:modelValue', props.value);
  };
</script>

<style lang="scss" scoped>
  .radio-button {
    @include checkbox-label;

    &--checked &__label {
      color: var(--palette-primary);
    }
  }
</style>
