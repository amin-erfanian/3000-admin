<template>
  <span
    class="seller-avatar"
    :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.4}px` }"
  >
    <img
      v-if="src && !hasError"
      :src="src"
      alt=""
      @error="hasError = true"
    />
    <span v-else>{{ initial }}</span>
  </span>
</template>

<script setup>
  import { computed, ref, watch } from 'vue';
  import { sellerLogoUrl } from '@/constants/seller.constants';

  const props = defineProps({
    logo: { type: String, default: '' },
    title: { type: String, default: '' },
    size: { type: Number, default: 40 },
  });

  const hasError = ref(false);
  const src = computed(() => sellerLogoUrl(props.logo));
  // A new logo gets another chance to load
  watch(src, () => (hasError.value = false));

  const initial = computed(() => props.title?.trim()?.[0] || '؟');
</script>

<style lang="scss" scoped>
  .seller-avatar {
    flex-shrink: 0;
    @include flex($align: center, $justify: center);
    border-radius: $circle;
    overflow: hidden;
    border: 1px solid var(--palette-border-10);
    background-color: var(--palette-surface-variant);
    color: var(--palette-text-on-main-30);
    font-weight: 700;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      background-color: var(--palette-surface);
    }
  }
</style>
