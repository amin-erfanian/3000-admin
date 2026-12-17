<template>
  <div class="public-ids">
    <div class="public-ids__heading heading">
      <div class="heading__headline">شناسه‌های عمومی</div>
      <div class="heading__border"></div>
      <div class="heading__text">
        شناسه‌های عمومی مالیاتی و دسته‌بندی‌هایی که فروشنده در آنها می‌تواند از
        هر شناسه استفاده کند
      </div>
    </div>

    <div class="public-ids__toolbar">
      <div class="public-ids__search">
        <Search
          v-model="searchQuery"
          placeholder="جستجو در شناسه یا توضیحات"
          @keyup.enter="applySearch"
        />
      </div>
      <div class="public-ids__toggles">
        <button
          v-for="option in TYPE_FILTERS"
          :key="option.value ?? 'all'"
          type="button"
          class="public-ids__toggle"
          :class="{ 'public-ids__toggle--active': type === option.value }"
          @click="updateQuery({ type: option.value, page: undefined })"
        >
          {{ option.label }}
        </button>
      </div>
      <div class="public-ids__toggles">
        <button
          v-for="option in STATUS_FILTERS"
          :key="option.value ?? 'all'"
          type="button"
          class="public-ids__toggle"
          :class="{ 'public-ids__toggle--active': status === option.value }"
          @click="updateQuery({ status: option.value, page: undefined })"
        >
          {{ option.label }}
        </button>
      </div>
      <BaseButton variant="outlined" size="small" @click="isImportOpen = true">
        ورود از اکسل
      </BaseButton>
      <BaseButton variant="filled" size="small" @click="openForm(null)">
        افزودن شناسه
      </BaseButton>
    </div>

    <div class="public-ids__table-wrapper">
      <table class="public-ids__table">
        <thead>
          <tr>
            <th>ردیف</th>
            <th>شناسه</th>
            <th>توضیحات</th>
            <th>نوع</th>
            <th>مالیات</th>
            <th>دسته‌بندی‌ها</th>
            <th>وضعیت</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="8" class="public-ids__cell-empty">
              در حال بارگذاری...
            </td>
          </tr>
          <tr v-else-if="!items.length">
            <td colspan="8" class="public-ids__cell-empty">
              شناسه‌ای برای نمایش وجود ندارد.
            </td>
          </tr>
          <template v-else>
            <tr
              v-for="(item, index) in items"
              :key="item._id"
              :class="{ 'public-ids__row--off': !item.isActive }"
            >
              <td class="public-ids__muted">{{ rowNumber(index) }}</td>
              <td class="public-ids__mono">{{ item.id }}</td>
              <td class="public-ids__description">{{ item.description }}</td>
              <td>{{ PUBLIC_ID_TYPE[item.type] ?? item.type }}</td>
              <td>
                <span
                  class="public-ids__tax"
                  :class="{ 'public-ids__tax--exempt': !item.taxable }"
                >
                  {{ taxLabel(item) }}
                </span>
              </td>
              <td class="public-ids__categories">
                <template v-if="item.categories.length">
                  <span
                    v-for="category in item.categories.slice(0, 2)"
                    :key="category._id"
                    class="public-ids__chip"
                  >
                    {{ category.titleFa }}
                  </span>
                  <span
                    v-if="item.categories.length > 2"
                    class="public-ids__muted"
                    :title="
                      item.categories
                        .slice(2)
                        .map((category) => category.titleFa)
                        .join('، ')
                    "
                  >
                    و {{ item.categories.length - 2 }} دسته دیگر
                  </span>
                </template>
                <span v-else class="public-ids__muted">—</span>
              </td>
              <td>
                <span
                  class="public-ids__status"
                  :class="{ 'public-ids__status--off': !item.isActive }"
                >
                  {{ item.isActive ? 'فعال' : 'غیرفعال' }}
                </span>
              </td>
              <td class="public-ids__actions">
                <button
                  type="button"
                  class="public-ids__icon-button"
                  title="ویرایش"
                  @click="openForm(item)"
                >
                  <BaseIcon iconName="edit" />
                </button>
                <button
                  type="button"
                  class="public-ids__icon-button public-ids__icon-button--danger"
                  title="حذف"
                  @click="toDelete = item"
                >
                  <BaseIcon iconName="trash-bin" />
                </button>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <div v-if="pager && pager.total_pages > 1" class="public-ids__pagination">
      <BasePagination
        :current-page="pager.page"
        :total-pages="pager.total_pages"
        @change="(page) => updateQuery({ page: String(page) })"
      />
    </div>

    <PublicIdFormModal
      v-model="isFormOpen"
      :public-id="editing"
      @saved="load"
    />

    <PublicIdImportModal v-model="isImportOpen" @imported="load" />

    <ConfirmationModal
      :model-value="!!toDelete"
      width="440px"
      :title="`آیا از حذف شناسه «${toDelete?.id || ''}» مطمئن هستید؟`"
      hint="شناسه از همه دسته‌بندی‌ها برداشته می‌شود و فروشنده دیگر نمی‌تواند آن را انتخاب کند. کالاهایی که آن را انتخاب کرده‌اند شناسه را نگه می‌دارند. برای کنار گذاشتن موقت، شناسه را غیرفعال کنید."
      confirm-text="حذف شناسه"
      cancel-text="انصراف"
      variant="danger"
      :submit-loading="deleting"
      @update:model-value="(open) => !open && (toDelete = null)"
      @confirm="confirmDelete"
      @cancel="toDelete = null"
    />
  </div>
