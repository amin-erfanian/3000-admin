<template>
  <div class="warranty-details-card" dir="rtl">
    <div class="warranty-details-card__header">
      <div class="warranty-details-card__headline">
        <h3 class="warranty-details-card__title">
          {{ warranty.name || '—' }}
        </h3>
        <span v-if="warranty.nameEn" class="warranty-details-card__meta">
          ({{ warranty.nameEn }})
        </span>
      </div>

      <div class="warranty-details-card__header-end">
        <ProductStatusBadge :status="warranty.status || 'pending'" />
        <ManageActions
          edit-label="ویرایش گارانتی"
          delete-label="حذف گارانتی"
          :disabled="loading"
          @edit="emit('edit', warranty)"
          @delete="emit('delete', warranty)"
        />
      </div>
    </div>

    <div class="warranty-details-card__content">
      <div class="warranty-details-card__media">
        <div
          v-for="side in imageSides"
          :key="side.key"
          class="warranty-details-card__image"
        >
          <img
            v-if="warranty.images?.[side.key]"
            :src="warranty.images[side.key]"
            :alt="side.label"
          />
          <span v-else>{{ side.label }}: بدون تصویر</span>
        </div>
      </div>

      <div class="warranty-details-card__details">
        <div class="warranty-details-card__fields">
          <div class="warranty-details-card__field">
            <span class="warranty-details-card__label">مدت اعتبار</span>
            <span class="warranty-details-card__value">{{
              durationLabel
            }}</span>
          </div>

          <div class="warranty-details-card__field">
            <span class="warranty-details-card__label">تاریخ ثبت</span>
            <span class="warranty-details-card__value">{{
              formatDate(warranty.createdAt)
            }}</span>
          </div>

          <div
            class="warranty-details-card__field warranty-details-card__field--full"
          >
            <span class="warranty-details-card__label">توضیحات</span>
            <span class="warranty-details-card__value">{{
              warranty.description || '—'
            }}</span>
          </div>
        </div>

        <div v-if="isPending" class="warranty-details-card__actions">
          <BaseButton
            size="small"
            class="warranty-details-card__action warranty-details-card__action--approve"
            :disabled="loading"
            @click="emit('approve', { warrantyId })"
          >
            تایید گارانتی
          </BaseButton>
          <BaseButton
            size="small"
            variant="outlined"
            class="warranty-details-card__action warranty-details-card__action--reject"
            :disabled="loading"
            @click="emit('reject', { warrantyId })"
          >
            رد گارانتی
          </BaseButton>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue';

  import BaseButton from '@/components/common/base/base-button.vue';
  import ProductStatusBadge from '@/components/general/product-status-badge.vue';
  import ManageActions from '@/components/general/manage-actions.vue';

  const props = defineProps({
    warranty: {
      type: Object,
      required: true,
    },
    loading: {
      type: Boolean,
      default: false,
    },
  });

  const emit = defineEmits(['approve', 'reject', 'edit', 'delete']);

  const imageSides = [
    { key: 'front', label: 'روی کارت' },
    { key: 'back', label: 'پشت کارت' },
  ];

  const durationUnitLabels = { day: 'روز', month: 'ماه', year: 'سال' };

  const warrantyId = computed(() => props.warranty._id || props.warranty.id);
  const isPending = computed(() => props.warranty.status === 'pending');

  const durationLabel = computed(() => {
    const duration = props.warranty.duration;
    if (!duration?.value) return '—';
    const value = Number(duration.value).toLocaleString('fa-IR');
    return `${value} ${durationUnitLabels[duration.unit] ?? duration.unit}`;
  });

  const formatDate = (value) =>
    value ? new Date(value).toLocaleDateString('fa-IR') : '—';
</script>

<style lang="scss" scoped>
  .warranty-details-card {
    @include card;

    &__header {
      @include flex($justify: space-between, $align: center);
      gap: space(3);
    }

    &__headline {
      min-width: 0;
      @include row(2);
    }

    &__header-end {
      flex-shrink: 0;
      @include flex($align: center);
      gap: space(3);
    }

    &__title {
      @include typography(title-small);
      color: var(--palette-text-on-main-10);
    }

    &__meta {
      @include typography(body-medium);
      color: var(--palette-text-on-main-40);
      word-break: break-word;
    }

    &__content {
      width: 100%;
      @include stack(4);
    }

    &__media {
      @include flex($wrap: wrap);
      gap: space(3);
    }

    &__image {
      width: 160px;
      height: 112px;
      border: 1px solid var(--palette-border-10);
      border-radius: $control-radius;
      background-color: var(--palette-container-background);
      overflow: hidden;
      @include typography(body-small);
      color: var(--palette-text-on-main-40);
      @include flex($justify: center, $align: center);

      img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
    }

    &__details {
      width: 100%;
      min-width: 0;
      @include stack(4);
    }

    &__fields {
      @include detail-grid;
    }

    &__field {
      @include detail-field;

      &--full {
        grid-column: 1 / -1;
      }
    }

    &__label {
      @include detail-label;
    }

    &__value {
      @include detail-value;
    }

    &__actions {
      width: 100%;
      @include flex($align: center, $justify: flex-end);
      gap: space(2);
    }

    &__action {
      min-width: 120px;

      &--reject {
        @include button-outlined(error);
      }

      &--approve {
        background-color: var(--palette-success);
      }
    }

    @include media-query(medium) {
      &__content {
        flex-direction: row;
        align-items: flex-start;
      }

      &__media {
        flex: 0 0 auto;
      }

      &__details {
        flex: 1;
      }
    }
  }
</style>
