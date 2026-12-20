<template>
  <div class="seller-list">
    <div class="seller-list__heading heading">
      <div class="heading__headline">فروشندگان</div>
      <div class="heading__border"></div>
      <div class="heading__text">
        همه فروشندگان ثبت‌نام شده به همراه کالاها و سفارش‌هایشان
      </div>
    </div>

    <div class="seller-list__toolbar">
      <div class="seller-list__search">
        <Search
          v-model="searchQuery"
          placeholder="جستجو در نام فروشگاه، کد فروشندگی، موبایل، کد ملی یا ایمیل"
          @keyup.enter="applySearch"
        />
      </div>
      <div class="seller-list__select">
        <BaseSelect
          :model-value="selectedOption(SELLER_TYPE_OPTIONS, 'type')"
          :options="SELLER_TYPE_OPTIONS"
          label="همه انواع"
          @update:model-value="(option) => updateQuery({ type: option?.value || undefined })"
        />
      </div>
      <div class="seller-list__select">
        <BaseSelect
          :model-value="selectedOption(provinceOptions, 'province')"
          :options="provinceOptions"
          label="همه استان‌ها"
          @update:model-value="(option) => updateQuery({ province: option?.value || undefined })"
        />
      </div>
      <div class="seller-list__select">
        <BaseSelect
          :model-value="selectedOption(REGISTRATION_OPTIONS, 'registration')"
          :options="REGISTRATION_OPTIONS"
          label="همه ثبت‌نام‌ها"
          @update:model-value="(option) => updateQuery({ registration: option?.value || undefined })"
        />
      </div>
      <div class="seller-list__select">
        <BaseSelect
          :model-value="
            selectedOption(SELLER_SORT_OPTIONS, 'sort') ?? SELLER_SORT_OPTIONS[0]
          "
          :options="SELLER_SORT_OPTIONS"
          label="مرتب‌سازی"
          @update:model-value="
            (option) =>
              updateQuery({
                sort: option?.value === 'newest' ? undefined : option?.value,
              })
          "
        />
      </div>
      <button
        v-if="hasFilters"
        type="button"
        class="seller-list__clear"
        @click="clearFilters"
      >
        حذف فیلترها
      </button>
    </div>

    <div class="seller-list__statuses">
      <button
        v-for="option in statusTabs"
        :key="option.key"
        type="button"
        class="seller-list__toggle"
        :class="{ 'seller-list__toggle--active': activeStatus === option.key }"
        :aria-pressed="activeStatus === option.key"
        @click="updateQuery({ status: option.key === 'all' ? undefined : option.key })"
      >
        {{ option.label }}
        <span class="seller-list__count">{{ toFaNumber(counts[option.key]) }}</span>
      </button>
    </div>

    <div class="seller-list__content">
      <template v-if="loading && !items.length">
        <BaseSkeleton
          v-for="index in 5"
          :key="`skeleton-${index}`"
          width="100%"
          height="64px"
          radius="12px"
        />
      </template>

      <div v-else-if="items.length" class="seller-table">
        <table>
          <thead>
            <tr>
              <th>فروشنده</th>
              <th>موبایل</th>
              <th>نوع</th>
              <th>موقعیت</th>
              <th class="seller-table__numeric">کالا</th>
              <th class="seller-table__numeric">تنوع</th>
              <th class="seller-table__numeric">سفارش</th>
              <th>عضویت</th>
              <th>وضعیت</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="seller in items"
              :key="seller._id"
              class="seller-table__row"
              @click="openSeller(seller)"
            >
              <td>
                <div class="seller-table__seller">
                  <SellerAvatar :logo="seller.logo" :title="seller.title" />
                  <div class="seller-table__name">
                    <strong>{{ seller.title || 'بدون نام' }}</strong>
                    <small>
                      کد <span dir="ltr">{{ seller.code }}</span>
                    </small>
                  </div>
                </div>
              </td>
              <td dir="ltr" class="seller-table__phone">{{ seller.phone }}</td>
              <td>{{ SELLER_TYPE[seller.type] || '—' }}</td>
              <td>
                {{
                  [seller.address?.province, seller.address?.city]
                    .filter(Boolean)
                    .join('، ') || '—'
                }}
              </td>
              <td class="seller-table__numeric">{{ toFaNumber(seller.productsCount) }}</td>
              <td class="seller-table__numeric">{{ toFaNumber(seller.variantsCount) }}</td>
              <td class="seller-table__numeric">{{ toFaNumber(seller.ordersCount) }}</td>
              <td class="seller-table__muted">{{ formatSellerDate(seller.createdAt) }}</td>
              <td>
                <div class="seller-table__badges">
                  <span
                    class="badge"
                    :class="`badge--${SELLER_STATUS[seller.status]?.tone || 'neutral'}`"
                  >
                    {{ SELLER_STATUS[seller.status]?.label || seller.status }}
                  </span>
                  <span
                    v-if="!seller.isRegistrationComplete"
                    class="badge badge--outline"
                    title="اطلاعات ثبت‌نام فروشنده کامل نیست"
                  >
                    ثبت‌نام ناقص
                  </span>
                </div>
              </td>
              <td>
                <BaseButton
                  variant="outlined"
                  size="x-small"
                  @click.stop="openSeller(seller)"
                >
                  جزئیات
                </BaseButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="seller-list__empty">فروشنده‌ای برای نمایش وجود ندارد.</div>
    </div>

    <div class="seller-list__pagination" v-if="pager && pager.total_pages > 1">
      <BasePagination
        :current-page="pager.page"
        :total-pages="pager.total_pages"
        @change="goToPage"
      />
    </div>
  </div>
