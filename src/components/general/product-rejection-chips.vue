<template>
  <div v-if="selectedItems.length" class="product-rejection-chips">
    <div
      v-for="item in selectedItems"
      :key="getItemValue(item)"
      class="product-rejection-chips__chip"
    >
      <span class="product-rejection-chips__text">{{
        getItemLabel(item)
      }}</span>
      <button
        type="button"
        class="product-rejection-chips__remove"
        @click="removeItem(item)"
      >
        <BaseIcon
          icon-name="close"
          class="product-rejection-chips__remove-icon"
        />
      </button>
    </div>
  </div>
</template>

<script setup>
  import BaseIcon from '@/components/common/base/base-icon.vue';

  const props = defineProps({
    selectedItems: {
      type: Array,
      default: () => [],
    },
    optionLabel: {
      type: String,
      default: 'name',
    },
    optionValue: {
      type: String,
      default: 'value',
    },
  });

  const emit = defineEmits(['remove']);

  const getItemLabel = (item) =>
    item?.[props.optionLabel] ?? item?.name ?? String(item ?? '');

  const getItemValue = (item) =>
    item?.[props.optionValue] ??
    item?.value ??
    item?.name ??
    String(item ?? '');

  const removeItem = (item) => emit('remove', item);
</script>

<style lang="scss" scoped>
  .product-rejection-chips {
    width: 100%;
    @include row(2);

    &__chip {
      @include badge;
      padding-inline-end: 0;
    }

    &__remove {
      @include inline-button(error);
    }

    &__remove-icon {
      width: 14px;
      height: 14px;
    }
  }
</style>
