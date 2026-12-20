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
    width: 100%;
    @include flex(column);
    gap: space(4);

    &__back {
      align-self: flex-start;
      @include flex($align: center);
      gap: space(1);
      border: none;
      background: none;
      padding: 0;
      color: var(--palette-primary);
      @include typography(body-medium);
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }
    }

    &__empty {
      width: 100%;
      border: 1px dashed var(--palette-border-10);
      border-radius: $radius-2x;
      padding: space(6);
      text-align: center;
      color: var(--palette-text-on-main-40);
    }

    &__grid {
      width: 100%;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
      gap: space(4);
    }

    &__description {
      margin: 0;
      white-space: pre-line;
      @include typography(body-medium);
      color: var(--palette-text-on-main-20);
      line-height: 1.9;
    }
  }

  .card {
    width: 100%;
    box-sizing: border-box;
    padding: space(4);
    border: 1px solid var(--palette-border-10);
    border-radius: $radius-2x;
    background: var(--palette-background);
    @include flex(column);
    gap: space(3);

    &__head {
      @include flex($align: center, $justify: space-between);
      gap: space(2);
    }

    &__title {
      margin: 0;
      @include typography(label-medium);
      font-weight: 800;
      color: var(--palette-text-on-main-10);
    }

    &__link {
      @include typography(body-small);
      color: var(--palette-primary);
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }

    &__empty {
      margin: 0;
      @include typography(body-small);
      color: var(--palette-text-on-main-40);
    }
  }

  .seller-header {
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
    gap: space(4);

    &__main {
      flex: 1 1 320px;
      @include flex(column);
      gap: space(2);
    }

    &__headline {
      @include flex($align: center, $wrap: wrap);
      gap: space(2);
    }

    &__title {
      margin: 0;
      @include typography(title-medium);
      font-weight: 800;
      color: var(--palette-text-on-main-10);
    }

    &__meta {
      @include flex($align: center, $wrap: wrap);
      gap: space(1) space(4);
      @include typography(body-small);
      color: var(--palette-text-on-main-30);

      b {
        color: var(--palette-text-on-main-10);
      }
    }

    &__rating {
      @include typography(body-small);
      color: var(--palette-text-on-main-20);

      small {
        color: var(--palette-text-on-main-40);
      }
    }

    &__actions {
      @include flex($align: center, $wrap: wrap);
      gap: space(2);
    }
  }

  .stats {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: space(3);
  }

  .stat {
    padding: space(4);
    border: 1px solid var(--palette-border-10);
    border-radius: $radius-2x;
    background: var(--palette-background);
    @include flex(column);
    gap: space(1);

    &__label {
      @include typography(label-small);
      color: var(--palette-text-on-main-40);
    }

    &__value {
      @include typography(title-medium);
      font-weight: 800;
      color: var(--palette-text-on-main-10);

      &--money {
        @include typography(label-medium);
        font-weight: 800;
      }
    }

    &__hint {
      @include typography(label-small);
      color: var(--palette-text-on-main-30);
    }
  }

  .fields {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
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
      word-break: break-word;
      text-align: right;
    }
  }

  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    @include flex(column);

    li + li {
      border-top: 1px solid var(--palette-border-10);
    }

    &__item {
      @include flex($align: center, $justify: space-between);
      gap: space(2);
      padding: space(2) space(1);
      border-radius: $radius-2x;
      text-decoration: none;
      color: var(--palette-text-on-main-10);
      transition: background-color 0.15s ease;

      &:hover {
        background: color-mix(in srgb, var(--palette-primary) 5%, transparent);
      }
    }

    &__title {
      @include flex(column);
      gap: 2px;
      min-width: 0;
      @include typography(body-medium);

      small {
        @include typography(label-small);
        color: var(--palette-text-on-main-30);
        text-align: right;
      }
    }

    &__side {
      @include flex($align: center);
      gap: space(2);
      white-space: nowrap;
      @include typography(body-small);
      color: var(--palette-text-on-main-20);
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

    &--info {
      color: var(--palette-primary);
      background: color-mix(in srgb, var(--palette-primary) 12%, transparent);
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
