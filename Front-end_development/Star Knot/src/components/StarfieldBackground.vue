<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { createStarfield, type StarfieldController } from '@/utils/starfield'

const canvasRef = ref<HTMLCanvasElement | null>(null)
let controller: StarfieldController | null = null

onMounted(() => {
  if (!canvasRef.value) return
  controller = createStarfield(canvasRef.value)
})

onBeforeUnmount(() => {
  controller?.destroy()
  controller = null
})
</script>

<template>
  <div class="starfield" aria-hidden="true">
    <div class="starfield__nebula starfield__nebula--violet"></div>
    <div class="starfield__nebula starfield__nebula--cyan"></div>
    <div class="starfield__nebula starfield__nebula--rose"></div>
    <canvas ref="canvasRef" class="starfield__canvas"></canvas>
    <div class="starfield__vignette"></div>
  </div>
</template>

<style scoped>
.starfield {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background: radial-gradient(120% 90% at 50% 0%, #111740 0%, #080b1f 44%, #04050f 100%);
}

.starfield__canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.starfield__nebula {
  position: absolute;
  border-radius: 50%;
  filter: blur(70px);
  mix-blend-mode: screen;
  will-change: transform;
}

.starfield__nebula--violet {
  width: 64vmax;
  height: 64vmax;
  left: -20vmax;
  top: -24vmax;
  background: radial-gradient(circle at 50% 50%, rgba(116, 92, 255, 0.34), rgba(116, 92, 255, 0) 68%);
  animation: nebula-violet 32s ease-in-out infinite alternate;
}

.starfield__nebula--cyan {
  width: 54vmax;
  height: 54vmax;
  right: -18vmax;
  top: 6vh;
  background: radial-gradient(circle at 50% 50%, rgba(48, 156, 255, 0.24), rgba(48, 156, 255, 0) 68%);
  animation: nebula-cyan 40s ease-in-out infinite alternate;
}

.starfield__nebula--rose {
  width: 46vmax;
  height: 46vmax;
  left: 22vw;
  bottom: -26vmax;
  background: radial-gradient(circle at 50% 50%, rgba(255, 92, 176, 0.18), rgba(255, 92, 176, 0) 68%);
  animation: nebula-rose 46s ease-in-out infinite alternate;
}

.starfield__vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(120% 100% at 50% 45%, transparent 38%, rgba(2, 3, 10, 0.58) 100%);
}

@keyframes nebula-violet {
  from {
    transform: translate3d(0, 0, 0) scale(1);
  }
  to {
    transform: translate3d(8vmax, 6vmax, 0) scale(1.12);
  }
}

@keyframes nebula-cyan {
  from {
    transform: translate3d(0, 0, 0) scale(1.05);
  }
  to {
    transform: translate3d(-7vmax, 8vmax, 0) scale(0.94);
  }
}

@keyframes nebula-rose {
  from {
    transform: translate3d(0, 0, 0) scale(0.96);
  }
  to {
    transform: translate3d(6vmax, -7vmax, 0) scale(1.08);
  }
}

@media (prefers-reduced-motion: reduce) {
  .starfield__nebula {
    animation: none;
  }
}
</style>
