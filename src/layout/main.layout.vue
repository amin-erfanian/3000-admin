<template>
  <div class="main-layout">
    <HeaderComponent />
    <div class="main-layout__body">
      <SidebarComponent class="main-layout__sidebar" />
      <main ref="mainScroll" class="main-layout__main">
        <div class="main-layout__content">
          <slot />
        </div>
      </main>
    </div>
  </div>
</template>

<script setup>
  import { provide, ref } from 'vue';

  import HeaderComponent from '@/components/single-instance/headerComponent/headerComponent.vue';
  import SidebarComponent from '@/components/single-instance/sidebar-component.vue';

  const mainScroll = ref(null);
  provide('mainScroll', mainScroll);
</script>

<style lang="scss" scoped>
  .main-layout {
    width: 100%;
    height: 100%;
    min-height: 100vh;
    overflow: hidden;
    @include flex($dir: column, $align: stretch);

    &__body {
      width: 100%;
      flex: 1;
      min-height: 0;
      overflow: hidden;
      @include flex($align: stretch);
    }

    &__sidebar {
      flex-shrink: 0;
    }

    &__main {
      flex: 1;
      // lets wide tables scroll inside their own box instead of stretching the page
      min-width: 0;
      overflow-y: auto;
      @include flex($dir: column, $align: stretch);
      background-color: var(--palette-background);
      -webkit-overflow-scrolling: touch;
    }

    &__content {
      flex-grow: 1;
      width: 100%;
      padding: $page-padding;
    }
  }
</style>
