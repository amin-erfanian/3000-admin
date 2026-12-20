<template>
  <div class="info-banks">
    <!-- Bank list, next to the navigation sidebar -->
    <aside class="info-banks__sidebar">
      <div class="info-banks__sidebar-head">
        <span class="info-banks__sidebar-title">
          بانک‌ها
          <span class="info-banks__count">{{ bankList.length }}</span>
        </span>
        <BaseButton
          variant="outlined"
          size="small"
          @click="openBankModal(null)"
        >
          افزودن بانک
        </BaseButton>
      </div>

      <div class="info-banks__sidebar-search">
        <BaseTextInput
          v-model="bankQuery"
          name="bankSearch"
          variant="outlined"
          prependIcon="search"
          placeholder="جستجوی نام یا کلید بانک"
        />
      </div>

      <div class="info-banks__bank-list">
        <template v-if="banksLoading && !banks">
          <BaseSkeleton
            v-for="index in 6"
            :key="`bank-skeleton-${index}`"
            width="100%"
            height="52px"
            radius="8px"
          />
        </template>
        <button
          v-for="bank in filteredBanks"
          :key="bank._id"
          type="button"
          class="info-banks__bank"
          :class="{
            'info-banks__bank--active': bank._id === selectedBank?._id,
          }"
          @click="selectBank(bank)"
        >
          <span class="info-banks__bank-name">
            <span>{{ bank.title }}</span>
            <span class="info-banks__mono">{{ bank.key }}</span>
          </span>
          <span class="info-banks__count">{{ bank.itemCount }}</span>
        </button>
        <p
          v-if="banks && bankList.length && !filteredBanks.length"
          class="info-banks__cell-empty"
        >
          بانکی یافت نشد
        </p>
        <p
          v-if="!banksLoading && banks && !bankList.length"
          class="info-banks__cell-empty"
        >
          هنوز بانک اطلاعاتی ثبت نشده است.
        </p>
      </div>
    </aside>

    <div class="info-banks__panel">
      <div class="info-banks__heading heading">
        <div class="heading__headline">بانک اطلاعات</div>
        <div class="heading__border"></div>
        <div class="heading__text">
          فهرست‌های مرجعی که ویژگی‌های انتخابی گزینه‌هایشان را از آنها می‌گیرند
        </div>
      </div>

      <template v-if="selectedBank">
        <div class="info-banks__bank-info">
          <div class="info-banks__bank-text">
            <div class="info-banks__bank-title">
              {{ selectedBank.title }}
              <span class="info-banks__mono">{{ selectedBank.key }}</span>
            </div>
            <p v-if="selectedBank.description" class="info-banks__muted">
              {{ selectedBank.description }}
            </p>
            <p class="info-banks__muted">
              {{ selectedBank.activeItemCount }} مورد فعال از
              {{ selectedBank.itemCount }} مورد
            </p>
            <div class="info-banks__attributes">
              <span class="info-banks__muted">منبع گزینه‌های:</span>
              <template v-if="selectedBank.attributes.length">
                <span
                  v-for="attribute in selectedBank.attributes"
                  :key="attribute._id"
                  class="info-banks__chip"
                  :title="attribute.key"
                >
                  {{ attribute.label }}
                </span>
              </template>
              <span v-else class="info-banks__muted">
                هیچ ویژگی‌ای (از فرم ویژگی در صفحه دسته‌بندی‌ها متصل کنید)
              </span>
            </div>
          </div>
          <div class="info-banks__bank-actions">
            <BaseButton
              variant="outlined"
              size="small"
              @click="openBankModal(selectedBank)"
            >
              ویرایش بانک
            </BaseButton>
            <BaseButton
              variant="outlined"
              size="small"
              class="info-banks__danger"
              @click="bankToDelete = selectedBank"
            >
              حذف بانک
            </BaseButton>
          </div>
        </div>

        <div class="info-banks__toolbar">
          <div class="info-banks__search">
            <Search
              v-model="searchQuery"
              placeholder="جستجو در کد، عنوان و فیلدها"
              @keyup.enter="applySearch"
            />
          </div>
          <div class="info-banks__statuses">
            <button
              v-for="option in STATUS_OPTIONS"
              :key="option.value ?? 'all'"
              type="button"
              class="info-banks__toggle"
              :class="{
                'info-banks__toggle--active': status === option.value,
              }"
              @click="setStatus(option.value)"
            >
              {{ option.label }}
            </button>
          </div>
          <BaseButton
            variant="filled"
            size="small"
            @click="openItemModal(null)"
          >
            افزودن مورد
          </BaseButton>
        </div>

        <div class="info-banks__table-wrapper">
          <table class="info-banks__table">
            <thead>
              <tr>
                <th>ردیف</th>
                <th>کد</th>
                <th>عنوان</th>
                <th v-for="field in selectedBank.fields" :key="field.key">
                  {{ field.label }}
                </th>
                <th>وضعیت</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="itemsLoading">
                <td :colspan="columnCount" class="info-banks__cell-empty">
                  در حال بارگذاری...
                </td>
              </tr>
              <tr v-else-if="!items.length">
                <td :colspan="columnCount" class="info-banks__cell-empty">
                  موردی برای نمایش وجود ندارد.
                </td>
              </tr>
              <template v-else>
                <tr
                  v-for="(item, index) in items"
                  :key="item._id"
                  :class="{ 'info-banks__row--off': !item.isActive }"
                >
                  <td class="info-banks__muted">{{ rowNumber(index) }}</td>
                  <td class="info-banks__mono">{{ item.code }}</td>
                  <td class="info-banks__title-cell">{{ item.title }}</td>
                  <td v-for="field in selectedBank.fields" :key="field.key">
                    <a
                      v-if="isLink(item.data?.[field.key])"
                      :href="item.data[field.key]"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="info-banks__link"
                      dir="ltr"
                    >
                      {{ hostOf(item.data[field.key]) }}
                    </a>
                    <template v-else>{{
                      fieldText(item.data?.[field.key])
                    }}</template>
                  </td>
                  <td>
                    <div
                      class="info-banks__status"
                      :class="{ 'info-banks__status--off': !item.isActive }"
                    >
                      <BaseToggle
                        type="checkbox"
                        :checked="item.isActive"
                        :disabled="togglingIds.has(item._id)"
                        @change="toggleItemStatus(item, $event)"
                      />
                      {{ item.isActive ? 'فعال' : 'غیرفعال' }}
                    </div>
                  </td>
                  <td class="info-banks__row-actions">
                    <button
                      type="button"
                      class="info-banks__icon-button"
                      title="ویرایش"
                      @click="openItemModal(item)"
                    >
                      <BaseIcon iconName="edit" />
                    </button>
                    <button
                      type="button"
                      class="info-banks__icon-button info-banks__icon-button--danger"
                      title="حذف"
                      @click="itemToDelete = item"
                    >
                      <BaseIcon iconName="trash-bin" />
                    </button>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>

        <div
          v-if="pager && pager.total_pages > 1"
          class="info-banks__pagination"
        >
          <BasePagination
            :current-page="pager.page"
            :total-pages="pager.total_pages"
            @change="goToPage"
          />
        </div>
      </template>
    </div>

    <BankFormModal
      v-model="isBankModalOpen"
      :bank="editingBank"
      @saved="handleBankSaved"
    />

    <ItemFormModal
      v-model="isItemModalOpen"
      :bank="selectedBank"
      :item="editingItem"
      @saved="refresh"
    />

    <ConfirmationModal
      :model-value="!!bankToDelete"
      width="440px"
      :title="`آیا از حذف بانک «${bankToDelete?.title || ''}» مطمئن هستید؟`"
      hint="بانک و همه موردهایش حذف می‌شوند و قابل بازگشت نیستند. بانکی که منبع گزینه‌های ویژگی‌ها باشد حذف نمی‌شود."
      confirm-text="حذف بانک"
      cancel-text="انصراف"
      variant="danger"
      :submit-loading="deletingBank"
      @update:model-value="(open) => !open && (bankToDelete = null)"
      @confirm="confirmDeleteBank"
      @cancel="bankToDelete = null"
    />

    <ConfirmationModal
      :model-value="!!itemToDelete"
      width="440px"
      :title="`آیا از حذف «${itemToDelete?.title || ''}» مطمئن هستید؟`"
      hint="این گزینه از ویژگی‌های متصل به بانک حذف می‌شود. کالاهایی که آن را انتخاب کرده‌اند مقدارشان را نگه می‌دارند تا ویرایش شوند. برای پنهان کردن موقت، مورد را غیرفعال کنید."
      confirm-text="حذف مورد"
      cancel-text="انصراف"
      variant="danger"
      :submit-loading="deletingItem"
      @update:model-value="(open) => !open && (itemToDelete = null)"
      @confirm="confirmDeleteItem"
      @cancel="itemToDelete = null"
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
  import BaseSkeleton from '@/components/common/base/base-skeleton.vue';
  import BaseTextInput from '@/components/common/base/base-text-input.vue';
  import BaseToggle from '@/components/common/base/base-toggle.vue';
  import ConfirmationModal from '@/components/general/confirmation-modal.vue';
  import Search from '@/components/general/search.vue';
  import BankFormModal from './BankFormModal.vue';
  import ItemFormModal from './ItemFormModal.vue';

  import { usePromise } from '@/composables';
  import {
    getInfoBanks,
    getInfoBankItems,
    deleteInfoBank,
    deleteInfoBankItem,
    updateInfoBankItem,
  } from '@/services/info-bank.service';
  import { SEARCH_DEBOUNCE_MS } from '@/constants/search.constants';

  const PAGE_SIZE = 50;

  // `value` is the `status` query param
  const STATUS_OPTIONS = [
    { label: 'همه', value: undefined },
    { label: 'فعال', value: 'active' },
    { label: 'غیرفعال', value: 'inactive' },
  ];

  const route = useRoute();
  const router = useRouter();

  const {
    data: banks,
    loading: banksLoading,
    execute: fetchBanks,
  } = usePromise(getInfoBanks);
  const {
    data: itemPage,
    loading: itemsLoading,
    execute: fetchItems,
  } = usePromise(getInfoBankItems);
  const {
    loading: deletingBank,
    isRejected: deleteBankFailed,
    execute: removeBank,
  } = usePromise(deleteInfoBank);
  const {
    loading: deletingItem,
    isRejected: deleteItemFailed,
    execute: removeItem,
  } = usePromise(deleteInfoBankItem);

  const bankList = computed(() => banks.value ?? []);

  // Sidebar search
  const bankQuery = ref('');

  // Arabic ي/ك typed for Persian ی/ک still match
  const normalize = (text) =>
    String(text ?? '')
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .toLowerCase()
      .trim();

  const filteredBanks = computed(() => {
    const needle = normalize(bankQuery.value);
    if (!needle) return bankList.value;
    return bankList.value.filter((bank) =>
      [bank.title, bank.key, bank.description].some((text) =>
        normalize(text).includes(needle),
      ),
    );
  });

  // The bank in the URL, else the first one
  const selectedBank = computed(
    () =>
      bankList.value.find((bank) => bank._id === route.query.bank) ??
      bankList.value[0] ??
      null,
  );

  const status = computed(() => route.query.status);
  const page = computed(() => Number(route.query.page) || 1);

  const items = computed(() => itemPage.value?.items ?? []);
  const pager = computed(() => itemPage.value?.pager ?? null);
  const columnCount = computed(
    () => (selectedBank.value?.fields.length ?? 0) + 5,
  );

  const rowNumber = (index) => (page.value - 1) * PAGE_SIZE + index + 1;

  const loadItems = () => {
    if (!selectedBank.value) return;
    const isActive =
      status.value === 'active'
        ? 'true'
        : status.value === 'inactive'
        ? 'false'
        : undefined;
    return fetchItems(selectedBank.value._id, {
      page: page.value,
      limit: PAGE_SIZE,
      search: route.query.search || undefined,
      isActive,
    });
  };

  // Counts and linked attributes come with the bank list, so both reload after a change
  const refresh = async () => {
    await Promise.all([fetchBanks(), loadItems()]);
  };

  fetchBanks();

  watch(
    () => [
      selectedBank.value?._id,
      route.query.search,
      status.value,
      page.value,
    ],
    loadItems,
  );

  const updateQuery = (changes) =>
    router.replace({ query: { ...route.query, ...changes } });

  const selectBank = (bank) => {
    searchQuery.value = '';
    updateQuery({
      bank: bank._id,
      search: undefined,
      status: undefined,
      page: undefined,
    });
  };

  const setStatus = (value) => updateQuery({ status: value, page: undefined });

  const goToPage = (value) => updateQuery({ page: String(value) });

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

  // Field values: lists joined, links shortened to their host
  const fieldText = (value) =>
    Array.isArray(value) ? value.join('، ') : value ?? '';
  const isLink = (value) =>
    typeof value === 'string' && /^https?:\/\//i.test(value);
  const hostOf = (value) => {
    try {
      return new URL(value).host;
    } catch {
      return value;
    }
  };

  // Modals
  const isBankModalOpen = ref(false);
  const editingBank = ref(null);
  const isItemModalOpen = ref(false);
  const editingItem = ref(null);
  const bankToDelete = ref(null);
  const itemToDelete = ref(null);

  const openBankModal = (bank) => {
    editingBank.value = bank;
    isBankModalOpen.value = true;
  };

  const openItemModal = (item) => {
    editingItem.value = item;
    isItemModalOpen.value = true;
  };

  async function handleBankSaved(bank) {
    await fetchBanks();
    // A new bank opens; an edited one may have new fields to show
    if (bank?._id !== selectedBank.value?._id) selectBank(bank);
    else await loadItems();
  }

  async function confirmDeleteBank() {
    const bank = bankToDelete.value;
    if (!bank) return;
    await removeBank(bank._id);
    // A bank in use is refused; the http interceptor shows why
    if (deleteBankFailed.value) return;

    toast.success('بانک اطلاعات حذف شد');
    bankToDelete.value = null;
    await updateQuery({
      bank: undefined,
      search: undefined,
      status: undefined,
      page: undefined,
    });
    await fetchBanks();
  }

  // Status switch in the table: saves right away, one request per item at a time
  const togglingIds = ref(new Set());

  async function toggleItemStatus(item, event) {
    const isActive = !item.isActive;
    togglingIds.value.add(item._id);
    try {
      await updateInfoBankItem(selectedBank.value._id, item._id, { isActive });
      item.isActive = isActive;
      toast.success(isActive ? 'مورد فعال شد' : 'مورد غیرفعال شد');
      // The active count lives on the bank; a filtered list may no longer hold the item
      if (status.value) await refresh();
      else await fetchBanks();
    } catch {
      // The http interceptor shows why; put the switch back
      event.target.checked = item.isActive;
    } finally {
      togglingIds.value.delete(item._id);
    }
  }

  async function confirmDeleteItem() {
    const item = itemToDelete.value;
    if (!item) return;
    await removeItem(selectedBank.value._id, item._id);
    if (deleteItemFailed.value) return;

    toast.success('مورد حذف شد');
    itemToDelete.value = null;
    await refresh();
  }
