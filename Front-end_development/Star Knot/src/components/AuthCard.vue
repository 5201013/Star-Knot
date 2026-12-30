<script setup lang="ts">
import { computed, ref } from 'vue'
import LoginForm from '@/components/LoginForm.vue'
import RegisterForm from '@/components/RegisterForm.vue'
import WelcomePanel from '@/components/WelcomePanel.vue'
import {
  clearSession,
  loadSession,
  saveSession,
  type LoginResult,
  type StoredSession,
} from '@/api/auth'

type Mode = 'login' | 'register'

const mode = ref<Mode>('login')
const session = ref<StoredSession | null>(loadSession())
const notice = ref('')
const loginUsername = ref('')

const heading = computed(() => {
  if (session.value) return '欢迎回来'
  return mode.value === 'login' ? '欢迎回到星海' : '在此结下星缘'
})

const subheading = computed(() => {
  if (session.value) return '你的星轨已重新点亮'
  return mode.value === 'login'
    ? '登录 Star Knot 账号，继续未完的旅程'
    : '创建属于你的账号，让每一次相遇都有迹可循'
})

function switchMode(next: Mode): void {
  if (mode.value === next) return
  mode.value = next
  notice.value = ''
}

function handleLoginSuccess(result: LoginResult): void {
  session.value = saveSession(result)
  notice.value = ''
}

function handleRegistered(username: string): void {
  loginUsername.value = username
  notice.value = '注册成功，请使用新账号登录'
  mode.value = 'login'
}

function handleLogout(): void {
  clearSession()
  session.value = null
  notice.value = ''
  mode.value = 'login'
}
</script>

<template>
  <section class="auth-card" aria-labelledby="auth-heading">
    <div class="auth-card__glow" aria-hidden="true"></div>

    <header class="auth-header">
      <div class="brand">
        <span class="brand__mark" aria-hidden="true">
          <svg viewBox="0 0 64 64" fill="none">
            <defs>
              <linearGradient id="sk-brand-gradient" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
                <stop offset="0" stop-color="#9d8cff" />
                <stop offset="0.55" stop-color="#6bc6ff" />
                <stop offset="1" stop-color="#ff9fd4" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="29" stroke="url(#sk-brand-gradient)" stroke-opacity="0.28" />
            <path
              d="M32 8 L44 52.78 L11.22 20 L56 32 L11.22 44 L44 11.22 L32 56 L20 11.22 L52.78 44 L8 32 L52.78 20 L20 52.78 Z"
              stroke="url(#sk-brand-gradient)"
              stroke-width="1.5"
              stroke-linejoin="round"
            />
          </svg>
        </span>
        <div class="brand__text">
          <span class="brand__name">STAR KNOT</span>
          <span class="brand__cn">星之结</span>
        </div>
      </div>
      <h1 id="auth-heading" class="auth-heading">{{ heading }}</h1>
      <p class="auth-subheading">{{ subheading }}</p>
    </header>

    <template v-if="!session">
      <div class="auth-tabs" role="tablist" aria-label="登录或注册">
        <span
          class="auth-tabs__thumb"
          :class="{ 'auth-tabs__thumb--right': mode === 'register' }"
          aria-hidden="true"
        ></span>
        <button
          id="tab-login"
          type="button"
          role="tab"
          class="auth-tabs__btn"
          :class="{ 'is-active': mode === 'login' }"
          :aria-selected="mode === 'login'"
          aria-controls="auth-panel"
          @click="switchMode('login')"
        >
          登录
        </button>
        <button
          id="tab-register"
          type="button"
          role="tab"
          class="auth-tabs__btn"
          :class="{ 'is-active': mode === 'register' }"
          :aria-selected="mode === 'register'"
          aria-controls="auth-panel"
          @click="switchMode('register')"
        >
          注册
        </button>
      </div>

      <div
        id="auth-panel"
        class="auth-panel"
        role="tabpanel"
        :aria-labelledby="mode === 'login' ? 'tab-login' : 'tab-register'"
      >
        <Transition name="form" mode="out-in">
          <LoginForm
            v-if="mode === 'login'"
            key="login"
            :initial-username="loginUsername"
            :notice="notice"
            @success="handleLoginSuccess"
            @switch="switchMode('register')"
          />
          <RegisterForm v-else key="register" @registered="handleRegistered" @switch="switchMode('login')" />
        </Transition>
      </div>
    </template>

    <Transition v-else name="form" mode="out-in" appear>
      <WelcomePanel key="welcome" :session="session" @logout="handleLogout" />
    </Transition>
  </section>
