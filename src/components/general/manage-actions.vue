<template>
  <div class="manage-actions">
    <button
      type="button"
      class="manage-actions__button"
      :title="editLabel"
      :aria-label="editLabel"
      :disabled="disabled"
      @click="emit('edit')"
    >
      <BaseIcon iconName="edit" class="manage-actions__icon" />
    </button>
    <button
      type="button"
      class="manage-actions__button manage-actions__button--danger"
      :title="deleteLabel"
      :aria-label="deleteLabel"
      :disabled="disabled"
      @click="emit('delete')"
    >
      <BaseIcon iconName="trash-bin" class="manage-actions__icon" />
    </button>
  </div>
</template>

<script setup>
  import BaseIcon from '@/components/common/base/base-icon.vue';

  // Edit / delete icon buttons for the header of a list card
  defineProps({
    editLabel: { type: String, default: 'ویرایش' },
    deleteLabel: { type: String, default: 'حذف' },
    disabled: { type: Boolean, default: false },
  });

  const emit = defineEmits(['edit', 'delete']);
</script>

<style scoped lang="scss">
  .manage-actions {
    @include flex($align: center);
    gap: space(1);

    &__button {
      @include flex($align: center, $justify: center);
      width: 32px;
      height: 32px;
      padding: 0;
      border: 1px solid var(--palette-border-10);
      border-radius: $radius-1x;
      background: transparent;
      color: var(--palette-primary);
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease;

      &:hover:not(:disabled) {
        border-color: currentColor;
        background: rgba(var(--palette-primary-rgb), 0.08);
      }

      &--danger {
        color: var(--palette-error);

        &:hover:not(:disabled) {
          background: rgba(var(--palette-error-rgb), 0.08);
        }
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }

    &__icon {
      width: 18px;
      height: 18px;
    }
  }
</style>
