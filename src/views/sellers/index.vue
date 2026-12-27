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
    @include page;

    .heading {
      @include page-heading;
    }

    &__toolbar {
      @include toolbar;
    }

    &__search {
      flex: 1 1 320px;
    }

    &__select {
      flex: 0 1 168px;
      min-width: 148px;
    }

    &__statuses {
      width: 100%;
      @include row(2);
    }

    &__toggle {
      @include toggle-button;
    }

    &__count {
      @include count-pill;
    }

    &__clear {
      @include button;
      @include button-text(error);
      padding: 0 $control-padding;
    }

    &__content {
      width: 100%;
      @include stack(2);
    }

    &__empty {
      @include empty-state;
    }

    &__pagination {
      @include pagination-row;
    }
  }

  .seller-table {
    @include table-wrapper;

    table {
      @include table;
    }

    &__row {
      cursor: pointer;
    }

    &__seller {
      @include flex($align: center);
      gap: space(3);
    }

    &__name {
      @include flex(column);

      strong {
        font-weight: 700;
      }

      small {
        @include typography(label-small);
        color: var(--palette-text-on-main-40);
      }
    }

    table &__phone {
      text-align: right;
    }

    table &__numeric {
      text-align: center;
    }

    table &__muted {
      color: var(--palette-text-on-main-40);
    }

    &__badges {
      @include flex($align: center);
      gap: space(1);
    }
  }

  .badge {
    @include badge;
    @include badge-tones;
  }
</style>
