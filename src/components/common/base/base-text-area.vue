<template>
  <div class="field">
    <textarea
      contenteditable
      v-model="fieldValue"
      :id="name"
      :name="name"
      class="field__textarea"
      rows="3"
      resize="vertical"
    />
    <label v-if="!fieldValue.length" :for="name" class="field__label">
      {{ label }}
    </label>
  </div>
</template>

<script setup>
  const props = defineProps({
    label: {
      type: String,
      default: '',
    },
    name: {
      type: String,
      required: true,
    },
  });

  const fieldValue = defineModel({ default: '' });
</script>

<style lang="scss" scoped>
  .field {
    @include field;
    position: relative;
    height: auto;
    padding: space(2) $control-padding;

    &__textarea {
      display: block;
      width: 100%;
      min-height: 72px;
      max-height: 200px;
      padding: 0;
      overflow-x: hidden;
      overflow-y: auto;
      background-color: transparent;
      color: var(--palette-text-on-main-10);
      resize: vertical;
      @include typography(body-medium);

      &:-webkit-autofill {
        -webkit-background-clip: text;
      }
    }

    &__label {
      position: absolute;
      top: space(2);
      right: $control-padding;
      pointer-events: none;
      @include typography(body-medium);
      color: var(--palette-disabled);
    }
  }
</style>
