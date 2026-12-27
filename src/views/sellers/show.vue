<template>
  <div class="seller-details">
    <button type="button" class="seller-details__back" @click="goBack">
      <BaseIcon iconName="arrow-right" />
      بازگشت به فروشندگان
    </button>

    <template v-if="loading && !seller">
      <BaseSkeleton width="100%" height="140px" radius="12px" />
      <BaseSkeleton width="100%" height="120px" radius="12px" />
      <BaseSkeleton width="100%" height="260px" radius="12px" />
    </template>

    <div v-else-if="!seller" class="seller-details__empty">
      اطلاعات فروشنده دریافت نشد.
    </div>

    <template v-else>
      <!-- Header -->
      <section class="card seller-header">
        <SellerAvatar :logo="seller.logo" :title="seller.title" :size="72" />
        <div class="seller-header__main">
          <div class="seller-header__headline">
            <h2 class="seller-header__title">{{ seller.title || 'بدون نام' }}</h2>
            <span
              class="badge"
              :class="`badge--${SELLER_STATUS[seller.status]?.tone || 'neutral'}`"
            >
              {{ SELLER_STATUS[seller.status]?.label || seller.status }}
            </span>
            <span v-if="seller.isVerified" class="badge badge--info">
              موبایل تایید شده
            </span>
            <span v-if="!seller.isActive" class="badge badge--danger">غیرفعال</span>
            <span
              v-if="!seller.isRegistrationComplete"
              class="badge badge--outline"
            >
              ثبت‌نام ناقص
            </span>
          </div>
          <div class="seller-header__meta">
            <span>کد فروشندگی <b dir="ltr">{{ seller.code }}</b></span>
            <span>{{ SELLER_TYPE[seller.type] || '—' }}</span>
            <span>عضویت از {{ formatSellerDate(seller.createdAt) }}</span>
            <span>آخرین تغییر {{ formatSellerDate(seller.updatedAt) }}</span>
          </div>
          <div v-if="seller.rating?.count" class="seller-header__rating">
            امتیاز {{ toFaNumber(seller.rating.score) }} از ۵
            <small>({{ toFaNumber(seller.rating.count) }} نظر)</small>
          </div>
        </div>
        <div class="seller-header__actions">
          <BaseButton
            variant="outlined"
            size="small"
            @click="router.push({ name: 'products', query: { code: seller.code } })"
          >
            کالاهای ثبت‌شده
          </BaseButton>
          <BaseButton
            variant="outlined"
            size="small"
            @click="router.push({ name: 'orders', query: { seller: seller._id } })"
          >
            سفارش‌ها
          </BaseButton>
        </div>
      </section>

      <!-- Stats -->
      <section class="stats">
        <div class="stat">
          <span class="stat__label">کالاهای ثبت‌شده</span>
          <span class="stat__value">{{ toFaNumber(stats.products?.all) }}</span>
          <span class="stat__hint">
            {{ toFaNumber(stats.products?.approved) }} تایید ·
            {{ toFaNumber(stats.products?.pending) }} در انتظار ·
            {{ toFaNumber(stats.products?.rejected) }} رد
          </span>
        </div>
        <div class="stat">
          <span class="stat__label">کالاهای در حال فروش</span>
          <span class="stat__value">{{ toFaNumber(stats.selling) }}</span>
          <span class="stat__hint">کالاهایی که فروشنده به فهرست خود افزوده</span>
        </div>
        <div class="stat">
          <span class="stat__label">تنوع‌ها</span>
          <span class="stat__value">{{ toFaNumber(stats.variants?.all) }}</span>
          <span class="stat__hint">
            {{ toFaNumber(stats.variants?.inStock) }} دارای موجودی
          </span>
        </div>
        <div class="stat">
          <span class="stat__label">سفارش‌ها</span>
          <span class="stat__value">{{ toFaNumber(stats.orders?.all) }}</span>
          <span class="stat__hint">
            {{ toFaNumber(stats.orders?.delivered) }} تحویل شده ·
            {{ toFaNumber(stats.orders?.registered) }} در انتظار آمادگی
          </span>
        </div>
        <div class="stat">
          <span class="stat__label">مجموع فروش</span>
          <span class="stat__value stat__value--money">
            {{ formatRial(stats.sales?.total) }}
          </span>
          <span class="stat__hint">
            تحویل شده: {{ formatRial(stats.sales?.delivered) }}
          </span>
        </div>
      </section>

      <div class="seller-details__grid">
        <!-- Identity & contact -->
        <section class="card">
          <h3 class="card__title">اطلاعات هویتی و تماس</h3>
          <dl class="fields">
            <div v-for="field in identityFields" :key="field.label">
              <dt>{{ field.label }}</dt>
              <dd :dir="field.ltr ? 'ltr' : undefined">{{ field.value || '—' }}</dd>
            </div>
          </dl>
        </section>

        <!-- Address -->
        <section class="card">
          <h3 class="card__title">آدرس</h3>
          <dl class="fields">
            <div v-for="field in addressFields" :key="field.label">
              <dt>{{ field.label }}</dt>
              <dd :dir="field.ltr ? 'ltr' : undefined">{{ field.value || '—' }}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section v-if="seller.description" class="card">
        <h3 class="card__title">درباره فروشگاه</h3>
        <p class="seller-details__description">{{ seller.description }}</p>
      </section>

      <div class="seller-details__grid">
        <!-- Latest products -->
        <section class="card">
          <div class="card__head">
            <h3 class="card__title">آخرین کالاهای ثبت‌شده</h3>
            <router-link
              v-if="latestProducts.length"
              class="card__link"
              :to="{ name: 'products', query: { code: seller.code } }"
            >
              همه کالاها
            </router-link>
          </div>
          <ul v-if="latestProducts.length" class="list">
            <li v-for="product in latestProducts" :key="product._id">
              <router-link
                class="list__item"
                :to="{ name: 'product-details', params: { id: product._id } }"
              >
                <span class="list__title">
                  {{ product.titleFa || product.titleEn }}
                  <small dir="ltr">{{ product.code }}</small>
                </span>
                <span
                  class="badge"
                  :class="`badge--${PRODUCT_STATUS[product.status]?.tone || 'neutral'}`"
                >
                  {{ PRODUCT_STATUS[product.status]?.label || product.status }}
                </span>
              </router-link>
            </li>
          </ul>
          <p v-else class="card__empty">کالایی ثبت نکرده است.</p>
        </section>

        <!-- Latest orders -->
        <section class="card">
          <div class="card__head">
            <h3 class="card__title">آخرین سفارش‌ها</h3>
            <router-link
              v-if="latestOrders.length"
              class="card__link"
              :to="{ name: 'orders', query: { seller: seller._id } }"
            >
              همه سفارش‌ها
            </router-link>
          </div>
          <ul v-if="latestOrders.length" class="list">
            <li v-for="order in latestOrders" :key="order._id">
              <router-link
                class="list__item"
                :to="{ name: 'orders', query: { seller: seller._id, search: order.code } }"
              >
                <span class="list__title">
                  سفارش {{ order.code }}
                  <small>{{ formatOrderDate(order.createdAt) }}</small>
                </span>
                <span class="list__side">
                  {{ formatRial(order.totalPrice) }}
                  <span
                    class="badge"
                    :class="`badge--${ORDER_STATUS[order.status]?.tone || 'neutral'}`"
                  >
                    {{ ORDER_STATUS[order.status]?.label || order.status }}
                  </span>
                </span>
              </router-link>
            </li>
          </ul>
          <p v-else class="card__empty">سفارشی ندارد.</p>
        </section>
      </div>
    </template>
  </div>
