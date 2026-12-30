# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概览

Star Knot 是一个前后端分离的用户认证项目（目前仅含注册/登录），仓库根下分为三部分：

- `Back-end_development/Star_Knot/` — Spring Boot 4.2.0 + Java 17 + MyBatis 注解 Mapper + MySQL + JWT + BCrypt 后端
- `Front-end_development/Star Knot/` — Vue 3 + TypeScript + Vite 前端（注意目录名含空格）
- `api_doc/Star Knot 接口文档.docx` — 接口约定文档，接口字段以它为准

## 常用命令

### 后端（在 `Back-end_development/Star_Knot/` 下，Windows 用 `mvnw.cmd`）

```bash
./mvnw spring-boot:run                                  # 启动，默认 8080
./mvnw test                                             # 全部测试
./mvnw -Dtest=StarKnotApplicationTests test             # 单个测试类
./mvnw -Dtest=StarKnotApplicationTests#contextLoads test # 单个测试方法
./mvnw clean package                                    # 打包
```

后端启动前需本地 MySQL 已建库 `star_knot` 并导入 `src/main/resources/star_knot.sql`。数据库连接、`jwt.secret`、`jwt.expiration`（秒）都在 `src/main/resources/application.yaml` 中（目前为本机开发用的明文配置）。

### 前端（在 `Front-end_development/Star Knot/` 下，Node `^22.18.0 || >=24.12.0`）

```bash
npm install
npm run dev          # Vite 开发服务器，把 /user 和 /api 代理到 http://localhost:8080
npm run build        # 并行执行 type-check + vite build
npm run type-check   # vue-tsc --build
npm run preview
```

前端没有配置 ESLint/Prettier/测试脚本。

## 后端架构要点

分层：`controller` → `Service`（接口）→ `Service/Impl` → `mapper`（MyBatis 注解 SQL）→ `pojo/{entity,dto,vo}`。

- **命名风格**：包名 `Service`、`Exception` 首字母大写；类名 `userController`、`userService`、`userServiceImpl`、`userMapper`、`user`、`userDTO` 均为小驼峰。新增类请保持同一风格。
- **统一响应**：所有接口返回 `Result<T>`，`{ code: 1 成功 / 0 失败, msg, data }`。
- **异常处理**：业务错误抛 `BusinessException`，由 `util/GlobalExceptionHandler` 捕获并返回 `Result.error(msg)`（HTTP 200）。校验失败等非业务异常目前不会被该处理器转换。
- **认证链路**：
  - `util/JwtUtil` 把 `jwt.secret` 做 SHA-256 得到 HS256 密钥；token 的 `sub` 是 userId，自定义 claim `username`。
  - `filter/JwtAuthFilter` 是 `OncePerRequestFilter`：白名单 `WHITE_LIST`（`/user/login`、`/user/register`）及 `OPTIONS` 放行，其余请求必须带 `Authorization: Bearer <token>`；失败直接写 HTTP 401 + `Result.error` JSON（"未登录"/"登录已过期"）。
  - 验证通过后把 userId/username 写入 `util/UserContext`（ThreadLocal，`finally` 中清理）以及 request attribute，后续 controller/service 可从 `UserContext` 取当前用户。
  - 项目没有引入 Spring Security Web，只用 `spring-security-crypto` 的 `BCryptPasswordEncoder`（`config/PasswordConfig`）。
  - 新接口若需公开访问，要加入 `JwtAuthFilter.WHITE_LIST`；新增过滤器内错误信息时前端按 `Result` 的 `code/msg` 解析。
- **MyBatis**：全部使用 `@Mapper` + 注解 SQL（`mapper/userMapper.java`），无 XML，无需额外 mapper 扫描配置。实体 `user` 的 `create_time/update_time` 未在查询中映射，`UserVO` 目前未被使用。
- **登录响应结构**（`userServiceImpl.login` 手工组装 Map）：`{ token, tokenType: "Bearer", expiresIn, user: { id, username, nickname, avatar, email, age, gender } }`，不返回密码。
- 注意 Spring Boot 4 使用 Jackson 3（`tools.jackson.databind.ObjectMapper`），引入 JSON 相关类时不要用旧版 `com.fasterxml.jackson`。

## 前端架构要点

- 无路由、无状态管理库；单页应用：`App.vue` 挂载 `StarfieldBackground` 和 `AuthCard`，`AuthCard` 在 `LoginForm` / `RegisterForm` / `WelcomePanel` 之间切换。
- `src/api/auth.ts` 是唯一的接口层：`ENDPOINTS`、响应/请求/会话类型、`post<T>` 封装（校验 `Result` 的 `code`，`code !== 1` 抛 `ApiError(code, msg)`，未配置 `VITE_API_BASE` 时走同源 Vite 代理）。会话存于 localStorage 的 `star-knot.session`（含 `expiresAt`，`loadSession` 会自动清理过期/损坏数据）。
- 后端若新增非 `/user`、`/api` 前缀的接口，需要在 `vite.config.ts` 的 `server.proxy` 增加代理规则；`post` 封装目前只支持 POST 且不带 `Authorization` 头，接入需要鉴权的接口时需扩展它。
- 样式集中在 `src/styles/main.css`、`src/styles/auth-ui.css`，组件内为 scoped 样式；星空背景动画在 `src/components/StarfieldBackground.vue` 和 `src/utils/starfield.ts`。
