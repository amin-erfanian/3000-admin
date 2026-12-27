<template>
  <button
    type="button"
    class="reject-toggle"
    :class="{ 'reject-toggle--active': active }"
    :aria-pressed="active"
    :aria-label="active ? 'لغو رد' : 'رد این مورد'"
    @click="emit('toggle')"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 8l8 8M16 8l-8 8" />
    </svg>
  </button>
</template>

<script setup>
  defineProps({
    active: {
      type: Boolean,
      default: false,
    },
  });

  const emit = defineEmits(['toggle']);
</script>

<style lang="scss" scoped>
  .reject-toggle {
    @include inline-button(error);
    border: 1px solid var(--palette-error);

    svg {
      width: 100%;
      height: 100%;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
    }

    &--active,
    &--active:hover:not(:disabled) {
      background-color: var(--palette-error);
      color: #ffffff;
    }
  }
</style>