</template>

<style scoped>
.auth-card {
  position: relative;
  width: min(100%, 470px);
  padding: 34px 34px 30px;
  border-radius: 26px;
  border: 1px solid rgba(148, 166, 255, 0.16);
  background: linear-gradient(165deg, rgba(26, 32, 68, 0.72), rgba(9, 12, 30, 0.82) 60%);
  backdrop-filter: blur(22px) saturate(140%);
  -webkit-backdrop-filter: blur(22px) saturate(140%);
  box-shadow:
    0 36px 90px -28px rgba(0, 0, 0, 0.85),
    0 0 70px -24px rgba(108, 92, 231, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.07);
  overflow: hidden;
  animation: card-in 0.7s cubic-bezier(0.22, 0.8, 0.3, 1) both;
}

.auth-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(160, 150, 255, 0.65),
    rgba(100, 200, 255, 0.55),
    transparent
  );
  pointer-events: none;
}

.auth-card__glow {
  position: absolute;
  width: 320px;
  height: 320px;
  top: -160px;
  right: -120px;
  background: radial-gradient(circle, rgba(108, 92, 231, 0.32), transparent 68%);
  filter: blur(10px);
  pointer-events: none;
}

@keyframes card-in {
  from {
    opacity: 0;
    transform: translateY(22px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.auth-header {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 22px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
}

.brand__mark {
  width: 38px;
  height: 38px;
  display: inline-flex;
  filter: drop-shadow(0 0 10px rgba(139, 123, 255, 0.55));
}

.brand__mark svg {
  width: 100%;
  height: 100%;
  display: block;
}

.brand__text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  line-height: 1.15;
}

.brand__name {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.32em;
  background: linear-gradient(90deg, #b9b0ff, #86d3ff 60%, #ffa6d8);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.brand__cn {
  margin-top: 3px;
  font-size: 13px;
  letter-spacing: 0.42em;
  color: rgba(196, 206, 240, 0.75);
}

.auth-heading {
  margin: 0;
  font-size: 26px;
  font-weight: 650;
  letter-spacing: 0.04em;
  color: #f4f6ff;
  text-shadow: 0 0 30px rgba(139, 123, 255, 0.35);
}

.auth-subheading {
  margin: 8px 0 0;
  font-size: 13px;
  letter-spacing: 0.02em;
  color: var(--text-muted);
}

.auth-tabs {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding: 4px;
  margin-bottom: 20px;
  border-radius: 14px;
  background: rgba(6, 9, 24, 0.6);
  border: 1px solid rgba(148, 166, 255, 0.14);
}

.auth-tabs__thumb {
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 4px;
  width: calc(50% - 4px);
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(139, 123, 255, 0.42), rgba(88, 199, 255, 0.26));
  box-shadow:
    inset 0 0 0 1px rgba(165, 152, 255, 0.45),
    0 6px 18px -8px rgba(108, 92, 231, 0.9);
  transition: transform 0.32s cubic-bezier(0.3, 0.9, 0.3, 1);
}

.auth-tabs__thumb--right {
  transform: translateX(100%);
}

.auth-tabs__btn {
  position: relative;
  z-index: 1;
  height: 38px;
  border: none;
  border-radius: 10px;
  background: transparent;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.14em;
  color: var(--text-muted);
  transition: color 0.25s ease;
}

.auth-tabs__btn:hover {
  color: var(--text-secondary);
}

.auth-tabs__btn.is-active {
  color: #fff;
}

.auth-panel {
  position: relative;
}

@media (max-width: 520px) {
  .auth-card {
    padding: 28px 22px 24px;
    border-radius: 22px;
  }

  .auth-heading {
    font-size: 23px;
  }
}
</style>