</template>

<script setup>
  import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
  import { useRoute, useRouter } from 'vue-router';

  import Search from '@/components/general/search.vue';
  import SellerAvatar from '@/components/general/seller-avatar.vue';
  import BaseButton from '@/components/common/base/base-button.vue';
  import BaseSelect from '@/components/common/base/base-select.vue';
  import BasePagination from '@/components/common/base/base-pagination.vue';
  import BaseSkeleton from '@/components/common/base/base-skeleton.vue';

  import { getSellers, getSellerProvinces } from '@/services/seller.service';
  import { SEARCH_DEBOUNCE_MS } from '@/constants/search.constants';
  import {
    REGISTRATION_OPTIONS,
    SELLER_SORT_OPTIONS,
    SELLER_STATUS,
    SELLER_STATUS_OPTIONS,
    SELLER_TYPE,
    SELLER_TYPE_OPTIONS,
    formatSellerDate,
    toFaNumber,
  } from '@/constants/seller.constants';

  const route = useRoute();
  const router = useRouter();

  const FILTER_KEYS = ['search', 'status', 'type', 'province', 'registration', 'sort'];
  const statusTabs = [{ key: 'all', label: 'همه' }, ...SELLER_STATUS_OPTIONS];

  const loading = ref(false);
  const result = ref(null);
  const provinces = ref([]);
  const searchQuery = ref(route.query.search ?? '');

  const items = computed(() => result.value?.items ?? []);
  const counts = computed(() => result.value?.counts ?? {});
  const pager = computed(() => result.value?.pager ?? null);

  const activeStatus = computed(() =>
    SELLER_STATUS[route.query.status] ? route.query.status : 'all',
  );

  const hasFilters = computed(() =>
    FILTER_KEYS.some((key) => !!route.query[key]),
  );

  const provinceOptions = computed(() => [
    { name: 'همه استان‌ها', value: '' },
    ...provinces.value.map((province) => ({ name: province, value: province })),
  ]);

  const selectedOption = (options, key) =>
    options.find((option) => option.value && option.value === route.query[key]) ??
    null;

  // Every filter lives in the URL; the route watcher below is the only place that fetches
  let requestId = 0;
  const loadSellers = async () => {
    const id = ++requestId;
    loading.value = true;
    try {
      const data = await getSellers({
        ...Object.fromEntries(
          FILTER_KEYS.map((key) => [key, route.query[key] || undefined]),
        ),
        page: route.query.page || 1,
        limit: 20,
      });
      // A slower, older request must not overwrite newer results
      if (id === requestId) result.value = data;
    } catch {
      // The http client already showed the error
    } finally {
      if (id === requestId) loading.value = false;
    }
  };

  watch(
    () => [route.name, route.query],
    () => {
      // Leaving the page changes the route before this view unmounts
      if (route.name !== 'sellers') return;
      searchQuery.value = route.query.search ?? '';
      loadSellers();
    },
    { immediate: true },
  );

  onMounted(async () => {
    try {
      provinces.value = (await getSellerProvinces()) ?? [];
    } catch {
      provinces.value = [];
    }
  });

  const updateQuery = (changes) =>
    router.replace({ query: { ...route.query, ...changes, page: undefined } });

  let searchTimer = null;

  function applySearch() {
    clearTimeout(searchTimer);
    const search = searchQuery.value?.trim() || undefined;
    if (search === route.query.search) return;
    updateQuery({ search });
  }

  watch(searchQuery, () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS);
  });

  onBeforeUnmount(() => clearTimeout(searchTimer));

  const clearFilters = () => {
    clearTimeout(searchTimer);
    router.replace({ query: {} });
  };

  const goToPage = (page) =>
    router.replace({ query: { ...route.query, page: String(page) } });

  const openSeller = (seller) =>
    router.push({ name: 'seller-details', params: { id: seller._id } });
