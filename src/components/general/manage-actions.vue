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

<style lang="scss" scoped>
  .manage-actions {
    @include flex($align: center);
    gap: space(2);

    &__button {
      @include icon-button;
      border-color: var(--palette-border-20);
    }

    &__icon {
      width: 18px;
      height: 18px;
    }
  }
</style>
