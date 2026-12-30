/**
 * Star Knot 用户认证接口
 * 文档：Star Knot 用户认证接口文档（修改版）v1.0
 *
 * - 通用响应：{ code: 1 成功 / 0 失败, msg: 提示信息, data: 业务数据 }
 * - 注册仅需 username、password；昵称、邮箱、年龄、性别等资料注册后完善
 * - 开发环境下请求经由 Vite 代理转发至 http://localhost:8080（见 vite.config.ts）
 */

export const ENDPOINTS = {
  register: '/user/register',
  login: '/user/login',
} as const

export interface ApiResponse<T> {
  /** 1 表示成功，0 表示失败 */
  code: number
  /** 提示信息，失败时为具体错误原因 */
  msg: string
  data: T
}

export interface RegisterPayload {
  username: string
  password: string
}

export interface LoginPayload {
  username: string
  password: string
}

export interface UserInfo {
  id: number
  username: string
  nickname?: string | null
  avatar?: string | null
  email?: string | null
  age?: number | null
  gender?: number | null
}

export interface LoginResult {
  token: string
  tokenType: string
  /** Token 有效期（秒），默认 604800（7 天） */
  expiresIn: number
  user: UserInfo
}

export interface StoredSession {
  token: string
  tokenType: string
  /** 过期时间戳（毫秒） */
  expiresAt: number
  user: UserInfo
}

export class ApiError extends Error {
  readonly code: number

  constructor(code: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

const API_BASE = ((import.meta.env.VITE_API_BASE as string | undefined) ?? '').replace(/\/+$/, '')

async function post<T>(path: string, body: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=UTF-8',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError(-1, '无法连接服务器，请确认后端服务已启动')
  }

  let payload: ApiResponse<T> | null = null
  try {
    payload = (await response.json()) as ApiResponse<T>
  } catch {
    payload = null
  }

  if (!payload || typeof payload.code !== 'number') {
    throw new ApiError(response.status || -1, '服务响应异常，请稍后重试')
  }

  if (payload.code !== 1) {
    const message = typeof payload.msg === 'string' ? payload.msg.trim() : ''
    throw new ApiError(payload.code, message || '请求失败，请稍后重试')
  }

  return payload.data
}

/** 注册成功时 data 为 null，无返回数据 */
export async function register(payload: RegisterPayload): Promise<void> {
  await post<null>(ENDPOINTS.register, payload)
}

export function login(payload: LoginPayload): Promise<LoginResult> {
  return post<LoginResult>(ENDPOINTS.login, payload)
}

const STORAGE_KEY = 'star-knot.session'

export function saveSession(result: LoginResult): StoredSession {
  const validSeconds = typeof result.expiresIn === 'number' && result.expiresIn > 0 ? result.expiresIn : 604800
  const session: StoredSession = {
    token: result.token,
    tokenType: result.tokenType || 'Bearer',
    expiresAt: Date.now() + validSeconds * 1000,
    user: result.user,
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // 隐私模式或存储已满时忽略持久化失败
  }
  return session
}

export function loadSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredSession>
    if (typeof parsed.token !== 'string' || !parsed.user || typeof parsed.user.username !== 'string') {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }
    if (typeof parsed.expiresAt === 'number' && parsed.expiresAt <= Date.now()) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }
    return parsed as StoredSession
  } catch {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    return null
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}
