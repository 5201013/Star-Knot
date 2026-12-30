package com.seaofstars.star_knot.pojo.entity;

import lombok.Data;

@Data
public class user {
    private int id;
    private String username;
    private String password;
    private String nickname;
    private String email;
    private int age;
    private int gender;
    private String avatar;
    private String create_time;
    private String update_time;
}