</template>

<script setup>
  import { computed, ref, watch } from 'vue';
  import { useRoute, useRouter } from 'vue-router';

  import BaseButton from '@/components/common/base/base-button.vue';
  import BaseIcon from '@/components/common/base/base-icon.vue';
  import BaseSkeleton from '@/components/common/base/base-skeleton.vue';
  import SellerAvatar from '@/components/general/seller-avatar.vue';

  import { getSeller } from '@/services/seller.service';
  import {
    ORDER_STATUS,
    formatOrderDate,
    formatRial,
  } from '@/constants/order.constants';
  import {
    SELLER_STATUS,
    SELLER_TYPE,
    formatSellerDate,
    nationalIdLabel,
    toFaNumber,
  } from '@/constants/seller.constants';

  const PRODUCT_STATUS = {
    draft: { label: 'پیش‌نویس', tone: 'neutral' },
    pending: { label: 'در انتظار تایید', tone: 'warning' },
    approved: { label: 'تایید شده', tone: 'success' },
    rejected: { label: 'رد شده', tone: 'danger' },
  };

  const route = useRoute();
  const router = useRouter();

  const loading = ref(false);
  const details = ref(null);

  const seller = computed(() => details.value?.seller ?? null);
  const stats = computed(() => details.value?.stats ?? {});
  const latestProducts = computed(() => details.value?.latestProducts ?? []);
  const latestOrders = computed(() => details.value?.latestOrders ?? []);

  const loadSeller = async (id) => {
    loading.value = true;
    details.value = null;
    try {
      details.value = await getSeller(id);
    } catch {
      // The http client already showed the error
    } finally {
      loading.value = false;
    }
  };

  watch(
    () => route.params.id,
    (id) => id && route.name === 'seller-details' && loadSeller(id),
    { immediate: true },
  );

  const identityFields = computed(() => {
    const s = seller.value ?? {};
    return [
      { label: 'نام فروشگاه', value: s.title },
      { label: 'نوع فروشنده', value: SELLER_TYPE[s.type] },
      { label: nationalIdLabel(s.type), value: s.nationalId, ltr: true },
      { label: 'موبایل', value: s.phone, ltr: true },
      { label: 'ایمیل', value: s.email, ltr: true },
      { label: 'نامک فروشگاه', value: s.slug, ltr: true },
    ];
  });

  const addressFields = computed(() => {
    const address = seller.value?.address ?? {};
    return [
      { label: 'استان', value: address.province },
      { label: 'شهر', value: address.city },
      { label: 'نشانی', value: address.street },
      { label: 'کد پستی', value: address.postalCode, ltr: true },
    ];
  });

  // Back to the list with its filters when we came from it
  const goBack = () => {
    if (window.history.state?.back?.includes('/sellers')) router.back();
    else router.push({ name: 'sellers' });
  };
