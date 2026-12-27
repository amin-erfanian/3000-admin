<template>
  <div class="final-category-picker">
    <div v-if="selected.length" class="final-category-picker__chips">
      <span
        v-for="category in selected"
        :key="category.id"
        class="final-category-picker__chip"
      >
        {{ category.label }}
        <button
          type="button"
          class="final-category-picker__chip-remove"
          aria-label="حذف دسته‌بندی"
          @click="toggle(category.id)"
        >
          ×
        </button>
      </span>
    </div>
    <span v-else class="final-category-picker__hint">
      هیچ دسته‌بندی‌ای انتخاب نشده است.
    </span>

    <input
      v-model="search"
      type="text"
      class="final-category-picker__search"
      placeholder="جستجوی دسته‌بندی نهایی..."
    />
    <div class="final-category-picker__list">
      <span v-if="loading" class="final-category-picker__hint">
        در حال بارگذاری دسته‌بندی‌ها...
      </span>
      <label
        v-for="category in filtered"
        v-else
        :key="category.id"
        class="final-category-picker__option"
      >
        <input
          type="checkbox"
          :checked="modelValue.includes(category.id)"
          @change="toggle(category.id)"
        />
        {{ category.label }}
      </label>
      <span
        v-if="!loading && !filtered.length"
        class="final-category-picker__hint"
      >
        دسته‌بندی‌ای پیدا نشد.
      </span>
    </div>
  </div>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { usePromise } from '@/composables';
  import { getCategoryTree } from '@/services/category.service';

  // Checkbox list of final categories, labelled with their path, with a search box
  const props = defineProps({
    // Selected category ids
    modelValue: { type: Array, default: () => [] },
    // { [category id]: title } for selected categories the tree may not have (inactive ones)
    knownLabels: { type: Object, default: () => ({}) },
  });

  const emit = defineEmits(['update:modelValue']);

  const {
    data: tree,
    loading,
    execute: loadTree,
  } = usePromise(getCategoryTree);
  loadTree();

  const search = ref('');

  // Categories saved before `type` existed have none; a leaf of them counts as final
  const categories = computed(() => {
    const result = [];
    const walk = (nodes, path) => {
      for (const node of nodes ?? []) {
        if (node.type === 'final' || (!node.type && !node.children?.length)) {
          result.push({
            id: node._id,
            label: [...path, node.titleFa].join(' › '),
          });
        }
        walk(node.children, [...path, node.titleFa]);
      }
    };
    walk(tree.value, []);
    return result;
  });

  const selected = computed(() =>
    props.modelValue.map((id) => ({
      id,
      label:
        categories.value.find((category) => category.id === id)?.label ||
        props.knownLabels[id] ||
        id,
    })),
  );

  const filtered = computed(() => {
    const keyword = search.value.trim();
    return keyword
      ? categories.value.filter((category) => category.label.includes(keyword))
      : categories.value;
  });

  const toggle = (id) =>
    emit(
      'update:modelValue',
      props.modelValue.includes(id)
        ? props.modelValue.filter((item) => item !== id)
        : [...props.modelValue, id],
    );
</script>

<style lang="scss" scoped>
  .final-category-picker {
    width: 100%;
    @include stack(2);

    &__chips {
      @include row(2);
    }

    &__chip {
      @include badge(primary);
      padding-inline-end: 0;
    }

    &__chip-remove {
      @include inline-button;
    }

    &__search {
      @include field;
    }

    &__list {
      max-height: 220px;
      padding: space(3);
      overflow-y: auto;
      border: 1px solid var(--palette-border-20);
      border-radius: $control-radius;
      @include stack(2);
    }

    &__option {
      @include checkbox-label;
    }

    &__hint {
      @include typography(body-small);
      color: var(--palette-text-on-main-40);
    }
  }
</style>
