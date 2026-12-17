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
    margin-bottom: 4px;
  }

  .tree-item-content {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    background: #f9fafb;
    border: 1px solid #e5e7eb;
    border-radius: 6px;
  }

  .expand-btn {
    cursor: pointer;
    @include flex($align: center, $justify: center);
    color: #6b7280;
    width: 20px;
    height: 20px;
    transition: transform ease-in-out 100ms;
  }

  .expand-btn.expanded {
    transform: rotate(-90deg);
  }

  .expand-placeholder {
    width: 20px;
    height: 20px;
  }

  .category-info {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  .category-title {
    font-weight: 500;
    color: #111827;
  }

  .category-subtitle {
    color: #6b7280;
    font-size: 14px;
  }

  .category-slug {
    font-family: monospace;
    font-size: 13px;
    color: #6b7280;
    background: #e5e7eb;
    padding: 2px 8px;
    border-radius: 4px;
  }

  .badge-type {
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 4px;
    font-weight: 500;

    &--parent {
      background: #e0e7ff;
      color: #3730a3;
    }

    &--final {
      background: #dcfce7;
      color: #166534;
    }

    &--display {
      background: #fef3c7;
      color: #92400e;
    }

    &--collection {
      background: #f3e8ff;
      color: #6b21a8;
    }
  }

  .badge-inactive {
    font-size: 12px;
    padding: 2px 8px;
    background: #fee2e2;
    color: #991b1b;
    border-radius: 4px;
    font-weight: 500;
  }

  .actions {
    @include flex($align: center);
    gap: space(3);
  }

  .action-btn {
    @include flex($align: center, $justify: center);
  }

  .btn-icon {
    cursor: pointer;
    width: 18px;
    height: 18px;

    &.add {
      color: var(--palette-text-on-main-40);
    }

    &.attributes {
      color: var(--palette-primary);
    }

    &.edit {
      color: var(--palette-primary);
    }

    &.delete {
      color: var(--palette-error);
    }
  }

  .tree-children {
    margin-top: 4px;
    margin-right: 32px;
    padding-right: 16px;
    border-right: 2px solid #e5e7eb;
  }
</style>