</template>

<script setup>
  import { computed, onBeforeUnmount, ref, watch } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import { toast } from 'vue3-toastify';

  import BaseButton from '@/components/common/base/base-button.vue';
  import BaseIcon from '@/components/common/base/base-icon.vue';
  import BasePagination from '@/components/common/base/base-pagination.vue';
  import ConfirmationModal from '@/components/general/confirmation-modal.vue';
  import Search from '@/components/general/search.vue';
  import PublicIdFormModal from './PublicIdFormModal.vue';
  import PublicIdImportModal from './PublicIdImportModal.vue';

  import { usePromise } from '@/composables';
  import { getPublicIds, deletePublicId } from '@/services/public-id.service';
  import { PUBLIC_ID_TYPE, taxLabel } from '@/constants/public-id.constants';
  import { SEARCH_DEBOUNCE_MS } from '@/constants/search.constants';

  const PAGE_SIZE = 50;

  // `value` is the query param
  const TYPE_FILTERS = [
    { label: 'همه انواع', value: undefined },
    ...Object.entries(PUBLIC_ID_TYPE).map(([value, label]) => ({
      label,
      value,
    })),
  ];
  const STATUS_FILTERS = [
    { label: 'همه', value: undefined },
    { label: 'فعال', value: 'active' },
    { label: 'غیرفعال', value: 'inactive' },
  ];

  const route = useRoute();
  const router = useRouter();

  const { data, loading, execute } = usePromise(getPublicIds);
  const {
    loading: deleting,
    isRejected: deleteFailed,
    execute: remove,
  } = usePromise(deletePublicId);

  const type = computed(() => route.query.type);
  const status = computed(() => route.query.status);
  const page = computed(() => Number(route.query.page) || 1);

  const items = computed(() => data.value?.items ?? []);
  const pager = computed(() => data.value?.pager ?? null);

  const rowNumber = (index) => (page.value - 1) * PAGE_SIZE + index + 1;

  const load = () =>
    execute({
      page: page.value,
      limit: PAGE_SIZE,
      search: route.query.search || undefined,
      type: type.value,
      isActive:
        status.value === 'active'
          ? 'true'
          : status.value === 'inactive'
          ? 'false'
          : undefined,
    });

  watch(() => route.query, load, { immediate: true });

  const updateQuery = (changes) =>
    router.replace({ query: { ...route.query, ...changes } });

  // Search: pushed into the URL after a pause; the watcher above fetches
  const searchQuery = ref(route.query.search ?? '');
  let searchTimer = null;

  function applySearch() {
    clearTimeout(searchTimer);
    const search = searchQuery.value?.trim() || undefined;
    if (search === route.query.search) return;
    updateQuery({ search, page: undefined });
  }

  watch(searchQuery, () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS);
  });

  onBeforeUnmount(() => clearTimeout(searchTimer));

  // Modals
  const isFormOpen = ref(false);
  const editing = ref(null);
  const isImportOpen = ref(false);
  const toDelete = ref(null);

  const openForm = (item) => {
    editing.value = item;
    isFormOpen.value = true;
  };

  async function confirmDelete() {
    const item = toDelete.value;
    if (!item) return;
    await remove(item._id);
    if (deleteFailed.value) return;

    toast.success('شناسه عمومی حذف شد');
    toDelete.value = null;
    await load();
  }
