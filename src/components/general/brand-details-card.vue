<template>
  <div class="brand-details-card" dir="rtl">
    <div class="brand-details-card__header">
      <h3 class="brand-details-card__title">
        {{ brand.titleFa || '—' }}
      </h3>
      <span v-if="brand.titleEn" class="brand-details-card__meta-id">
        ({{ brand.titleEn }})
      </span>

      <ProductStatusBadge :status="brand.status || 'draft'" />

      <span
        v-if="isNewBrand"
        class="brand-details-card__type brand-details-card__type--create"
      >
        برند جدید
      </span>
      <span
        v-if="pendingRequestCount"
        class="brand-details-card__type brand-details-card__type--add-category"
      >
        افزودن به دسته‌بندی
      </span>

      <ManageActions
        class="brand-details-card__manage"
        edit-label="ویرایش برند"
        delete-label="حذف برند"
        @edit="emit('edit', brand)"
        @delete="emit('delete', brand)"
      />
    </div>

    <p v-if="isNewBrand" class="brand-details-card__summary">
      این برند وجود ندارد. با تایید، برند ساخته شده و به دسته‌بندی‌های آن اضافه
      می‌شود؛ رد کردن، کل درخواست را رد می‌کند.
    </p>
    <p v-else-if="pendingRequestCount" class="brand-details-card__summary">
      این برند از قبل وجود دارد. فقط افزودن آن به دسته‌بندی‌های درخواستی بررسی
      می‌شود و رد کردن، به خود برند آسیبی نمی‌زند.
    </p>

    <div class="brand-details-card__content">
      <div class="brand-details-card__media">
        <div v-if="logoSrc" class="brand-details-card__logo">
          <img :src="logoSrc" :alt="brand.titleFa || 'لوگو برند'" />
        </div>
        <div
          v-else
          class="brand-details-card__logo brand-details-card__logo--empty"
        >
          <span>بدون لوگو</span>
        </div>
      </div>

      <div class="brand-details-card__details">
        <div class="brand-details-card__fields">
          <div class="brand-details-card__field">
            <span class="brand-details-card__label">عنوان فارسی</span>
            <span class="brand-details-card__value">{{
              brand.titleFa || '—'
            }}</span>
          </div>

          <div class="brand-details-card__field">
            <span class="brand-details-card__label">عنوان انگلیسی</span>
            <span class="brand-details-card__value">{{
              brand.titleEn || '—'
            }}</span>
          </div>

          <div class="brand-details-card__field">
            <span class="brand-details-card__label">شناسه (slug)</span>
            <span class="brand-details-card__value" dir="ltr">{{
              brand.slug || '—'
            }}</span>
          </div>

          <div class="brand-details-card__field">
            <span class="brand-details-card__label">دسته‌بندی‌ها</span>
            <span class="brand-details-card__value">{{
              categoryNames(brand.categories)
            }}</span>
          </div>

          <!-- Sellers who asked for the brand itself; seeded brands have none. Category requesters show on each request. -->
          <div
            v-if="brand.sellers?.length"
            class="brand-details-card__field"
          >
            <span class="brand-details-card__label">فروشنده‌های ثبت‌کننده</span>
            <span class="brand-details-card__value">{{
              sellerNames(brand.sellers)
            }}</span>
          </div>

          <div
            v-if="brand.status === 'rejected' && brand.rejectionReason?.message"
            class="brand-details-card__field"
          >
            <span class="brand-details-card__label">دلیل رد</span>
            <span
              class="brand-details-card__value brand-details-card__value--error"
              >{{ brand.rejectionReason.message }}</span
            >
          </div>
        </div>

        <div v-if="isNewBrand" class="brand-details-card__actions">
          <BaseButton
            size="small"
            class="brand-details-card__action brand-details-card__action--approve"
            @click="approveBrand"
          >
            تایید برند
          </BaseButton>
          <BaseButton
            size="small"
            variant="outlined"
            class="brand-details-card__action brand-details-card__action--reject"
            @click="showRejectionModal = true"
          >
            رد برند
          </BaseButton>
        </div>

        <div
          v-if="brand.categoryRequests?.length"
          class="brand-details-card__requests"
        >
          <span class="brand-details-card__label">
            درخواست‌های افزودن به دسته‌بندی
          </span>
          <div
            v-for="request in brand.categoryRequests"
            :key="request._id"
            class="brand-details-card__request"
          >
            <div class="brand-details-card__request-info">
              <span class="brand-details-card__value">
                افزودن به دسته‌بندی «{{ request.category?.titleFa || '—' }}»
              </span>
              <span class="brand-details-card__label">
                درخواست‌دهنده: {{ sellerNames(request.sellers) }}
              </span>
              <span
                v-if="request.status === 'rejected' && request.rejectionReason"
                class="brand-details-card__label brand-details-card__value--error"
              >
                دلیل رد: {{ request.rejectionReason }}
              </span>
            </div>

            <ProductStatusBadge
              v-if="request.status !== 'pending'"
              :status="request.status"
            />
            <div v-else class="brand-details-card__request-actions">
              <BaseButton
                size="small"
                class="brand-details-card__action brand-details-card__action--approve"
                @click="approveCategory(request)"
              >
                تایید
              </BaseButton>
              <BaseButton
                size="small"
                variant="outlined"
                class="brand-details-card__action brand-details-card__action--reject"
                @click="rejectingRequest = request"
              >
                رد
              </BaseButton>
            </div>
          </div>
        </div>
      </div>
    </div>

    <BrandRejectionModal
      v-model="showRejectionModal"
      :brand="brand"
      :property-options="rejectionPropertyOptions"
      @submit="submitRejection"
    />

    <BrandRejectionModal
      v-model="showCategoryRejectionModal"
      :brand="brand"
      :with-properties="false"
      title="رد افزودن به دسته‌بندی"
      :hint-label="`دلیل رد افزودن برند به دسته‌بندی «${rejectingRequest?.category?.titleFa ?? ''}»`"
      @submit="submitCategoryRejection"
    />
  </div>
