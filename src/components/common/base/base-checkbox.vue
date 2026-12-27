<template>
  <div class="check-box">
    <input
      class="check-box__icon"
      type="checkbox"
      :value="value"
      v-model="options"
      :name="name"
      :id="name"
    />
    <label :for="name" class="check-box__text">
      <slot />
    </label>
  </div>
</template>

<script setup>
  const props = defineProps({
    value: {
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
  });

  const options = defineModel();
</script>

<style lang="scss" scoped>
  .check-box {
    @include flex($align: center);
    gap: space(2);

    &__text {
      @include typography(body-medium);
      color: var(--palette-text-on-main-10);
      cursor: pointer;
      white-space: nowrap;
    }
  }
</style>
