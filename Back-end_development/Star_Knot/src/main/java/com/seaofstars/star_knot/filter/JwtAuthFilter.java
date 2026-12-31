package com.seaofstars.star_knot.filter;

import com.seaofstars.star_knot.pojo.result.Result;
import com.seaofstars.star_knot.util.JwtUtil;
import com.seaofstars.star_knot.util.UserContext;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.util.Set;

/**
 * JWT 认证过滤器：除白名单外的请求都需要在请求头携带
 * Authorization: Bearer <token>
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    // 白名单
    private static final Set<String> WHITE_LIST = Set.of(
            "/user/login",
            "/user/register",
            "/user/emailLogin",
            "/user/emailLogin/sendCode",
            "/user/emailLogin/code"
    );

    private static final String BEARER_PREFIX = "Bearer ";

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private ObjectMapper objectMapper;

    /**
     * 是否需要过滤
     */
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        // 跨域预检请求直接放行
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        // 登录、注册不需要 token
        return WHITE_LIST.contains(request.getServletPath());
    }

    /**
     * 过滤器实现
     */
    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        // 获取请求头中的 token，格式为 Bearer <token>
        String header = request.getHeader("Authorization");
        // 如果请求头中没有 token，则返回未登录
        if (header == null || !header.startsWith(BEARER_PREFIX)) {
            writeError(response, "未登录");
            return;
        }

        // 去掉 Bearer 前缀，获取 token
        String token = header.substring(BEARER_PREFIX.length()).trim();
        // 如果 token 为空，则返回未登录
        if (token.isEmpty()) {
            writeError(response, "未登录");
            return;
        }

        // 解析 token
        try {
            Claims claims = jwtUtil.parseToken(token);
            Long userId = Long.valueOf(claims.getSubject());
            String username = claims.get("username", String.class);

            // 注入当前请求上下文
            UserContext.set(userId, username);
            request.setAttribute("userId", userId);
            request.setAttribute("username", username);

            filterChain.doFilter(request, response);
        } catch (ExpiredJwtException e) {
            writeError(response, "登录已过期");
        } catch (JwtException | IllegalArgumentException e) {
            writeError(response, "未登录");
        } finally {
            UserContext.clear();
        }
    }

    /*
     * 写入错误响应
     */
    private void writeError(HttpServletResponse response, String message) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write(objectMapper.writeValueAsString(Result.error(message)));
    }
}