</script>

<style lang="scss" scoped>
  .seller-details {
    @include page;
    gap: space(4);

    &__back {
      @include button;
      @include button-neutral;
      align-self: flex-start;

      svg {
        width: 18px;
        height: 18px;
      }
    }

    &__empty {
      @include empty-state;
    }

    &__grid {
      width: 100%;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(360px, 100%), 1fr));
      gap: space(4);
    }

    &__description {
      white-space: pre-line;
      @include typography(body-medium);
      color: var(--palette-text-on-main-20);
    }
  }

  .card {
    @include card;

    &__head {
      @include flex($align: center, $justify: space-between);
      gap: space(2);
    }

    &__title {
      @include section-title;
    }

    &__link {
      @include typography(body-medium);
      color: var(--palette-primary);

      &:hover {
        text-decoration: underline;
      }
    }

    &__empty {
      @include typography(body-medium);
      color: var(--palette-text-on-main-40);
    }
  }

  .seller-header {
    @include row(4);

    &__main {
      flex: 1 1 320px;
      min-width: 0;
      @include stack(2);
    }

    &__headline {
      @include row(2);
    }

    &__title {
      @include typography(title-medium);
      color: var(--palette-text-on-main-10);
    }

    &__meta {
      @include row(4);
      row-gap: space(1);
      @include typography(body-medium);
      color: var(--palette-text-on-main-40);

      b {
        color: var(--palette-text-on-main-10);
      }
    }

    &__rating {
      @include typography(body-medium);
      color: var(--palette-text-on-main-20);

      small {
        @include typography(body-small);
        color: var(--palette-text-on-main-40);
      }
    }

    &__actions {
      @include row(2);
    }
  }

  .stats {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: space(4);
  }

  .stat {
    @include card(1);
    padding: space(4);

    &__label {
      @include typography(body-small);
      color: var(--palette-text-on-main-40);
    }

    &__value,
    &__value--money {
      @include typography(title-medium);
      color: var(--palette-text-on-main-10);
    }

    &__hint {
      @include typography(body-small);
      color: var(--palette-text-on-main-40);
    }
  }

  .fields {
    @include detail-grid(160px);
    gap: space(4);
    margin: 0;

    dt {
      @include detail-label;
    }

    dd {
      margin: 0;
      @include detail-value;
      text-align: right;
    }
  }

  .list {
    @include flex(column, $align: stretch);

    li + li {
      border-top: 1px solid var(--palette-border-10);
    }

    &__item {
      min-height: 56px;
      padding: space(2) 0;
      @include flex($align: center, $justify: space-between);
      gap: space(3);
      color: var(--palette-text-on-main-10);

      &:hover {
        background-color: var(--palette-container-background);
      }
    }

    &__title {
      min-width: 0;
      @include flex(column);
      @include typography(body-medium);

      small {
        @include typography(label-small);
        color: var(--palette-text-on-main-40);
      }
    }

    &__side {
      @include flex($align: center);
      gap: space(3);
      @include typography(body-medium);
      color: var(--palette-text-on-main-20);
      white-space: nowrap;
    }
  }

  .badge {
    @include badge;
    @include badge-tones;
  }
</style>