</template>

<script setup>
  import { computed, ref } from 'vue';

  import BaseButton from '@/components/common/base/base-button.vue';
  import ProductStatusBadge from '@/components/general/product-status-badge.vue';
  import ManageActions from '@/components/general/manage-actions.vue';
  import BrandRejectionModal from '@/components/general/brand-rejection-modal.vue';

  const props = defineProps({
    // From GET /admin/brands: `categoryRequests` holds only the requests matching the status filter
    brand: {
      type: Object,
      required: true,
    },
  });
  const emit = defineEmits([
    'approve',
    'reject',
    'approve-category',
    'reject-category',
    'edit',
    'delete',
  ]);

  const showRejectionModal = ref(false);

  // A pending brand is a new brand waiting to be approved or rejected as a whole
  const isNewBrand = computed(() => props.brand.status === 'pending');
  const pendingRequestCount = computed(
    () =>
      (props.brand.categoryRequests ?? []).filter(
        (request) => request.status === 'pending',
      ).length,
  );

  // Category request currently being rejected; its modal is open while set
  const rejectingRequest = ref(null);
  const showCategoryRejectionModal = computed({
    get: () => !!rejectingRequest.value,
    set: (open) => {
      if (!open) rejectingRequest.value = null;
    },
  });

  const categoryNames = (categories = []) =>
    categories.map((category) => category?.titleFa).filter(Boolean).join('، ') ||
    '—';

  const sellerNames = (sellers = []) =>
    sellers
      .map((seller) => seller?.title || seller?.code)
      .filter(Boolean)
      .join('، ') || '—';

  const rejectionPropertyOptions = computed(() => [
    { name: 'عنوان فارسی', value: 'titleFa' },
    { name: 'عنوان انگلیسی', value: 'titleEn' },
    { name: 'لوگو', value: 'logo' },
  ]);

  const logoSrc = computed(() => {
    const logo = props.brand.logo;

    if (!logo) return null;
    if (typeof logo === 'string') return logo;

    return logo.src || logo.url || logo.path || null;
  });

  const approveBrand = () => {
    emit('approve', {
      brandId: props.brand._id || props.brand.id,
    });
  };

  const submitRejection = ({ selectedProperties, hint }) => {
    emit('reject', {
      brandId: props.brand._id || props.brand.id,
      reason: hint,
      propertyKeys: selectedProperties.map((item) => item.value),
    });
  };

  const approveCategory = (request) => {
    emit('approve-category', {
      brandId: props.brand._id || props.brand.id,
      requestId: request._id,
    });
  };

  const submitCategoryRejection = ({ hint }) => {
    emit('reject-category', {
      brandId: props.brand._id || props.brand.id,
      requestId: rejectingRequest.value._id,
      reason: hint,
    });
  };
