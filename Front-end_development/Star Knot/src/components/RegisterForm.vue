<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ApiError, register, type RegisterPayload } from '@/api/auth'

const emit = defineEmits<{
  registered: [username: string]
  switch: []
}>()

const form = reactive({
  username: '',
  password: '',
  confirmPassword: '',
})

const errors = reactive({
  username: '',
  password: '',
  confirmPassword: '',
})

const serverError = ref('')
const submitting = ref(false)
const showPassword = ref(false)

function validate(): boolean {
  errors.username = ''
  errors.password = ''
  errors.confirmPassword = ''

  const username = form.username.trim()
  if (!username) errors.username = '请输入用户名'
  else if (username.length < 3 || username.length > 20) errors.username = '用户名需为 3~20 个字符'

  if (!form.password) errors.password = '请输入密码'
  else if (form.password.length < 6 || form.password.length > 20) errors.password = '密码需为 6~20 个字符'

  if (!form.confirmPassword) errors.confirmPassword = '请再次输入密码'
  else if (form.confirmPassword !== form.password) errors.confirmPassword = '两次输入的密码不一致'

  return !errors.username && !errors.password && !errors.confirmPassword
}

async function handleSubmit(): Promise<void> {
  serverError.value = ''
  if (submitting.value) return
  if (!validate()) return

  const payload: RegisterPayload = {
    username: form.username.trim(),
    password: form.password,
  }

  submitting.value = true
  try {
    await register(payload)
    emit('registered', payload.username)
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.message.includes('已存在')) errors.username = error.message
      else serverError.value = error.message
    } else {
      serverError.value = '注册失败，请稍后重试'
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <form class="auth-form" novalidate @submit.prevent="handleSubmit">
    <div v-if="serverError" class="alert alert--error" role="alert">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5.5" />
        <circle cx="12" cy="16.4" r="0.6" fill="currentColor" />
      </svg>
      <span>{{ serverError }}</span>
    </div>

    <div class="field" :class="{ 'field--error': errors.username }">
      <label class="field__label" for="reg-username">用户名</label>
      <div class="field__control">
        <svg class="field__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="3.6" />
          <path d="M4.5 20c.8-3.6 3.8-5.6 7.5-5.6s6.7 2 7.5 5.6" />
        </svg>
        <input
          id="reg-username"
          v-model="form.username"
          class="field__input"
          type="text"
          name="username"
          autocomplete="username"
          placeholder="3~20 个字符"
          maxlength="20"
          :aria-invalid="Boolean(errors.username)"
          :aria-describedby="errors.username ? 'reg-username-error' : undefined"
          @input="errors.username = ''; serverError = ''"
        />
      </div>
      <p v-if="errors.username" id="reg-username-error" class="field__error">{{ errors.username }}</p>
    </div>

    <div class="field" :class="{ 'field--error': errors.password }">
      <label class="field__label" for="reg-password">密码</label>
      <div class="field__control">
        <svg class="field__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
          <path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" />
        </svg>
        <input
          id="reg-password"
          v-model="form.password"
          class="field__input field__input--has-action"
          :type="showPassword ? 'text' : 'password'"
          name="new-password"
          autocomplete="new-password"
          placeholder="6~20 个字符"
          maxlength="20"
          :aria-invalid="Boolean(errors.password)"
          :aria-describedby="errors.password ? 'reg-password-error' : undefined"
          @input="errors.password = ''; serverError = ''"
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
      <p v-if="errors.password" id="reg-password-error" class="field__error">{{ errors.password }}</p>
    </div>

    <div class="field" :class="{ 'field--error': errors.confirmPassword }">
      <label class="field__label" for="reg-confirm">确认密码</label>
      <div class="field__control">
        <svg class="field__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
          <path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" />
          <path d="m10 15.2 1.5 1.5 2.6-2.8" />
        </svg>
        <input
          id="reg-confirm"
          v-model="form.confirmPassword"
          class="field__input"
          :type="showPassword ? 'text' : 'password'"
          name="confirm-password"
          autocomplete="new-password"
          placeholder="请再次输入密码"
          maxlength="20"
          :aria-invalid="Boolean(errors.confirmPassword)"
          :aria-describedby="errors.confirmPassword ? 'reg-confirm-error' : undefined"
          @input="errors.confirmPassword = ''"
        />
      </div>
      <p v-if="errors.confirmPassword" id="reg-confirm-error" class="field__error">{{ errors.confirmPassword }}</p>
    </div>

    <button class="submit-btn" type="submit" :disabled="submitting">
      <span v-if="submitting" class="spinner" aria-hidden="true"></span>
      {{ submitting ? '注册中…' : '创建账号' }}
    </button>

    <p class="text-switch">
      已有账号？
      <button type="button" class="text-switch__btn" @click="emit('switch')">直接登录</button>
    </p>
  </form>
</template>
