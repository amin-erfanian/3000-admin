<template>
  <span :class="badgeClass">
    {{ label }}
  </span>
</template>

<script setup>
  import { computed } from 'vue';

  const props = defineProps({
    status: {
      type: String,
      required: true,
    },
  });

  // statuses shared by the product and brand models
  const config = {
    approved: {
      label: 'تایید شده',
      class: 'status-badge--success',
    },
    pending: {
      label: 'در انتظار تایید',
      class: 'status-badge--warning',
    },
    rejected: {
      label: 'رد شده',
      class: 'status-badge--error',
    },
    draft: {
      label: 'پیش‌نویس',
      class: 'status-badge--neutral',
    },
  };

  const badge = computed(
    () =>
      config[props.status] || {
        label: props.status,
        class: 'status-badge--neutral',
      },
  );

  const label = computed(() => badge.value.label);
  const badgeClass = computed(() => `status-badge ${badge.value.class}`);
</script>

<style lang="scss" scoped>
  .status-badge {
    @include badge;

    &--success {
      @include badge-tone(success);
    }

    &--warning {
      @include badge-tone(warning);
    }

    &--error {
      @include badge-tone(error);
    }

    &--neutral {
      @include badge-tone(neutral);
    }
  }
</style>
