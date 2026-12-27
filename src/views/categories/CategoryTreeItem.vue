<template>
  <div class="tree-item">
    <div class="tree-item-content">
      <div
        v-if="hasChildren"
        @click="toggleExpanded"
        class="expand-btn"
        :class="{ expanded: isExpanded }"
      >
        <BaseIcon iconName="arrow-left" />
      </div>
      <span v-else class="expand-placeholder"></span>

      <div class="category-info">
        <span class="category-title">{{ category.titleFa }}</span>
        <span v-if="category.titleEn" class="category-subtitle">{{
          category.titleEn
        }}</span>
        <span class="category-slug">{{ category.slug }}</span>
        <span class="badge-type" :class="`badge-type--${type}`">{{
          CATEGORY_TYPE[type]?.label
        }}</span>
        <span v-if="!category.isActive" class="badge-inactive">غیرفعال</span>
      </div>

      <div class="actions">
        <BaseTooltip class="action-btn" text="افزودن زیر مجموعه">
          <BaseIcon
            iconName="add"
            @click="$emit('add', category)"
            class="btn-icon add"
          />
        </BaseTooltip>
        <!-- Only final categories have attributes (no type means final) -->
        <BaseTooltip
          v-if="(category.type ?? 'final') === 'final'"
          class="action-btn"
          text="ویژگی‌ها"
        >
          <BaseIcon
            iconName="list"
            @click="$emit('attributes', category)"
            class="btn-icon attributes"
          />
        </BaseTooltip>
        <BaseTooltip class="action-btn" text="ویرایش">
          <BaseIcon
            iconName="edit"
            @click="$emit('edit', category)"
            class="btn-icon edit"
          />
        </BaseTooltip>
        <BaseTooltip class="action-btn" text="حذف">
          <BaseIcon
            iconName="trash-bin"
            @click="$emit('delete', category)"
            class="btn-icon delete"
          />
        </BaseTooltip>
      </div>
    </div>

    <div v-if="isExpanded && hasChildren" class="tree-children">
      <CategoryTreeItem
        v-for="child in props.category.children"
        :key="child._id"
        :category="child"
        @add="$emit('add', $event)"
        @attributes="$emit('attributes', $event)"
        @edit="$emit('edit', $event)"
        @delete="$emit('delete', $event)"
      />
    </div>
  </div>
</template>

<script setup>
  import { ref, computed } from 'vue';

  import BaseIcon from '@/components/common/base/base-icon.vue';
  import BaseTooltip from '@/components/common/base/base-tooltip.vue';
  import {
    CATEGORY_TYPE,
    DEFAULT_CATEGORY_TYPE,
  } from '@/constants/category.constants';

  const props = defineProps({
    category: {
      type: Object,
      required: true,
    },
  });

  // Categories saved before `type` existed have none
  const type = computed(() => props.category.type || DEFAULT_CATEGORY_TYPE);

  defineEmits(['add', 'attributes', 'edit', 'delete']);

  const isExpanded = ref(false);

  const hasChildren = computed(() => {
    return props.category.children.length > 0;
  });

  const toggleExpanded = () => {
    isExpanded.value = !isExpanded.value;
  };
</script>

<style lang="scss" scoped>
  .tree-item {
    width: 100%;
  }

  .tree-item-content {
    min-height: 48px;
    padding: space(1) space(3);
    border: 1px solid var(--palette-border-10);
    border-radius: $control-radius;
    background-color: var(--palette-surface);
    @include flex($align: center);
    gap: space(3);

    &:hover {
      background-color: var(--palette-container-background);
    }
  }

  .expand-btn {
    @include inline-button;
    color: var(--palette-text-on-main-40);
    transition: transform 0.1s ease-in-out;

    &.expanded {
      transform: rotate(-90deg);
    }
  }

  .expand-placeholder {
    flex-shrink: 0;
    width: $inline-control-size;
    height: $inline-control-size;
  }

  .category-info {
    flex: 1;
    min-width: 0;
    @include row(3);
    row-gap: space(1);
  }

  .category-title {
    @include typography(body-medium);
    font-weight: 700;
    color: var(--palette-text-on-main-10);
  }

  .category-subtitle {
    @include typography(body-medium);
    color: var(--palette-text-on-main-40);
  }

  .category-slug {
    @include badge;
    font-family: monospace;
  }

  .badge-type {
    @include badge;

    &--parent {
      @include badge-tone(primary);
    }

    &--final {
      @include badge-tone(success);
    }

    &--display {
      @include badge-tone(warning);
    }
  }

  .badge-inactive {
    @include badge(error);
  }

  .actions {
    flex-shrink: 0;
    @include flex($align: center);
  }

  .action-btn {
    @include flex($align: center, $justify: center);
  }

  // The icon itself is the click target: a full-size control with an 18px glyph
  .btn-icon {
    width: $control-height;
    height: $control-height;
    padding: 11px;
    border-radius: $control-radius;
    color: var(--palette-text-on-main-40);
    cursor: pointer;

    &:hover {
      color: var(--palette-primary);
      background-color: var(--palette-surface-variant);
    }

    &.delete:hover {
      color: var(--palette-error);
      background-color: var(--palette-error-container);
    }
  }

  .tree-children {
    margin-top: space(2);
    margin-inline-start: space(6);
    padding-inline-start: space(4);
    border-inline-start: 1px solid var(--palette-border-20);
    @include stack(2);
  }
</style>
