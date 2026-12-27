<template>
  <div class="product-details-card" dir="rtl">
    <div class="product-details-card__header">
      <h3 class="product-details-card__title">
        {{ product.titleFa || '—' }}
      </h3>
      <span v-if="product.titleEn" class="product-details-card__meta-id">
        ({{ product.titleEn }})
      </span>

      <span
        v-if="needsReview"
        class="product-details-card__review-badge"
        title="یکی از تصاویر این کالا ممکن است تار یا کم‌کیفیت باشد"
      >
        تصویر نیازمند بررسی
      </span>

      <ProductStatusBadge :status="product.status || 'draft'" />
    </div>

    <div class="product-details-card__content">
      <div class="product-details-card__media">
        <ProductMediaSlider :media-items="mediaItems" compact />
      </div>

      <div class="product-details-card__details">
        <div class="product-details-card__fields">
          <div class="product-details-card__field">
            <span class="product-details-card__label">نام فروشنده</span>
            <span class="product-details-card__value">{{
              product.createdBy?.title || '—'
            }}</span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">کد فروشنده</span>
            <span class="product-details-card__value">{{
              normalizeValue(product.createdBy?.code)
            }}</span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">کد کالا</span>
            <span class="product-details-card__value">{{
              product.code || '—'
            }}</span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">برند</span>
            <span class="product-details-card__value">{{
              product.brand?.titleFa || '—'
            }}</span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">دسته‌بندی</span>
            <span class="product-details-card__value">{{
              product.category?.titleFa || '—'
            }}</span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">قیمت مرجع (ریال)</span>
            <span
              class="product-details-card__value product-details-card__value--editable"
            >
              {{ formatPrice(product.referencePrice) }}
              <button
                type="button"
                class="product-details-card__edit"
                aria-label="ویرایش قیمت مرجع"
                @click="showReferencePriceModal = true"
              >
                <BaseIcon iconName="edit" />
              </button>
            </span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">کمیسیون</span>
            <span class="product-details-card__value">
              {{ normalizeValue(product.category.commission) }}%
            </span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">ابعاد (سانتی متر)</span>
            <span class="product-details-card__value"
              >{{ dimensionsText }}
            </span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">
              ابعاد به همراه بسته‌بندی (سانتی متر)
            </span>
            <span class="product-details-card__value">
              {{ packagedDimensionsText }}
            </span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">مدل کالا</span>
            <span class="product-details-card__value">
              {{ normalizeValue(product.model) }}
            </span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">مبدا کالا</span>
            <span class="product-details-card__value">
              {{ normalizeValue(PRODUCT_ORIGIN_LABELS[product.origin]) }}
            </span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">اصالت کالا</span>
            <span class="product-details-card__value">
              {{ product.properties?.isFake ? 'غیراصل' : 'اصل' }}
            </span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">وزن (گرم)</span>
            <span class="product-details-card__value">{{
              normalizeValue(product.weight)
            }}</span>
          </div>

          <div class="product-details-card__field">
            <span class="product-details-card__label">
              وزن به همراه بسته‌بندی (گرم)
            </span>
            <span class="product-details-card__value">{{
              normalizeValue(product.packagedWeight)
            }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="product-details-card__actions">
      <BaseButton
        size="small"
        class="product-details-card__action product-details-card__action--delete"
        @click="emit('delete', { productId: product._id || product.id })"
      >
        حذف کالا
      </BaseButton>
      <BaseButton
        size="small"
        variant="outlined"
        class="product-details-card__action"
        :disabled="!variantsCount"
        @click="goToVariantsPage"
      >
        تنوع‌های کالا ({{ variantsCount.toLocaleString('fa-IR') }})
      </BaseButton>
      <BaseButton
        size="small"
        class="product-details-card__action"
        @click="goToProductPage"
      >
        {{ isPending ? 'بررسی و عملیات' : 'مشخصات کالا' }}
      </BaseButton>
      <BaseButton
        v-if="isPending"
        size="small"
        class="product-details-card__action product-details-card__action--approve"
        @click="approveProduct"
      >
        تایید کالا
      </BaseButton>
    </div>

    <ReferencePriceModal
      v-model="showReferencePriceModal"
      :product="product"
      @updated="emit('reference-price-updated', $event)"
    />
  </div>
</template>

<script setup>
  import { computed, ref } from 'vue';
  import { useRouter } from 'vue-router';

  import BaseButton from '@/components/common/base/base-button.vue';
  import BaseIcon from '@/components/common/base/base-icon.vue';
  import ProductStatusBadge from '@/components/general/product-status-badge.vue';
  import ProductMediaSlider from '@/components/general/product-media-slider.vue';
  import ReferencePriceModal from '@/components/general/reference-price-modal.vue';
  import { PRODUCT_ORIGIN_LABELS } from '@/constants/product.constants';
  import {
    toProductImageMedia,
    productNeedsReview,
  } from '@/utilities/product-image.utilities';

  const props = defineProps({
    product: {
      type: Object,
      required: true,
    },
  });
  const emit = defineEmits(['approve', 'delete', 'reference-price-updated']);

  const router = useRouter();

  const showReferencePriceModal = ref(false);

  const isPending = computed(() => props.product.status === 'pending');
  const variantsCount = computed(() => props.product.variantsCount ?? 0);

  const formatPrice = (value) =>
    value ? Number(value).toLocaleString('fa-IR') : '—';

  const normalizeValue = (value) => {
    if (value === null || value === undefined || value === '') return '—';
    return value;
  };

  // `${length} (طول) × ${width} (عرض) × ${height} (ارتفاع)`, or '—' when any is missing
  const formatDimensions = ({ length, width, height } = {}) =>
    [length, width, height].every(
      (value) => value !== null && value !== undefined,
    )
      ? `${length} (طول) × ${width} (عرض) × ${height} (ارتفاع)`
      : '—';

  const dimensionsText = computed(() =>
    formatDimensions(props.product.dimensions),
  );
  const packagedDimensionsText = computed(() =>
    formatDimensions(props.product.packagedDimensions),
  );

  const imageMedia = computed(() =>
    toProductImageMedia(props.product.images, props.product.titleFa || 'تصویر کالا'),
  );

  const needsReview = computed(() => productNeedsReview(props.product.images));

  const videoMedia = computed(() => {
    if (!Array.isArray(props.product.videos)) return [];

    return props.product.videos
      .map((video) => {
        if (!video) return null;

        return {
          type: 'video',
          src: video,
          title: 'ویدیو',
        };
      })
      .filter(Boolean);
  });

  const mediaItems = computed(() => [...imageMedia.value, ...videoMedia.value]);

  const approveProduct = () => {
    emit('approve', {
      productId: props.product._id || props.product.id,
    });
  };

  const goToProductPage = () => {
    router.push({
      name: 'product-details',
      params: { id: props.product._id || props.product.id },
    });
  };

  const goToVariantsPage = () => {
    router.push({
      name: 'product-variants',
      params: { id: props.product._id || props.product.id },
    });
  };
</script>

<style lang="scss" scoped>
  .product-details-card {
    @include card;

    &__header {
      @include row(2);
    }

    &__title {
      @include typography(title-small);
      color: var(--palette-text-on-main-10);
    }

    &__meta-id {
      @include typography(body-medium);
      color: var(--palette-text-on-main-40);
      word-break: break-word;
    }

    &__review-badge {
      @include badge(warning);
    }

    &__content {
      width: 100%;
      @include stack(4);
    }

    &__media {
      width: 100%;
      flex: 0 0 auto;
    }

    &__details {
      width: 100%;
      min-width: 0;
    }

    &__fields {
      @include detail-grid(240px);
    }

    &__field {
      @include detail-field;
    }

    &__label {
      @include detail-label;
    }

    &__value {
      @include detail-value;

      &--editable {
        @include flex($align: center);
        gap: space(2);
      }
    }

    &__edit {
      @include inline-button;
    }

    &__actions {
      width: 100%;
      padding-top: space(4);
      border-top: 1px solid var(--palette-border-10);
      @include row(2, flex-end);
    }

    &__action {
      min-width: 120px;

      &--approve {
        background-color: var(--palette-success);
      }

      // pushed to the start (right side in RTL), away from the other actions
      &--delete {
        @include button-outlined(error);
        margin-inline-end: auto;
      }
    }

    @include media-query(medium) {
      &__content {
        flex-direction: row;
        align-items: flex-start;
      }

      &__media {
        flex: 0 0 240px;
        width: 240px;
      }

      &__details {
        flex: 1;
      }
    }
  }
</style>
