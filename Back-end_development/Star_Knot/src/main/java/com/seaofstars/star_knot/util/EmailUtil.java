package com.seaofstars.star_knot.util;

import com.seaofstars.star_knot.Exception.BusinessException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.time.Duration;
import java.util.Properties;

/**
 * 邮箱验证码工具：生成 6 位登录验证码，通过邮件发送，并用 Redis 保存验证码与发送冷却。
 */
@Component
public class EmailUtil {

    /** Redis 中验证码的 key 前缀 */
    private static final String CODE_KEY_PREFIX = "email:code:";
    /** Redis 中发送冷却的 key 前缀 */
    private static final String COOLDOWN_KEY_PREFIX = "email:cooldown:";

    private final StringRedisTemplate redisTemplate;
    private final JavaMailSenderImpl mailSender; // 邮件发送器
    private final String from; // 发件人邮箱
    private final long codeExpireSeconds;
    private final long sendCooldownSeconds; // 发送冷却时间（秒）
    private final SecureRandom random = new SecureRandom();

    public EmailUtil(StringRedisTemplate redisTemplate,
                     @Value("${mail.host}") String host,
                     @Value("${mail.port:25}") int port,
                     @Value("${mail.username}") String username,
                     @Value("${mail.password}") String password,
                     @Value("${mail.protocol:smtp}") String protocol,
                     @Value("${app.mail.from}") String from,
                     @Value("${app.mail.code-expire-seconds:300}") long codeExpireSeconds,
                     @Value("${app.mail.send-cooldown-seconds:30}") long sendCooldownSeconds) {
        this.redisTemplate = redisTemplate;
        this.from = from;
        this.codeExpireSeconds = codeExpireSeconds;
        this.sendCooldownSeconds = sendCooldownSeconds;

        // 配置文件目前使用 mail.* 前缀，这里手动构建邮件发送器（Spring 自动配置只识别 spring.mail.*）
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost(host);
        sender.setPort(port);
        sender.setUsername(username);
        sender.setPassword(password);
        sender.setProtocol(protocol);
        sender.setDefaultEncoding("UTF-8");

        String prefix = "smtps".equalsIgnoreCase(protocol) ? "mail.smtps." : "mail.smtp.";
        Properties properties = new Properties();
        properties.put(prefix + "auth", "true");
        properties.put(prefix + "ssl.enable", "true");
        if (!"smtps".equalsIgnoreCase(protocol)) {
            properties.put(prefix + "starttls.enable", "true");
        }
        sender.setJavaMailProperties(properties);
        this.mailSender = sender;
    }

    /**
     * 发送登录验证码。
     * 同一邮箱在冷却时间内不可重复发送；验证码有效期由 app.mail.code-expire-seconds 控制。
     *
     * @throws BusinessException 发送过于频繁或发送失败时抛出
     */
    public void sendCode(String email) {
        String cooldownKey = COOLDOWN_KEY_PREFIX + email;
        String codeKey = CODE_KEY_PREFIX + email;

        // 利用 setIfAbsent 原子占位，防止并发重复发送
        Boolean acquired = redisTemplate.opsForValue()
                .setIfAbsent(cooldownKey, "1", Duration.ofSeconds(sendCooldownSeconds));
        if (!Boolean.TRUE.equals(acquired)) {
            throw new BusinessException("发送过于频繁，请稍后再试");
        }

        // 生成 6 位随机数验证码
        String code = String.format("%06d", random.nextInt(1_000_000));

        // 发送邮件
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(from);
            message.setTo(email);
            message.setSubject("Star Knot 登录验证码");
            message.setText("您的登录验证码是：" + code + "，"
                    + (codeExpireSeconds / 60) + " 分钟内有效，仅可使用一次，请勿泄露给他人。");
            mailSender.send(message);

            // 将验证码保存到 Redis，并设置有效期
            redisTemplate.opsForValue().set(codeKey, code, Duration.ofSeconds(codeExpireSeconds));
        } catch (Exception e) {
            // 发送失败时释放冷却，方便用户重试
            redisTemplate.delete(cooldownKey);
            throw new BusinessException("验证码发送失败，请稍后重试");
        }
    }

    /**
     * 校验登录验证码。校验通过后立即删除，保证验证码一次性使用。
     *
     * @return true 表示验证码正确；false 表示验证码错误、已过期或已使用
     */
    public boolean verifyCode(String email, String code) {
        if (email == null || email.isBlank() || code == null || code.isBlank()) {
            return false;
        }

        String codeKey = CODE_KEY_PREFIX + email;
        String saved = redisTemplate.opsForValue().get(codeKey);
        if (saved == null || !saved.equals(code.trim())) {
            return false;
        }

        redisTemplate.delete(codeKey);
        return true;
    }
}
