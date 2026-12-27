<template>
  <div class="filter">
    <div
      class="filter__icon-wrapper"
      :class="{ 'filter__icon-wrapper--active': hasActiveFilters }"
    >
      <BaseIcon iconName="filter" />
      <span>فیلترها</span>
    </div>

    <div class="filter__items">
      <template v-for="group in groups" :key="group.id">
        <!-- Toggles sharing a key pick one value, so they sit together as a segmented control -->
        <div v-if="group.toggles" class="filter__segment" role="group">
          <button
            v-for="item in group.toggles"
            :key="item.value"
            type="button"
            class="filter__toggle"
            :class="{
              'filter__toggle--active': localFilter[item.key] === item.value,
            }"
            :aria-pressed="localFilter[item.key] === item.value"
            @click="toggleFilter(item)"
          >
            {{ item.label }}
          </button>
        </div>
        <BaseTextInput
          v-else
          class="filter__text"
          :name="`filter-${group.item.key}`"
          :placeholder="group.item.label"
          v-model="localFilter[group.item.key]"
          type="text"
          variant="outlined"
        />
      </template>
    </div>

    <div class="filter__actions">
      <BaseButton size="small" variant="outlined" @click="clearFilters"
        >پاک کردن فیلترها</BaseButton
      >
      <BaseButton size="small" variant="filled" @click="applyFilters"
        >جستجو</BaseButton
      >
    </div>
  </div>
</template>

<script setup>
  import { useRouter, useRoute } from 'vue-router';
  import { reactive, computed } from 'vue';
  import { useDebouncedSearch } from '@/composables';
  import BaseIcon from '../common/base/base-icon.vue';
  import BaseTextInput from '../common/base/base-text-input.vue';
  import BaseButton from '../common/base/base-button.vue';

  const props = defineProps({
    filterItems: { type: Array, default: () => [] },
  });

  const emit = defineEmits(['search']);

  const router = useRouter();
  const route = useRoute();

  // Consecutive toggles with the same key form one group; every text filter stands alone
  const groups = computed(() =>
    props.filterItems.reduce((result, item, index) => {
      const last = result[result.length - 1];
      if (item.type === 'toggle' && last?.toggles && last.key === item.key) {
        last.toggles.push(item);
      } else if (item.type === 'toggle') {
        result.push({ id: index, key: item.key, toggles: [item] });
      } else {
        result.push({ id: index, item });
      }
      return result;
    }, []),
  );

  const localFilter = reactive(
    Object.fromEntries(
      props.filterItems.map(({ key }) => [key, route.query[key] ?? '']),
    ),
  );

  function applyFilters() {
    cancelTextSearch();
    const query = { ...route.query };
    delete query.page;
    props.filterItems.forEach(({ key }) => {
      if (localFilter[key]) query[key] = localFilter[key];
      else delete query[key];
    });
    router.replace({ query });
    emit('search', { ...query });
  }

  // Text filters search as the admin types; toggles and the search button apply right away
  const textKeys = props.filterItems
    .filter(({ type }) => type !== 'toggle')
    .map(({ key }) => key);

  function applyTextFilters() {
    // Nothing changed (e.g. text typed and deleted again): keep the current page
    const isUnchanged = textKeys.every(
      (key) => (localFilter[key] || undefined) === route.query[key],
    );
    if (!isUnchanged) applyFilters();
  }

  const { cancel: cancelTextSearch } = useDebouncedSearch(
    () => textKeys.map((key) => localFilter[key]),
    applyTextFilters,
  );

  function toggleFilter({ key, value }) {
    localFilter[key] = localFilter[key] === value ? '' : value;
    applyFilters();
  }

  function clearFilters() {
    cancelTextSearch();
    const query = { ...route.query };
    delete query.page;
    props.filterItems.forEach(({ key }) => {
      localFilter[key] = '';
      delete query[key];
    });
    router.replace({ query });
    emit('search', { ...query });
  }

  const hasActiveFilters = computed(() =>
    props.filterItems.some(({ key }) => !!route.query[key]),
  );
</script>

<style lang="scss" scoped>
  // One horizontal row: label, filters, actions. Wraps only when the page is too narrow.
  .filter {
    @include card;
    @include row(3);
    padding: space(4);

    &__icon-wrapper {
      flex-shrink: 0;
      height: $control-height;
      @include flex($align: center);
      gap: space(2);
      @include typography(body-medium);
      color: var(--palette-text-on-main-20);

      &--active {
        color: var(--palette-primary);
      }
    }

    &__items {
      flex: 1 1 0;
      min-width: min(100%, 480px);
      @include row(3);
    }

    &__text {
      flex: 1 1 160px;
      width: auto;
      max-width: 240px;
    }

    // Joined buttons with one outline, the same height as the inputs next to them
    &__segment {
      flex-shrink: 0;
      height: $control-height;
      @include flex($align: stretch);
      border: 1px solid var(--palette-border-20);
      border-radius: $control-radius;
      background-color: var(--palette-surface);
      overflow: hidden;
    }

    &__toggle {
      padding: 0 $control-padding;
      border: none;
      background-color: transparent;
      @include typography(body-medium);
      color: var(--palette-text-on-main-20);
      white-space: nowrap;
      cursor: pointer;
      transition: background-color 0.15s ease;

      & + & {
        border-inline-start: 1px solid var(--palette-border-20);
      }

      &:hover:not(.filter__toggle--active) {
        background-color: var(--palette-surface-variant);
      }

      &--active {
        background-color: var(--palette-primary);
        color: #ffffff;
      }
    }

    &__actions {
      flex-shrink: 0;
      @include flex($align: center);
      gap: space(2);
      margin-inline-start: auto;
    }
  }
</style>
