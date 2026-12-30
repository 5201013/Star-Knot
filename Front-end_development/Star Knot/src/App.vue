<script setup lang="ts">
import AuthCard from '@/components/AuthCard.vue'
import StarfieldBackground from '@/components/StarfieldBackground.vue'
</script>

<template>
  <div class="app">
    <StarfieldBackground />
    <main class="app__main">
      <div class="app__stage">
        <AuthCard />
      </div>
      <p class="app__footer">STAR KNOT · 在星海之间，结下你的故事</p>
    </main>
  </div>
</template>

<style scoped>
.app {
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}

.app__main {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 18px 26px;
}

.app__stage {
  margin-block: auto;
  width: 100%;
  display: flex;
  justify-content: center;
}

.app__footer {
  margin: 22px 0 0;
  font-size: 12px;
  letter-spacing: 0.16em;
  text-align: center;
  color: rgba(160, 174, 214, 0.55);
}
</style>
