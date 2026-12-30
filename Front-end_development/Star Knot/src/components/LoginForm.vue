<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { ApiError, login, type LoginResult } from '@/api/auth'

const props = defineProps<{
  initialUsername?: string
  notice?: string
}>()

const emit = defineEmits<{
  success: [result: LoginResult]
  switch: []
}>()

const form = reactive({
  username: props.initialUsername ?? '',
  password: '',
})

const errors = reactive({
  username: '',
  password: '',
})

const serverError = ref('')
const submitting = ref(false)
const showPassword = ref(false)

watch(
  () => props.initialUsername,
  (value) => {
    if (value) form.username = value
  },
)

function validate(): boolean {
  errors.username = ''
  errors.password = ''
  const username = form.username.trim()
  if (!username) errors.username = '请输入用户名'
  if (!form.password) errors.password = '请输入密码'
  return !errors.username && !errors.password
}

function handleUsernameBlur(): void {
  if (!form.username.trim()) errors.username = '请输入用户名'
}

function handlePasswordBlur(): void {
  if (!form.password) errors.password = '请输入密码'
}

async function handleSubmit(): Promise<void> {
  serverError.value = ''
  if (submitting.value) return
  if (!validate()) return

  submitting.value = true
  try {
    const result = await login({ username: form.username.trim(), password: form.password })
    emit('success', result)
  } catch (error) {
    serverError.value = error instanceof ApiError ? error.message : '登录失败，请稍后重试'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <form class="auth-form" novalidate @submit.prevent="handleSubmit">
    <div v-if="props.notice" class="alert alert--success" role="status">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="m8.2 12.4 2.6 2.6 5-5.4" />
      </svg>
      <span>{{ props.notice }}</span>
    </div>

    <div v-if="serverError" class="alert alert--error" role="alert">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5.5" />
        <circle cx="12" cy="16.4" r="0.6" fill="currentColor" />
      </svg>
      <span>{{ serverError }}</span>
    </div>

    <div class="field" :class="{ 'field--error': errors.username }">
      <label class="field__label" for="login-username">用户名</label>
      <div class="field__control">
        <svg class="field__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="3.6" />
          <path d="M4.5 20c.8-3.6 3.8-5.6 7.5-5.6s6.7 2 7.5 5.6" />
        </svg>
        <input
          id="login-username"
          v-model="form.username"
          class="field__input"
          type="text"
          name="username"
          autocomplete="username"
          placeholder="请输入用户名"
          maxlength="20"
          :aria-invalid="Boolean(errors.username)"
          :aria-describedby="errors.username ? 'login-username-error' : undefined"
          @input="errors.username = ''; serverError = ''"
          @blur="handleUsernameBlur"
        />
      </div>
      <p v-if="errors.username" id="login-username-error" class="field__error">{{ errors.username }}</p>
    </div>

    <div class="field" :class="{ 'field--error': errors.password }">
      <label class="field__label" for="login-password">密码</label>
      <div class="field__control">
        <svg class="field__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
          <path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" />
        </svg>
        <input
          id="login-password"
          v-model="form.password"
          class="field__input field__input--has-action"
          :type="showPassword ? 'text' : 'password'"
          name="password"
          autocomplete="current-password"
          placeholder="请输入密码"
          :aria-invalid="Boolean(errors.password)"
          :aria-describedby="errors.password ? 'login-password-error' : undefined"
          @input="errors.password = ''; serverError = ''"
          @blur="handlePasswordBlur"
        />
        <button
          type="button"
          class="field__action"
          :aria-label="showPassword ? '隐藏密码' : '显示密码'"
          :aria-pressed="showPassword"
          @click="showPassword = !showPassword"
        >
          <svg v-if="showPassword" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 3l18 18" />
            <path d="M10.6 6.1A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a16.6 16.6 0 0 1-2.7 3.5" />
            <path d="M6.4 6.7C4 8.4 2.5 12 2.5 12s3.5 6 9.5 6c1.5 0 2.9-.4 4.1-1" />
            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
          </svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" />
            <circle cx="12" cy="12" r="2.8" />
          </svg>
        </button>
      </div>
      <p v-if="errors.password" id="login-password-error" class="field__error">{{ errors.password }}</p>
    </div>

    <button class="submit-btn" type="submit" :disabled="submitting">
      <span v-if="submitting" class="spinner" aria-hidden="true"></span>
      {{ submitting ? '登录中…' : '登 录' }}
    </button>

    <p class="text-switch">
      还没有账号？
      <button type="button" class="text-switch__btn" @click="emit('switch')">立即注册</button>
    </p>
  </form>
</template>
