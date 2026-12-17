<template>
  <div class="public-id-picker">
    <div v-if="modelValue.length" class="public-id-picker__selected">
      <div
        v-for="publicId in modelValue"
        :key="publicId.id"
        class="public-id-picker__row"
      >
        <bdi class="public-id-picker__mono">{{ publicId.id }}</bdi>
        <span
          class="public-id-picker__description"
          :title="publicId.description"
        >
          {{ publicId.description || '—' }}
        </span>
        <span v-if="publicId.type" class="public-id-picker__type">
          {{ PUBLIC_ID_TYPE[publicId.type] }}
        </span>
        <span v-if="publicId.isActive === false" class="public-id-picker__type">
          غیرفعال
        </span>
        <button
          type="button"
          class="public-id-picker__remove"
          aria-label="حذف شناسه"
          @click="remove(publicId)"
        >
          ×
        </button>
      </div>
    </div>
    <span v-else-if="!loading" class="public-id-picker__hint">
      شناسه‌ای انتخاب نشده است.
    </span>
    <span v-if="loading" class="public-id-picker__hint">
      در حال بارگذاری شناسه‌ها...
    </span>

    <div class="public-id-picker__search">
      <input
        v-model="query"
        type="text"
        placeholder="جستجوی شناسه عمومی با شناسه یا توضیحات..."
      />
      <div v-if="query.trim()" class="public-id-picker__results">
        <span v-if="searching" class="public-id-picker__hint">
          در حال جستجو...
        </span>
        <template v-else>
          <button
            v-for="publicId in results"
            :key="publicId.id"
            type="button"
            class="public-id-picker__result"
            :disabled="isSelected(publicId)"
            @click="add(publicId)"
          >
            <bdi class="public-id-picker__mono">{{ publicId.id }}</bdi>
            <span class="public-id-picker__description">
              {{ publicId.description }}
            </span>
            <span class="public-id-picker__type">
              {{ PUBLIC_ID_TYPE[publicId.type] }}
            </span>
            <span v-if="!publicId.isActive" class="public-id-picker__type">
              غیرفعال
            </span>
          </button>
          <span v-if="!results.length" class="public-id-picker__hint">
            شناسه‌ای یافت نشد؛ شناسه‌ها را در صفحه
            <router-link to="/public-ids" target="_blank">
              شناسه‌های عمومی
            </router-link>
            ثبت کنید.
          </span>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, onBeforeUnmount, ref, watch } from 'vue';
  import { usePromise } from '@/composables';
  import { getPublicIds } from '@/services/public-id.service';
  import { PUBLIC_ID_TYPE } from '@/constants/public-id.constants';
  import { SEARCH_DEBOUNCE_MS } from '@/constants/search.constants';

  // Picks registered public IDs (شناسه عمومی) by searching them
  const props = defineProps({
    // Selected public IDs: [{ id, description, type, isActive }]
    modelValue: { type: Array, default: () => [] },
    // The selected list is still loading
    loading: { type: Boolean, default: false },
  });

  const emit = defineEmits(['update:modelValue']);

  const query = ref('');
  const {
    data: page,
    loading: searching,
    execute: search,
  } = usePromise(getPublicIds);
  const results = computed(() => page.value?.items ?? []);

  let timer = null;
  watch(query, (value) => {
    clearTimeout(timer);
    if (!value.trim()) return;
    timer = setTimeout(
      () => search({ search: value.trim(), limit: 20 }),
      SEARCH_DEBOUNCE_MS,
    );
  });
  onBeforeUnmount(() => clearTimeout(timer));

  const isSelected = (publicId) =>
    props.modelValue.some((item) => item.id === publicId.id);

  const add = (publicId) => {
    if (isSelected(publicId)) return;
    const { id, description, type, isActive } = publicId;
    emit('update:modelValue', [
      ...props.modelValue,
      { id, description, type, isActive },
    ]);
  };

  const remove = (publicId) =>
    emit(
      'update:modelValue',
      props.modelValue.filter((item) => item.id !== publicId.id),
    );
</script>

<style lang="scss" scoped>
  .public-id-picker {
    @include flex(column);
    gap: space(2);

    &__chips {
      @include flex($align: center, $wrap: wrap);
      gap: space(1);
    }

    &__selected {
      max-height: 240px;
      overflow-y: auto;
      border: 1px solid rgba(var(--palette-primary-rgb), 0.25);
      border-radius: $radius-1x;
      background: rgba(var(--palette-primary-rgb), 0.04);
    }

    &__row {
      @include flex($align: center);
      gap: space(2);
      padding: space(1.5) space(2);
      @include typography(body-small);
      color: var(--palette-text-on-main-10);

      &:not(:last-child) {
        border-bottom: 1px solid var(--palette-border-10);
      }
    }

    &__mono {
      font-family: monospace;
    }

    &__type {
      padding: 0 space(1);
      border-radius: 6px;
      background: var(--palette-surface-variant, #f3f4f6);
      color: var(--palette-text-on-main-30);
      font-size: 11px;
      white-space: nowrap;
    }

    &__remove {
      flex-shrink: 0;
      padding: 0 space(1);
      border: none;
      background: none;
      color: var(--palette-text-on-main-30);
      cursor: pointer;
      font-size: 16px;
      line-height: 1;

      &:hover {
        color: var(--palette-error);
      }
    }

    &__search {
      @include flex(column);
      gap: space(1);

      input {
        width: 100%;
        min-height: 36px;
        padding: 0 space(2);
        border: 1px solid var(--palette-border-20);
        border-radius: $radius-1x;
        background: transparent;
        @include typography(body-small);

        &:focus {
          outline: none;
          border-color: var(--palette-primary);
        }
      }
    }

    &__results {
      max-height: 220px;
      overflow-y: auto;
      padding: space(1);
      border: 1px solid var(--palette-border-10);
      border-radius: $radius-1x;
      @include flex(column);
    }

    &__result {
      @include flex($align: center);
      gap: space(2);
      padding: space(2);
      border: none;
      border-radius: $radius-1x;
      background: transparent;
      text-align: start;
      cursor: pointer;
      @include typography(body-small);
      color: var(--palette-text-on-main-20);

      &:hover:not(:disabled) {
        background: rgba(var(--palette-primary-rgb), 0.08);
      }

      &:disabled {
        opacity: 0.45;
        cursor: default;
      }
    }

    &__description {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &__hint {
      @include typography(body-small);
      color: var(--palette-text-on-main-40);
    }
  }
</style>
