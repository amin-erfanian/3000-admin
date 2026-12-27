<template>
  <label class="toggle-switch">
    <input
      :type="type"
      :id="id"
      :name="name"
      :checked="checked"
      :disabled="disabled"
      @change="$emit('change', $event)"
    />
    <span class="slider"></span>
  </label>
</template>

<script setup>
  const props = defineProps({
    checked: {
      type: Boolean,
      default: false,
    },
    id: {
      type: String,
      default: undefined,
    },
    name: {
      type: String,
      default: undefined,
    },
    type: {
      type: String,
      default: 'radio',
      validator: (v) => ['radio', 'checkbox'].includes(v),
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  });

  defineEmits(['change']);
</script>

<style lang="scss" scoped>
  .toggle-switch {
    position: relative;
    display: inline-block;
    flex-shrink: 0;
    width: 36px;
    min-width: 36px;
    height: 20px;

    input {
      opacity: 0;
      width: 0;
      height: 0;
    }

    .slider {
      position: absolute;
      inset: 0;
      cursor: pointer;
      background-color: var(--palette-border-20);
      transition: background-color 0.2s ease;
      border-radius: $pill;

      &:before {
        position: absolute;
        content: '';
        height: 14px;
        width: 14px;
        left: 3px;
        bottom: 3px;
        background-color: #ffffff;
        transition: transform 0.2s ease;
        border-radius: $circle;
      }
    }

    input:checked + .slider {
      background-color: var(--palette-primary);
    }

    input:checked + .slider:before {
      transform: translateX(16px);
    }

    input:focus-visible + .slider {
      outline: 2px solid var(--palette-primary);
      outline-offset: 1px;
    }

    input:disabled + .slider {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }
</style>
