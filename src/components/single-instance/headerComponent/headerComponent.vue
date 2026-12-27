<template>
  <header class="header">
    <div class="header__logo" @click="router.push(`/`)">
      <img src="@/assets/images/shop_outline.svg" alt="" />
      <div class="header__store-name">فروشگاه 3000</div>
    </div>

    <div class="header__actions">
      <div class="header__action-item logout">
        <span class="header__title" @click="handleLogout">خروج</span>
      </div>
    </div>
  </header>
</template>

<script setup>
  import useAdminStore from '@/stores/admin';
  const adminStore = useAdminStore();

  import { useRouter } from 'vue-router';
  const router = useRouter();

  const handleLogout = () => {
    adminStore.logout();
  };
</script>

<style lang="scss" scoped>
  .header {
    flex-shrink: 0;
    position: sticky;
    top: 0;
    z-index: 200;
    width: 100%;
    height: 64px;
    padding: 0 $page-padding;
    border-bottom: 1px solid var(--palette-border-10);
    background-color: var(--palette-surface);
    @include flex($align: center, $justify: space-between);
    gap: space(4);

    &__logo {
      @include flex($align: center);
      gap: space(2);
      cursor: pointer;

      img {
        width: 28px;
        height: 28px;
      }
    }

    &__store-name {
      @include typography(title-small);
      color: var(--palette-text-on-main-10);
    }

    &__actions {
      @include flex($align: center);
      gap: space(2);
    }

    &__title {
      @include button;
      @include button-neutral;
    }
  }
</style>
