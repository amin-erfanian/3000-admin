<template>
  <div class="auth-layout">
    <div class="auth-layout__container">
      <div class="auth-layout__header"> فروشگاه 3000 </div>
      <main class="auth-layout__main">
        <slot />
        <div class="auth-layout__options-wrapper">
          <div class="auth-layout__option-text">
            <span class="line-through"></span>
            <p> نیاز به راهنمایی دارید؟ </p>
          </div>
          <div class="auth-layout__options">
            <span>راهنمای ثبت نام</span>
            <span>تماس با پشتیبانی</span>
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<style lang="scss" scoped>
  .auth-layout {
    width: 100%;
    min-height: 100vh;
    padding: space(4);
    @include flex($justify: center, $align: center);

    &__container {
      width: 100%;
      max-width: 420px;
      padding: space(8);
      border: 1px solid var(--palette-border-10);
      border-radius: $card-radius;
      background-color: var(--palette-surface);
      @include stack(6);
    }

    &__header {
      @include typography(title-large);
      text-align: center;
      color: var(--palette-text-on-main-10);
    }

    &__main {
      width: 100%;
      @include stack(6);
    }

    &__options-wrapper {
      width: 100%;
      @include stack(4);
    }

    &__option-text {
      position: relative;
      @include flex($align: center, $justify: center);

      p {
        z-index: 1;
        padding: 0 space(3);
        background-color: var(--palette-surface);
        @include typography(body-small);
        color: var(--palette-text-on-main-40);
      }

      .line-through {
        position: absolute;
        inset-inline: 0;
        top: 50%;
        height: 1px;
        background-color: var(--palette-border-10);
      }
    }

    &__options {
      @include row(6, center);
      @include typography(body-small);
      color: var(--palette-text-on-main-20);

      span {
        cursor: pointer;
      }
    }
  }
</style>
