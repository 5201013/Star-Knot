package com.seaofstars.star_knot.Service.Impl;

import com.seaofstars.star_knot.Exception.BusinessException;
import com.seaofstars.star_knot.Service.userService;
import com.seaofstars.star_knot.mapper.userMapper;
import com.seaofstars.star_knot.pojo.dto.userDTO;
import com.seaofstars.star_knot.pojo.entity.user;
import com.seaofstars.star_knot.pojo.result.Result;
import com.seaofstars.star_knot.util.EmailUtil;
import com.seaofstars.star_knot.util.JwtUtil;
import org.apache.catalina.User;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class userServiceImpl implements userService {

    @Autowired
    private userMapper userMapper;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private EmailUtil emailUtil;

    @Value("${jwt.expiration}")
    private long expirationSeconds;

    @Override
    public Result register(userDTO userDTO) {
        String username = userMapper.getUserName(userDTO.getUsername());
        if (username != null){
            throw new BusinessException("用户名已存在");
        }

        // 对密码进行加密
        userDTO.setPassword(passwordEncoder.encode(userDTO.getPassword()));

        userMapper.insertUser(userDTO);

        return Result.success("注册成功");
    }

    @Override
    public Result login(userDTO userDTO) {
        if (userDTO == null
                || userDTO.getUsername() == null || userDTO.getUsername().isBlank()
                || userDTO.getPassword() == null || userDTO.getPassword().isBlank()) {
            throw new BusinessException("用户名和密码不能为空");
        }

        user user = userMapper.selectByUsername(userDTO.getUsername());
        if (user == null) {
            throw new BusinessException("用户不存在");
        }

        // 校验 BCrypt 加密后的密码
        if (!passwordEncoder.matches(userDTO.getPassword(), user.getPassword())) {
            throw new BusinessException("密码错误");
        }

        // 生成 JWT
        String token = jwtUtil.generateToken((long) user.getId(), user.getUsername());

        // 组装用户信息（不包含密码）
        Map<String, Object> userInfo = new LinkedHashMap<>();
        userInfo.put("id", user.getId());
        userInfo.put("username", user.getUsername());
        userInfo.put("nickname", user.getNickname());
        userInfo.put("avatar", user.getAvatar());
        userInfo.put("email", user.getEmail());
        userInfo.put("age", user.getAge());
        userInfo.put("gender", user.getGender());

        // 按接口文档组装登录响应数据
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("token", token);
        data.put("tokenType", "Bearer");
        data.put("expiresIn", expirationSeconds);
        data.put("user", userInfo);

        return Result.success(data, "登录成功");
    }

    @Override
    public Result emailLogin(userDTO userDTO) {
        // 1、校验邮箱和密码
        if (userDTO == null
                || userDTO.getEmail() == null || userDTO.getEmail().isBlank()
                || userDTO.getPassword() == null || userDTO.getPassword().isBlank()) {
            throw new BusinessException("邮箱和密码不能为空");
        }

        // 2、获取用户和判断用户是否存在
        user user = userMapper.selectByEmail(userDTO.getEmail());
        if (user == null) {
            throw new BusinessException("用户不存在");
        }

        // 3、校验 BCrypt 加密后的密码
        if (!passwordEncoder.matches(userDTO.getPassword(), user.getPassword())) {
            throw new BusinessException("密码错误");
        }

        // 4、生成 JWT 和封装用户信息
        String token = jwtUtil.generateToken((long) user.getId(), user.getUsername());

        // 组装用户信息（不包含密码）
        Map<String, Object> userInfo = new LinkedHashMap<>();
        userInfo.put("id", user.getId());
        userInfo.put("username", user.getUsername());
        userInfo.put("nickname", user.getNickname());
        userInfo.put("avatar", user.getAvatar());
        userInfo.put("email", user.getEmail());
        userInfo.put("age", user.getAge());
        userInfo.put("gender", user.getGender());

        // 按接口文档组装登录响应数据
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("token", token);
        data.put("tokenType", "Bearer");
        data.put("expiresIn", expirationSeconds);
        data.put("user", userInfo);

        return Result.success(data, "登录成功");
    }

    /*
    * 发送验证码*/
    @Override
    public Result sendCode(userDTO userDTO) {
        if (userDTO.getEmail() == null || userDTO.getEmail().isBlank()) {
            throw new BusinessException("邮箱不能为空");
        }
        String email = userMapper.getEmail(userDTO.getEmail());
        if (email == null || email.isBlank()) {
            throw new BusinessException("邮箱不存在");
        }

        emailUtil.sendCode(userDTO.getEmail());
        return Result.success("验证码已发送");
    }

    /*
    * 验证码登录，校验验证码*/
    @Override
    public Result code(userDTO userDTO) {
        if (userDTO.getEmail() == null || userDTO.getEmail().isBlank()) {
            throw new BusinessException("邮箱不能为空");
        }
        String email = userMapper.getEmail(userDTO.getEmail());
        if (email == null || email.isBlank()) {
            throw new BusinessException("邮箱不存在");
        }

        user user = userMapper.selectByEmail(userDTO.getEmail());

        if (emailUtil.verifyCode(userDTO.getEmail(), userDTO.getCode())) {
            // 生成JWT令牌
            String token = jwtUtil.generateToken((long) user.getId(), user.getUsername());

            // 组装用户信息（不包含密码）
            Map<String, Object> userInfo = new LinkedHashMap<>();
            userInfo.put("id", user.getId());
            userInfo.put("username", user.getUsername());
            userInfo.put("nickname", user.getNickname());
            userInfo.put("avatar", user.getAvatar());
            userInfo.put("email", user.getEmail());
            userInfo.put("age", user.getAge());
            userInfo.put("gender", user.getGender());

            // 按接口文档组装登录响应数据
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("token", token);
            data.put("tokenType", "Bearer");
            data.put("expiresIn", expirationSeconds);
            data.put("user", userInfo);
            return Result.success(data, "登录成功");
        } else {
            return Result.error("验证码错误");
        }
    }
}
