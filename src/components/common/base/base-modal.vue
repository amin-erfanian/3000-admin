<template>
  <Teleport :to="teleportTo" :disabled="isTeleportDisabled">
    <Transition name="modal">
      <div v-if="modelValue" class="overlay" @click.self="closeModal">
        <dialog
          :open="modelValue"
          :style="{ width: width, height: height }"
          class="base-modal"
        >
          <header v-if="$slots.header || title" class="base-modal__header">
            <slot name="header">
              <span class="base-modal__header-title">{{ title }}</span>
            </slot>
            <!-- <base-svg-loader
              class="base-modal__header-close"
              name="close-sample"
              @click="closeModal"
            /> -->
          </header>
          <main class="base-modal__content">
            <slot />
          </main>
          <footer v-if="$slots.footer" class="base-modal__footer">
            <slot name="footer" />
          </footer>
        </dialog>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
  // import BaseSvgLoader from '@/components/common/base/base-svg-loader.vue';
  const props = defineProps({
    modelValue: {
      type: Boolean,
      required: true,
    },
    title: {
      type: String,
    },
    isTeleportDisabled: {
      type: Boolean,
      default: false,
    },
    teleportTo: {
      type: String,
      default: '#app',
    },
    width: {
      type: String,
      default: '700px',
    },
    height: {
      type: String,
      default: 'auto',
    },
  });

  const emit = defineEmits(['update:modelValue']);

  const closeModal = () => {
    emit('update:modelValue');
  };
</script>

<style lang="scss" scoped>
  .overlay {
    width: 100%;
    padding: space(4);
  }

  .base-modal {
    position: relative;
    max-width: 100%;
    max-height: 90vh;
    margin: auto;
    border: none;
    overflow: hidden;
    @include flex(column, $align: stretch);
    border-radius: $card-radius;
    color: var(--palette-text-on-main-20);
    background-color: var(--palette-surface);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16);
    transition: transform 0.2s ease;

    &__header {
      @include modal-header;
    }

    &__header-title {
      @include section-title;
    }

    &__content {
      @include modal-body;
    }

    &__footer {
      @include modal-footer;
    }
  }

  .modal-enter-active,
  .modal-leave-active {
    transition: opacity 0.2s ease;
  }

  .modal-enter-from,
  .modal-leave-to {
    opacity: 0;
  }
</style>
