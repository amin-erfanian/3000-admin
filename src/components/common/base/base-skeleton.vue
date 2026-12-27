<template>
  <div
    class="skeleton"
    :style="{
      width: fullWidth ? '100%' : width,
      height: height,
      borderRadius: radius,
    }"
  ></div>
</template>

<script>
  export default {
    props: {
      width: {
        type: String,
        default: '100px',
      },
      height: {
        type: String,
        default: '16px',
      },
      radius: {
        type: String,
        default: '8px',
      },
      fullWidth: {
        type: Boolean,
        default: false,
      },
    },
  };
</script>

<style lang="scss" scoped>
  .skeleton {
    display: inline-block; /* Allows width to respect content flow */
    background-color: var(--palette-skeleton-container);
    animation: pulse 1.5s ease-in-out infinite;
  }

  @keyframes pulse {
    50% {
      opacity: 0.5;
    }
  }
</style>
