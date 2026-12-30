<script setup lang="ts">
import { computed } from 'vue'
import type { StoredSession } from '@/api/auth'

const props = defineProps<{
  session: StoredSession
}>()

const emit = defineEmits<{
  logout: []
}>()

const GENDER_LABELS: Record<number, string> = { 0: '女', 1: '男', 2: '保密' }

const user = computed(() => props.session.user)
const displayName = computed(() => user.value.nickname?.trim() || user.value.username)
const initial = computed(() => (Array.from(displayName.value)[0] ?? '★').toUpperCase())
const genderLabel = computed(() => {
  const gender = user.value.gender
  if (gender === undefined || gender === null) return ''
  return GENDER_LABELS[gender] ?? ''
})
const expiresText = computed(() => {
  if (!Number.isFinite(props.session.expiresAt)) return ''
  return new Date(props.session.expiresAt).toLocaleString('zh-CN', {
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
})
</script>

<template>
  <div class="welcome">
    <div class="welcome__avatar-wrap">
      <span class="welcome__ring" aria-hidden="true"></span>
      <div class="welcome__avatar">
        <img v-if="user.avatar" :src="user.avatar" :alt="`${displayName} 的头像`" />
        <span v-else aria-hidden="true">{{ initial }}</span>
      </div>
    </div>

    <div class="welcome__text">
      <p class="welcome__eyebrow">SIGNED IN</p>
      <h2 class="welcome__name">{{ displayName }}</h2>
      <p class="welcome__handle">@{{ user.username }} · ID {{ user.id }}</p>
    </div>

    <ul v-if="user.email || (user.age !== undefined && user.age !== null) || genderLabel" class="welcome__meta">
      <li v-if="user.email">
        <span>邮箱</span>
        <strong>{{ user.email }}</strong>
      </li>
      <li v-if="user.age !== undefined && user.age !== null">
        <span>年龄</span>
        <strong>{{ user.age }}</strong>
      </li>
      <li v-if="genderLabel">
        <span>性别</span>
        <strong>{{ genderLabel }}</strong>
      </li>
    </ul>

    <p class="welcome__hint">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3.5 5.5 6v5.4c0 4 2.8 7.4 6.5 9.1 3.7-1.7 6.5-5.1 6.5-9.1V6L12 3.5Z" />
        <path d="m9 12.2 2.2 2.2 4-4.4" />
      </svg>
      <span>
        登录凭证已保存<template v-if="expiresText">，有效期至 {{ expiresText }}</template>
      </span>
    </p>

    <button type="button" class="ghost-btn" @click="emit('logout')">退出登录</button>
  </div>
</template>

<style scoped>
.welcome {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0;
}

.welcome__avatar-wrap {
  position: relative;
  width: 88px;
  height: 88px;
  display: grid;
  place-items: center;
  margin-bottom: 18px;
}

.welcome__ring {
  position: absolute;
  inset: -5px;
  border-radius: 50%;
  background: conic-gradient(from 0deg, #8b7bff, #58c7ff, #ff7ac6, #8b7bff);
  filter: blur(8px);
  opacity: 0.6;
  animation: ring-spin 9s linear infinite;
}

.welcome__avatar {
  position: relative;
  z-index: 1;
  width: 84px;
  height: 84px;
  border-radius: 50%;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, #6c5ce7, #4fb9ff);
  border: 2px solid rgba(255, 255, 255, 0.22);
  color: #fff;
  font-size: 32px;
  font-weight: 700;
  box-shadow: 0 14px 30px -12px rgba(108, 92, 231, 0.9);
}

.welcome__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

@keyframes ring-spin {
  to {
    transform: rotate(360deg);
  }
}

.welcome__text {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.welcome__eyebrow {
  margin: 0 0 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.34em;
  color: #9c92ff;
}

.welcome__name {
  margin: 0;
  font-size: 24px;
  font-weight: 650;
  letter-spacing: 0.03em;
  color: #f4f6ff;
  word-break: break-word;
}

.welcome__handle {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--text-muted);
}

.welcome__meta {
  list-style: none;
  margin: 22px 0 0;
  padding: 0;
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.welcome__meta li {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: 100%;
  padding: 7px 12px;
  border-radius: 10px;
  border: 1px solid rgba(148, 166, 255, 0.16);
  background: rgba(7, 10, 26, 0.5);
  font-size: 12px;
}

.welcome__meta span {
  color: var(--text-muted);
  letter-spacing: 0.06em;
}

.welcome__meta strong {
  font-weight: 500;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.welcome__hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 20px 0 18px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-muted);
}

.welcome__hint svg {
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--success);
}

.ghost-btn {
  width: 100%;
  height: 44px;
  border-radius: 13px;
  border: 1px solid rgba(148, 166, 255, 0.24);
  background: rgba(12, 16, 38, 0.5);
  color: var(--text-primary);
  font-size: 14px;
  letter-spacing: 0.08em;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    transform 0.18s ease;
}

.ghost-btn:hover {
  border-color: rgba(139, 123, 255, 0.6);
  background: rgba(139, 123, 255, 0.14);
  transform: translateY(-1px);
}
</style>
