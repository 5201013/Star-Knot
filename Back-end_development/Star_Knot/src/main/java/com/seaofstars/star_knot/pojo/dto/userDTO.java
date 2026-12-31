package com.seaofstars.star_knot.pojo.dto;

import lombok.Data;

@Data
public class userDTO {
    // 用户名登录
    private String username;
    private String password;

    // 邮箱登录
    private String email;
    private String code;
}
