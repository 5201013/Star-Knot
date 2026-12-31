package com.seaofstars.star_knot.mapper;

import com.seaofstars.star_knot.pojo.dto.userDTO;
import com.seaofstars.star_knot.pojo.entity.user;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface userMapper {
    // 插入新用户
    @Insert("insert into user (username,password) values (#{username},#{password})")
    void insertUser(userDTO userDTO);

    // 根据用户名查询用户是否存在
    @Select("select username from user where username = #{username}")
    String getUserName(String username);

    // 根据用户名查询用户信息
    @Select("select id, username, password, avatar, nickname, email, age, gender from user where username = #{username}")
    user selectByUsername(String username);

    @Select("select id, username, password, avatar, nickname, email, age, gender from user where email = #{email}")
    user selectByEmail(String email);

    // 根据邮箱查询用户是否存在
    @Select("select username from user where email = #{email}")
    String getEmail(String email);
}