</script>

<style lang="scss" scoped>
  .public-ids {
    width: 100%;
    @include flex(column);
    gap: space(6);

    .heading {
      @include flex($align: center);
      gap: space(2);

      &__headline {
        @include typography(label-medium);
        font-weight: 900;
        color: var(--palette-text-on-main-10);
      }

      &__border {
        width: 2px;
        height: 20px;
        background-color: var(--palette-text-on-main-10);
        border-radius: 4px;
      }

      &__text {
        @include typography(body-small);
        color: var(--palette-text-on-main-30);
      }
    }

    &__toolbar {
      @include flex($align: center, $wrap: wrap);
      gap: space(3);
    }

    &__search {
      flex: 1 1 280px;
    }

    &__toggles {
      @include flex($align: center);
      gap: space(1);
    }

    // matches the `small` outlined BaseTextInput
    &__toggle {
      box-sizing: border-box;
      min-height: 40px;
      padding: space(1) space(3);
      border: 1px solid var(--palette-border-20);
      border-radius: $radius-2x;
      background-color: transparent;
      color: var(--palette-text-on-main-20);
      @include typography(body-medium);
      white-space: nowrap;
      cursor: pointer;
      transition: all 0.2s ease;

      &--active {
        background-color: var(--palette-primary);
        border-color: var(--palette-primary);
        color: #fafafa;
      }
    }

    &__table-wrapper {
      width: 100%;
      overflow-x: auto;
      border: 1px solid var(--palette-border-10);
      border-radius: $radius-2x;
    }

    &__table {
      width: 100%;
      border-collapse: collapse;
      @include typography(body-small);

      th,
      td {
        padding: space(2) space(3);
        text-align: start;
        border-bottom: 1px solid var(--palette-border-10);
        white-space: nowrap;
      }

      th {
        background: var(--palette-surface-variant, #f9fafb);
        color: var(--palette-text-on-main-30);
        font-weight: 600;
      }

      tbody tr:last-child td {
        border-bottom: none;
      }
    }

    &__cell-empty {
      padding: space(6) !important;
      text-align: center !important;
      color: var(--palette-text-on-main-40);
    }

    &__row--off td {
      color: var(--palette-text-on-main-40);
    }

    &__mono {
      font-family: monospace;
      font-size: 13px;
      direction: ltr;
      unicode-bidi: isolate;
    }

    &__description {
      max-width: 320px;
      white-space: normal !important;
    }

    &__muted {
      @include typography(body-small);
      color: var(--palette-text-on-main-30);
    }

    &__tax {
      padding: 2px space(2);
      border-radius: 10px;
      background: #fff7ed;
      color: #9a3412;

      &--exempt {
        background: #eff6ff;
        color: #1e40af;
      }
    }

    &__categories {
      white-space: normal !important;
    }

    &__chip {
      display: inline-block;
      margin: 1px;
      padding: 2px space(2);
      border-radius: 10px;
      background: rgba(var(--palette-primary-rgb), 0.12);
      color: var(--palette-primary);
    }

    &__status {
      padding: 2px space(2);
      border-radius: 10px;
      background: #dcfce7;
      color: #166534;

      &--off {
        background: #f3f4f6;
        color: #6b7280;
      }
    }

    &__actions {
      @include flex($align: center);
      gap: space(1);
    }

    &__icon-button {
      @include flex($align: center, $justify: center);
      width: 28px;
      height: 28px;
      border: none;
      border-radius: $radius-2x;
      background: transparent;
      color: var(--palette-text-on-main-30);
      font-size: 16px;
      cursor: pointer;

      &:hover {
        background: var(--palette-surface-variant, #f3f4f6);
        color: var(--palette-primary);
      }

      &--danger:hover {
        color: var(--palette-error);
      }
    }

    &__pagination {
      @include flex($align: center, $justify: center);
    }
  }
</style>
