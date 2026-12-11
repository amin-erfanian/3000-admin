<template>
  <div class="order-list">
    <div class="order-list__heading heading">
      <div class="heading__headline">{{ title }}</div>
      <div class="heading__border"></div>
      <div class="heading__text">
        {{
          readyOnly
            ? 'سفارش‌هایی که فروشنده آماده جمع آوری اعلام کرده است'
            : 'همه سفارش‌های ثبت شده در فروشگاه'
        }}
      </div>
    </div>

    <div class="order-list__toolbar">
      <div class="order-list__search">
        <Search
          v-model="searchQuery"
          placeholder="جستجو در کد سفارش، عنوان کالا، کد کالا، کد تنوع یا شماره پیگیری"
          @keyup.enter="applySearch"
        />
      </div>
      <div class="order-list__seller">
        <BaseSelect
          :model-value="selectedSeller"
          :options="sellerOptions"
          option-label="name"
          option-value="value"
          label="همه فروشندگان"
          @update:model-value="selectSeller"
        />
      </div>
      <button
        v-if="!readyOnly"
        type="button"
        class="order-list__toggle"
        @click="router.push({ name: 'orders-ready-to-collect' })"
      >
        سفارش‌های آماده جمع آوری
        <span v-if="counts['ready-to-collect']" class="order-list__count">
          {{ toFa(counts['ready-to-collect']) }}
        </span>
      </button>
      <button
        v-if="hasFilters"
        type="button"
        class="order-list__clear"
        @click="clearFilters"
      >
        حذف فیلترها
      </button>
    </div>

    <div v-if="!readyOnly" class="order-list__statuses">
      <button
        v-for="option in statusTabs"
        :key="option.key"
        type="button"
        class="order-list__toggle"
        :class="{ 'order-list__toggle--active': activeStatus === option.key }"
        :aria-pressed="activeStatus === option.key"
        @click="selectStatus(option.key)"
      >
        {{ option.label }}
        <span class="order-list__count">{{ toFa(counts[option.key] ?? 0) }}</span>
      </button>
    </div>

    <div class="order-list__content">
      <template v-if="loading && !items.length">
        <BaseSkeleton
          v-for="index in 3"
          :key="`skeleton-${index}`"
          width="100%"
          height="200px"
          radius="12px"
        />
      </template>

      <template v-else-if="items.length">
        <article v-for="order in items" :key="order._id" class="order-card">
          <header class="order-card__header">
            <div class="order-card__headline">
              <h3 class="order-card__code">سفارش {{ order.code }}</h3>
              <span
                class="order-card__badge"
                :class="`order-card__badge--${ORDER_STATUS[order.status]?.tone || 'neutral'}`"
              >
                {{ ORDER_STATUS[order.status]?.label || order.status }}
              </span>
            </div>
            <span class="order-card__date">
              {{ formatOrderDate(order.createdAt) }}
            </span>
          </header>

          <dl class="order-card__meta">
            <div>
              <dt>فروشنده</dt>
              <dd>
                {{ order.seller?.title || '—' }}
                <small v-if="order.seller?.code">({{ order.seller.code }})</small>
              </dd>
            </div>
            <div>
              <dt>خریدار</dt>
              <dd>
                {{ getBuyerName(order.user) }}
                <small v-if="order.user?.phone" dir="ltr">{{ order.user.phone }}</small>
              </dd>
            </div>
            <div>
              <dt>شماره پیگیری پرداخت</dt>
              <dd dir="ltr">{{ order.payment?.reference || '—' }}</dd>
            </div>
            <div>
              <dt>مبلغ کل</dt>
              <dd>{{ formatRial(order.totalPrice) }}</dd>
            </div>
          </dl>

          <ul class="order-card__items">
            <li v-for="(item, index) in order.items" :key="index" class="order-card__item">
              <div class="order-card__item-title">
                {{ item.titleFa || item.titleEn }}
                <small v-if="item.color?.title">· {{ item.color.title }}</small>
                <small v-if="item.warranty">· {{ item.warranty }}</small>
              </div>
              <div class="order-card__item-meta">
                <span v-if="item.variantCode" dir="ltr">{{ item.variantCode }}</span>
                <span>{{ toFa(item.quantity) }} × {{ formatRial(item.unitPrice) }}</span>
              </div>
            </li>
          </ul>

          <footer class="order-card__footer">
            <span class="order-card__history">
              آخرین تغییر:
              {{ lastChange(order) }}
            </span>
            <BaseButton
              v-if="NEXT_ADMIN_ACTION[order.status]"
              variant="filled"
              size="small"
              :is-loading="updatingCode === order.code"
              :disabled="!!updatingCode"
              @click="advance(order)"
            >
              {{ NEXT_ADMIN_ACTION[order.status].label }}
            </BaseButton>
            <span v-else-if="order.status === 'registered'" class="order-card__waiting">
              در انتظار اعلام آمادگی فروشنده
            </span>
          </footer>
        </article>
      </template>

      <div v-else class="order-list__empty">سفارشی برای نمایش وجود ندارد.</div>
    </div>

    <div class="order-list__pagination" v-if="pager && pager.total_pages > 1">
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
  import { toast } from 'vue3-toastify';

  import Search from '@/components/general/search.vue';
  import BaseButton from '@/components/common/base/base-button.vue';
  import BaseSelect from '@/components/common/base/base-select.vue';
  import BasePagination from '@/components/common/base/base-pagination.vue';
  import BaseSkeleton from '@/components/common/base/base-skeleton.vue';

  import {
    getOrders,
    getOrderSellers,
    updateOrderStatus,
  } from '@/services/order.service';
  import { SEARCH_DEBOUNCE_MS } from '@/constants/search.constants';
  import {
    NEXT_ADMIN_ACTION,
    ORDER_STATUS,
    ORDER_STATUS_OPTIONS,
    STATUS_CHANGE_BY,
    formatOrderDate,
    formatRial,
    getBuyerName,
  } from '@/constants/order.constants';

  const route = useRoute();
  const router = useRouter();

  // The "ready to collect" page is this view with the status fixed
  const readyOnly = computed(() => !!route.meta.readyOnly);
  const title = computed(() =>
    readyOnly.value ? 'سفارش‌های آماده جمع آوری' : 'مدیریت سفارش‌ها',
  );

  const statusTabs = [{ key: 'all', label: 'همه' }, ...ORDER_STATUS_OPTIONS];

  const toFa = (value) => Number(value).toLocaleString('fa-IR');

  const loading = ref(false);
  const result = ref(null);
  const sellers = ref([]);
  const updatingCode = ref(null);
  const searchQuery = ref(route.query.search ?? '');

  const items = computed(() => result.value?.items ?? []);
  const counts = computed(() => result.value?.counts ?? {});
  const pager = computed(() => result.value?.pager ?? null);

  const activeStatus = computed(() =>
    ORDER_STATUS[route.query.status] ? route.query.status : 'all',
  );

  const hasFilters = computed(
    () =>
      !!route.query.search ||
      !!route.query.seller ||
      (!readyOnly.value && activeStatus.value !== 'all'),
  );

  const sellerOptions = computed(() => [
    { name: 'همه فروشندگان', value: '' },
    ...sellers.value.map((seller) => ({
      name: seller.code
        ? `${seller.title || seller.phone} (${seller.code})`
        : seller.title || seller.phone,
      value: seller._id,
    })),
  ]);
  const selectedSeller = computed(
    () =>
      sellerOptions.value.find((option) => option.value === route.query.seller) ??
      null,
  );

  const ORDER_ROUTES = ['orders', 'orders-ready-to-collect'];

  // Every filter lives in the URL; the route watcher below is the only place that fetches
  let requestId = 0;
  const loadOrders = async () => {
    const id = ++requestId;
    loading.value = true;
    try {
      const data = await getOrders({
        status: readyOnly.value
          ? 'ready-to-collect'
          : activeStatus.value === 'all'
            ? undefined
            : activeStatus.value,
        seller: route.query.seller || undefined,
        search: route.query.search || undefined,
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
      if (!ORDER_ROUTES.includes(route.name)) return;
      searchQuery.value = route.query.search ?? '';
      loadOrders();
    },
    { immediate: true },
  );

  onMounted(async () => {
    try {
      sellers.value = (await getOrderSellers()) ?? [];
    } catch {
      sellers.value = [];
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

  const selectSeller = (option) => updateQuery({ seller: option?.value || undefined });

  const selectStatus = (status) =>
    updateQuery({ status: status === 'all' ? undefined : status });

  const clearFilters = () => {
    clearTimeout(searchTimer);
    router.replace({ query: {} });
  };

  const goToPage = (page) =>
    router.replace({ query: { ...route.query, page: String(page) } });

  const lastChange = (order) => {
    const entry = order.statusHistory?.[order.statusHistory.length - 1];
    if (!entry) return formatOrderDate(order.updatedAt);
    return `${formatOrderDate(entry.at)} توسط ${STATUS_CHANGE_BY[entry.by] || entry.by}`;
  };

  async function advance(order) {
    const next = NEXT_ADMIN_ACTION[order.status];
    if (!next || updatingCode.value) return;
    updatingCode.value = order.code;
    try {
      await updateOrderStatus(order.code, next.status);
      toast.success(
        `وضعیت سفارش ${order.code} به «${ORDER_STATUS[next.status].label}» تغییر کرد.`,
      );
    } catch {
      // The http client already showed the error; a 409 means our copy is stale
    } finally {
      updatingCode.value = null;
      // Counts change, and the order may leave the current status filter
      await loadOrders();
    }
  }
</script>

<style lang="scss" scoped>
  .order-list {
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

    &__seller {
      flex: 0 1 260px;
      min-width: 200px;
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
      gap: space(3);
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

  .order-card {
    width: 100%;
    padding: space(4);
    border: 1px solid var(--palette-border-10);
    border-radius: $radius-2x;
    background: var(--palette-background);
    @include flex(column);
    gap: space(3);

    &__header {
      @include flex($justify: space-between, $align: center, $wrap: wrap);
      gap: space(2);
    }

    &__headline {
      @include flex($align: center, $wrap: wrap);
      gap: space(2);
    }

    &__code {
      @include typography(title-medium);
      color: var(--palette-text-on-main-10);
      margin: 0;
    }

    &__date {
      @include typography(body-small);
      color: var(--palette-text-on-main-30);
    }

    &__badge {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;

      &--warning {
        color: var(--palette-warning);
        background: color-mix(in srgb, var(--palette-warning) 15%, transparent);
      }

      &--info {
        color: var(--palette-primary);
        background: color-mix(in srgb, var(--palette-primary) 12%, transparent);
      }

      &--success {
        color: var(--palette-success-shade);
        background: rgba(var(--palette-success-rgb), 0.15);
      }

      &--neutral {
        color: var(--palette-text-on-main-30);
        background: var(--palette-text-on-minor-40);
      }
    }

    &__meta {
      margin: 0;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: space(3);

      dt {
        @include typography(label-small);
        color: var(--palette-text-on-main-40);
        margin-bottom: 2px;
      }

      dd {
        margin: 0;
        @include typography(body-medium);
        color: var(--palette-text-on-main-10);

        small {
          color: var(--palette-text-on-main-30);
        }
      }
    }

    &__items {
      list-style: none;
      margin: 0;
      padding: 0;
      border-top: 1px solid var(--palette-border-10);
      @include flex(column);
    }

    &__item {
      @include flex($justify: space-between, $align: center, $wrap: wrap);
      gap: space(2);
      padding: space(2) 0;
      border-bottom: 1px solid var(--palette-border-10);
    }

    &__item-title {
      @include typography(body-medium);
      color: var(--palette-text-on-main-10);

      small {
        color: var(--palette-text-on-main-30);
      }
    }

    &__item-meta {
      @include flex($align: center);
      gap: space(3);
      @include typography(body-small);
      color: var(--palette-text-on-main-30);
    }

    &__footer {
      @include flex($justify: space-between, $align: center, $wrap: wrap);
      gap: space(2);
    }

    &__history,
    &__waiting {
      @include typography(body-small);
      color: var(--palette-text-on-main-30);
    }
  }
</style>