</script>

<style scoped lang="scss">
  .brand-details-card {
    width: 100%;
    padding: space(4);
    border: 1px solid var(--palette-border-10);
    border-radius: $radius-2x;
    background: var(--palette-background);
    @include flex(column);
    gap: space(3);

    &__manage {
      margin-inline-start: auto;
    }

    &__header {
      @include flex($justify: space-between, $align: center);
      gap: space(2);
    }

    &__title {
      @include typography(title-medium);
      color: var(--palette-text-on-main-10);
      margin: 0;
    }

    &__meta-id {
      @include typography(label-medium);
      color: var(--palette-text-on-main-30);
      word-break: break-all;
    }

    &__type {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;

      &--create {
        color: var(--palette-warning);
        background: color-mix(in srgb, var(--palette-warning) 15%, transparent);
      }

      &--add-category {
        color: var(--palette-primary);
        background: color-mix(in srgb, var(--palette-primary) 12%, transparent);
      }
    }

    &__summary {
      margin: 0;
      @include typography(body-small);
      color: var(--palette-text-on-main-30);
    }

    &__requests {
      width: 100%;
      @include flex(column);
      gap: space(2);
      margin-top: auto;
    }

    &__request {
      width: 100%;
      @include flex($align: center, $justify: space-between, $wrap: wrap);
      gap: space(2);
      padding: space(2);
      border: 1px dashed var(--palette-border-10);
      border-radius: $radius-1x;
    }

    &__request-info {
      @include flex(column);
      gap: space(1);
    }

    &__request-actions {
      @include flex($align: center);
      gap: space(2);
    }

    &__content {
      width: 100%;
      @include flex(column);
      gap: space(3);
    }

    &__media {
      width: 100%;
      flex: 0 0 auto;
    }

    &__logo {
      width: 100%;
      max-width: 280px;
      height: 220px;
      border: 1px solid var(--palette-border-10);
      border-radius: $radius-2x;
      background: rgba(var(--palette-background-rgb), 0.5);
      overflow: hidden;
      @include flex($justify: center, $align: center);

      img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }

      &--empty {
        color: var(--palette-text-on-main-40);
        @include typography(body-small);
      }
    }

    &__details {
      width: 100%;
      @include flex(column);
      gap: space(2);
    }

    &__fields {
      width: 100%;
      @include flex(column);
      gap: space(2);
      flex: 1;
    }

    &__field {
      width: 100%;
      flex: none;
      border: 1px solid var(--palette-border-10);
      border-radius: $radius-1x;
      padding: space(2);
      @include flex(column);
      gap: space(1);
      background: rgba(var(--palette-background-rgb), 0.65);
    }

    &__label {
      @include typography(label-small);
      color: var(--palette-text-on-main-40);
    }

    &__value {
      @include typography(body-medium);
      color: var(--palette-text-on-main-20);
      word-break: break-word;

      &--error {
        color: var(--palette-error);
      }
    }

    &__actions {
      width: 100%;
      @include flex($align: center, $justify: flex-end);
      gap: space(2);
      margin-top: auto;
    }

    &__action {
      min-width: 120px;

      &--reject {
        color: var(--palette-error);
        border-color: var(--palette-error);
      }

      &--approve {
        background-color: var(--palette-success);
      }
    }
  }

  @include media-query(medium) {
    .brand-details-card {
      &__content {
        @include flex(row);
        align-items: flex-start;
      }

      &__media {
        width: 280px;
        flex: 0 0 280px;
      }

      // Fields stay one under another (set above), so a long value only grows its own box
      &__details {
        flex: 1;
        min-width: 0;
        align-self: stretch;
      }
    }
  }
</style>