</script>

<style lang="scss" scoped>
  .info-banks {
    // Cancels the layout's content padding so the bank list sits against the
    // navigation sidebar; the panel scrolls on its own
    margin: calc(-1 * #{space(10)});
    height: calc(100% + #{space(20)});
    @include flex($align: stretch);

    &__sidebar {
      width: 280px;
      flex-shrink: 0;
      @include flex(column, $align: stretch);
      min-height: 0;
      background-color: white;
      border-left: 1px solid var(--palette-outline-variant);
    }

    &__sidebar-head {
      @include flex($align: center, $justify: space-between);
      gap: space(2);
      padding: space(4) space(4) space(3);
    }

    &__sidebar-title {
      @include flex($align: center);
      gap: space(2);
      @include typography(label-medium);
      font-weight: 700;
      color: var(--palette-text-on-main-10);
    }

    &__sidebar-search {
      padding: 0 space(4) space(3);
      border-bottom: 1px solid var(--palette-outline-variant);
    }

    &__bank-list {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      @include flex(column, $align: stretch);
      gap: space(1);
      padding: space(2);
    }

    &__panel {
      flex: 1;
      min-width: 0;
      overflow-y: auto;
      padding: space(10);
      @include flex(column, $align: stretch);
      gap: space(6);
    }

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

    &__bank {
      width: 100%;
      @include flex($align: center, $justify: space-between);
      gap: space(2);
      padding: space(2) space(3);
      border: none;
      border-radius: 8px;
      background: transparent;
      color: var(--palette-text-on-main-20);
      @include typography(body-medium);
      text-align: start;
      cursor: pointer;
      transition: background-color 0.2s ease;

      &:hover {
        background-color: var(--palette-surface-variant, #f3f4f6);
      }

      &--active {
        background-color: var(--palette-primary-container, #e0e7ff);
        color: var(--palette-primary);
        font-weight: 600;

        .info-banks__count {
          background: var(--palette-primary);
          color: #fafafa;
        }
      }
    }

    &__bank-name {
      @include flex(column);
      gap: 2px;
      min-width: 0;

      > span {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    &__count {
      min-width: 24px;
      padding: 0 space(1);
      border-radius: 10px;
      background: var(--palette-surface-variant, #f3f4f6);
      color: var(--palette-text-on-main-30);
      @include typography(body-small);
      text-align: center;
    }

    &__cell-empty {
      padding: space(6);
      text-align: center;
      color: var(--palette-text-on-main-40);
    }

    &__bank-info {
      @include flex($justify: space-between, $align: flex-start, $wrap: wrap);
      gap: space(4);
      padding: space(4);
      border: 1px solid var(--palette-border-10);
      border-radius: $radius-2x;
    }

    &__bank-text {
      @include flex(column);
      gap: space(2);
      min-width: 0;
    }

    &__bank-title {
      @include flex($align: center);
      gap: space(2);
      @include typography(label-medium);
      font-weight: 700;
      color: var(--palette-text-on-main-10);
    }

    &__bank-actions {
      @include flex($align: center);
      gap: space(2);
    }

    &__danger {
      color: var(--palette-error);
      border-color: var(--palette-error);
    }

    &__attributes {
      @include flex($align: center, $wrap: wrap);
      gap: space(1);
    }

    &__chip {
      padding: 2px space(2);
      border-radius: 10px;
      background: var(--palette-primary-container, #e0e7ff);
      color: var(--palette-primary);
      @include typography(body-small);
    }

    &__muted {
      @include typography(body-small);
      color: var(--palette-text-on-main-30);
    }

    &__mono {
      font-family: monospace;
      font-size: 12px;
      color: var(--palette-text-on-main-30);
      direction: ltr;
      unicode-bidi: isolate;
    }

    &__toolbar {
      @include flex($align: center, $wrap: wrap);
      gap: space(3);
    }

    &__search {
      flex: 1 1 320px;
    }

    &__statuses {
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

    &__row--off td {
      color: var(--palette-text-on-main-40);
    }

    &__title-cell {
      font-weight: 600;
      color: var(--palette-text-on-main-10);
    }

    &__link {
      color: var(--palette-primary);
      text-decoration: none;
    }

    &__status {
      @include flex($align: center);
      gap: space(2);
      white-space: nowrap;
      color: #166534;

      &--off {
        color: #6b7280;
      }
    }

    &__row-actions {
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
