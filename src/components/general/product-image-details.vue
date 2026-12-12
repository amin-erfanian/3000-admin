<template>
  <div class="image-details">
    <div
      v-for="detail in details"
      :key="detail.rejectionKey"
      class="image-details__card"
      :class="{
        'image-details__card--rejected': isRejected(detail.rejectionKey),
      }"
    >
      <div class="image-details__head">
        <a
          :href="detail.url"
          target="_blank"
          rel="noopener"
          class="image-details__thumb"
        >
          <img
            :src="detail.url || PRODUCT_IMAGE_PLACEHOLDER"
            :alt="detail.alt || imageLabel(detail)"
            @error="onProductImageError"
          />
        </a>

        <div class="image-details__title">
          <span class="image-details__name">{{ imageLabel(detail) }}</span>
          <div class="image-details__tags">
            <span v-if="detail.isMain" class="image-details__tag">اصلی</span>
            <span
              v-if="detail.needsReview"
              class="image-details__tag image-details__tag--warning"
              >احتمال تاری</span
            >
            <span
              v-if="detail.legacy"
              class="image-details__tag image-details__tag--muted"
              >فرمت قدیمی</span
            >
            <span
              v-if="detail.missing"
              class="image-details__tag image-details__tag--error"
              >فایل پیدا نشد</span
            >
          </div>
        </div>

        <RejectToggle
          v-if="canReject"
          class="image-details__toggle"
          :active="isRejected(detail.rejectionKey)"
          @toggle="emit('toggle', detail)"
        />
      </div>

      <dl class="image-details__rows">
        <div class="image-details__row">
          <dt>فرمت فایل اصلی</dt>
          <dd>{{ formatName(detail.original?.format) }}</dd>
        </div>
        <div class="image-details__row">
          <dt>ابعاد فایل اصلی</dt>
          <dd>{{ formatDimensions(detail.original) }}</dd>
        </div>
        <div class="image-details__row">
          <dt>حجم فایل اصلی</dt>
          <dd>{{ formatBytes(detail.original?.bytes) }}</dd>
        </div>
        <div
          v-for="size in VARIANT_SIZES"
          v-show="detail.variants?.[size.key]"
          :key="size.key"
          class="image-details__row"
        >
          <dt>{{ size.label }}</dt>
          <dd>
            {{ formatName(detail.variants?.[size.key]?.format) }} ·
            {{ formatDimensions(detail.variants?.[size.key]) }} ·
            {{ formatBytes(detail.variants?.[size.key]?.bytes) }}
          </dd>
        </div>
        <div v-if="detail.sharpness !== null" class="image-details__row">
          <dt>میزان وضوح</dt>
          <dd>{{ formatNumber(detail.sharpness, 2) }}</dd>
        </div>
        <div class="image-details__row">
          <dt>متن جایگزین (alt)</dt>
          <dd>{{ detail.alt || '—' }}</dd>
        </div>
        <div class="image-details__row">
          <dt>تاریخ آپلود</dt>
          <dd>{{ formatDate(detail.uploadedAt) }}</dd>
        </div>
      </dl>
    </div>
  </div>
</template>

<script setup>
  import RejectToggle from '@/components/general/reject-toggle.vue';
  import {
    PRODUCT_IMAGE_PLACEHOLDER,
    onProductImageError,
  } from '@/utilities/product-image.utilities';

  // `details`: the product's `imageDetails` from GET /admin/products/:id
  defineProps({
    details: { type: Array, default: () => [] },
    canReject: { type: Boolean, default: false },
    isRejected: { type: Function, default: () => false },
  });

  const emit = defineEmits(['toggle']);

  const VARIANT_SIZES = [
    { key: 'sm', label: 'نسخه کوچک' },
    { key: 'md', label: 'نسخه متوسط' },
    { key: 'lg', label: 'نسخه بزرگ' },
  ];

  const FORMAT_NAMES = { jpeg: 'JPG', png: 'PNG', webp: 'WebP' };

  const imageLabel = (detail) => `تصویر ${formatNumber(detail.index + 1)}`;

  const formatNumber = (value, digits = 0) =>
    Number(value).toLocaleString('fa-IR', { maximumFractionDigits: digits });

  const formatName = (format) =>
    format ? FORMAT_NAMES[format] || format.toUpperCase() : '—';

  const formatDimensions = (info) =>
    info?.width && info?.height
      ? `${formatNumber(info.width)} × ${formatNumber(info.height)} پیکسل`
      : '—';

  const formatBytes = (bytes) => {
    if (typeof bytes !== 'number') return '—';
    if (bytes < 1024) return `${formatNumber(bytes)} بایت`;
    if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024, 1)} کیلوبایت`;
    return `${formatNumber(bytes / (1024 * 1024), 2)} مگابایت`;
  };

  const formatDate = (value) =>
    value
      ? new Intl.DateTimeFormat('fa-IR', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(value))
      : '—';
</script>

<style scoped lang="scss">
  .image-details {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: space(3);
    width: 100%;

    &__card {
      @include flex(column);
      gap: space(2);
      padding: space(3);
      border: 1px solid var(--palette-border-10);
      border-radius: $radius-1x;
      background: rgba(var(--palette-background-rgb), 0.65);
      transition: border-color 0.15s ease;

      &--rejected {
        border-color: var(--palette-error);
        background: rgba(var(--palette-error-rgb), 0.04);
      }
    }

    &__head {
      @include flex($align: center);
      gap: space(2);
    }

    &__thumb {
      flex-shrink: 0;
      width: 64px;
      height: 64px;
      border-radius: $radius-1x;
      border: 1px solid var(--palette-border-10);
      overflow: hidden;
      background: #fff;

      img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        display: block;
      }
    }

    &__title {
      flex: 1;
      min-width: 0;
      @include flex(column);
      gap: space(1);
    }

    &__name {
      @include typography(label-medium);
      font-weight: 700;
      color: var(--palette-text-on-main-10);
    }

    &__tags {
      @include flex($align: center, $wrap: wrap);
      gap: space(1);
    }

    &__tag {
      @include typography(label-small);
      padding: 1px 8px;
      border-radius: 999px;
      white-space: nowrap;
      color: var(--palette-primary);
      background: rgba(var(--palette-primary-rgb), 0.12);

      &--warning {
        color: #8a5a00;
        background: #fff4d6;
      }

      &--muted {
        color: var(--palette-text-on-main-30);
        background: var(--palette-border-10);
      }

      &--error {
        color: var(--palette-error);
        background: rgba(var(--palette-error-rgb), 0.1);
      }
    }

    &__toggle {
      flex-shrink: 0;
    }

    &__rows {
      @include flex(column);
      gap: space(1);
      margin: 0;
    }

    &__row {
      @include flex($align: baseline, $justify: space-between);
      gap: space(2);

      dt {
        @include typography(label-small);
        color: var(--palette-text-on-main-40);
        white-space: nowrap;
      }

      dd {
        @include typography(body-small);
        margin: 0;
        color: var(--palette-text-on-main-20);
        text-align: left;
        word-break: break-word;
      }
    }
  }
</style>
