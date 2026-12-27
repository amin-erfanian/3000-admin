<template>
  <button
    class="base-button"
    :type="buttonType"
    :disabled="disabledButton"
    :class="[buttonSize, buttonBlock, buttonVariant, buttonLoading]"
  >
    <template v-if="isLoading">
      <slot name="loading">
        <loading-spinner animation-duration="quarter" />
      </slot>
    </template>
    <div v-else class="base-button__content">
      <slot name="prepend">
        <base-icon v-if="prependIcon" :icon-name="prependIcon" />
      </slot>
      <slot />
      <slot name="append">
        <base-icon v-if="appendIcon" :icon-name="appendIcon" />
      </slot>
    </div>
  </button>
</template>

<script setup>
  import { computed } from 'vue';
  import BaseIcon from '@/components/common/base/base-icon.vue';
  import LoadingSpinner from '@/components/general/loading-spinner.vue';

  const props = defineProps({
    isLoading: {
      type: Boolean,
      default: false,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    isBlock: {
      type: Boolean,
      default: false,
    },
    prependIcon: {
      type: String,
    },
    appendIcon: {
      type: String,
    },
    variant: {
      type: String,
      default: 'filled',
      validator: (value) => ['filled', 'outlined', 'text'].includes(value),
    },
    size: {
      type: String,
      default: 'large',
      validator: (value) =>
        ['x-small', 'small', 'medium', 'large'].includes(value),
    },
    buttonType: {
      type: String,
      default: 'button',
    },
  });

  const buttonSize = computed(() => `base-button--size-${props.size}`);
  const buttonBlock = computed(() => ({ 'base-button--block': props.isBlock }));
  const buttonVariant = computed(() => `base-button--variant-${props.variant}`);
  const buttonLoading = computed(() => ({
    'base-button--has-loading': props.isLoading,
  }));
  const disabledButton = computed(() => props.isLoading || props.disabled);
</script>

<style lang="scss" scoped>
  // Every size has the same height; sizes only change the side padding
  .base-button {
    @include button;

    &--block {
      width: 100%;
      flex-shrink: 1;
    }

    &--size-x-small {
      padding: 0 space(3);
    }

    &--variant-filled {
      @include button-filled;
    }

    &--variant-outlined {
      @include button-outlined;
    }

    &--variant-text {
      @include button-text;

      &:disabled {
        opacity: 0.5;
      }
    }

    &--has-loading:disabled {
      --loading-color: #ffffff;
      --loading-size: 8px;
      opacity: 1;
      border-color: transparent;
      background-color: var(--palette-disabled);
    }

    &__content {
      @include flex(row, nowrap, center, center);
      gap: space(2);
    }
  }
</style>
