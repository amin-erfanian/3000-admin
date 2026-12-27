<template>
  <Teleport :to="teleportTo" :disabled="isTeleportDisabled">
    <Transition name="overlay">
      <div v-if="modelValue" class="overlay" @click.self="closeBottomSheet">
        <div
          class="bottom-sheet"
          :style="{
            height: height,
            borderRadius: !isRounded ? '0' : '',
          }"
        >
          <header v-if="$slots.header || title" class="bottom-sheet__header">
            <slot name="header">
              <span class="bottom-sheet__header-title">
                {{ title }}
              </span>
              <div @click="closeBottomSheet" class="bottom-sheet__icon-wrapper">
                <base-icon iconName="close-circle" class="bottom-sheet__icon" />
              </div>
            </slot>
          </header>

          <main
            class="bottom-sheet__content"
            :class="{ noscroll: noScrollBar }"
          >
            <slot />
          </main>

          <footer v-if="$slots.footer" class="bottom-sheet__footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
  import { ref } from 'vue';
  import BaseIcon from '@/components/common/base/base-icon.vue';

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
    height: {
      type: String,
      default: 'auto',
    },
    noScrollBar: {
      type: Boolean,
      default: true,
    },
    barColor: {
      type: String,
      default: '',
    },
    hasHandle: {
      type: Boolean,
      default: true,
    },
    isRounded: {
      type: Boolean,
      default: true,
    },
  });

  const emit = defineEmits(['update:modelValue']);

  const closeBottomSheet = () => {
    emit('update:modelValue', false);
  };
</script>

<style lang="scss" scoped>
  .overlay {
    padding: 0;
  }

  .bottom-sheet {
    position: relative;
    width: 100%;
    max-height: 100%;
    margin-top: auto;
    overflow: hidden;
    @include flex(column, $align: stretch);
    border-radius: $radius-3x $radius-3x 0 0;
    background-color: var(--palette-surface);
    transition: transform 0.3s ease;

    &__header {
      @include modal-header;
      padding: space(3) space(4);
    }

    &__header-title {
      @include section-title;
    }

    &__content {
      @include modal-body;
      padding: space(4);
      overflow-x: hidden;

      &.noscroll {
        @include hide-scrollbar();
      }
    }

    &__footer {
      @include modal-footer;
      padding: space(3) space(4);
    }

    &__icon-wrapper {
      @include icon-button;
    }

    &__icon {
      width: 24px;
      height: 24px;
    }
  }

  .overlay-leave-to,
  .overlay-enter-from {
    opacity: 0;
  }

  .overlay-enter-from .bottom-sheet,
  .overlay-leave-to .bottom-sheet {
    transform: translateY(100%);
  }
</style>