</script>

<style lang="scss" scoped>
  .seller-list {
    width: 100%;
    @include flex(column);
    gap: space(6);

    &__heading {
      width: 100%;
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

    &__toolbar {
      width: 100%;
      @include flex($align: center, $wrap: wrap);
      gap: space(3);
    }

    &__search {
      flex: 1 1 320px;
    }

    &__select {
      flex: 0 1 180px;
      min-width: 160px;
    }

    &__statuses {
      width: 100%;
      @include flex($align: center, $wrap: wrap);
      gap: space(2);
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
      @include flex($align: center);
      gap: space(2);
      white-space: nowrap;
      cursor: pointer;
      transition: all 0.2s ease;

      &--active {
        background-color: var(--palette-primary);
        border-color: var(--palette-primary);
        color: #fafafa;
      }
    }

    &__count {
      min-width: 22px;
      padding: 0 6px;
      border-radius: 999px;
      background: color-mix(in srgb, currentColor 15%, transparent);
      @include typography(label-small);
      text-align: center;
    }

    &__clear {
      border: none;
      background: none;
      padding: 0;
      color: var(--palette-error);
      @include typography(body-medium);
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }
    }

    &__content {
      width: 100%;
      @include flex(column);
      gap: space(2);
    }

    &__empty {
      width: 100%;
      border: 1px dashed var(--palette-border-10);
      border-radius: $radius-2x;
      padding: space(6);
      text-align: center;
      color: var(--palette-text-on-main-40);
    }

    &__pagination {
      width: 100%;
      @include flex($align: center, $justify: center);
      margin-top: 12px;
    }
  }

  .seller-table {
    width: 100%;
    overflow-x: auto;
    border: 1px solid var(--palette-border-10);
    border-radius: $radius-2x;
    background: var(--palette-background);

    table {
      width: 100%;
      border-collapse: collapse;
      @include typography(body-medium);
    }

    th {
      padding: space(3);
      text-align: right;
      white-space: nowrap;
      @include typography(label-small);
      color: var(--palette-text-on-main-40);
      background: var(--palette-text-on-minor-40);
    }

    td {
      padding: space(3);
      border-top: 1px solid var(--palette-border-10);
      color: var(--palette-text-on-main-10);
      white-space: nowrap;
    }

    &__row {
      cursor: pointer;
      transition: background-color 0.15s ease;

      &:hover {
        background: color-mix(in srgb, var(--palette-primary) 5%, transparent);
      }
    }

    &__seller {
      @include flex($align: center);
      gap: space(3);
    }

    &__name {
      @include flex(column);
      gap: 2px;

      strong {
        font-weight: 700;
      }

      small {
        @include typography(label-small);
        color: var(--palette-text-on-main-30);
      }
    }

    &__phone {
      text-align: right;
    }

    &__numeric {
      text-align: center !important;
    }

    &__muted {
      color: var(--palette-text-on-main-30) !important;
    }

    &__badges {
      @include flex($align: center);
      gap: space(1);
    }
  }

  .badge {
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;

    &--warning {
      color: var(--palette-warning);
      background: color-mix(in srgb, var(--palette-warning) 15%, transparent);
    }

    &--success {
      color: var(--palette-success-shade);
      background: rgba(var(--palette-success-rgb), 0.15);
    }

    &--danger {
      color: var(--palette-error);
      background: color-mix(in srgb, var(--palette-error) 12%, transparent);
    }

    &--neutral {
      color: var(--palette-text-on-main-30);
      background: var(--palette-text-on-minor-40);
    }

    &--outline {
      color: var(--palette-warning);
      border: 1px dashed var(--palette-warning);
      padding: 2px 9px;
    }
  }
</style>
