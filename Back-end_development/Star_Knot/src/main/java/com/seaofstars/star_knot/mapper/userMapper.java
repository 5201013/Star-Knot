package com.seaofstars.star_knot.mapper;

import com.seaofstars.star_knot.pojo.dto.userDTO;
import com.seaofstars.star_knot.pojo.entity.user;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface userMapper {
    @Insert("insert into user (username,password) values (#{username},#{password})")
    void insertUser(userDTO userDTO);

    @Select("select username from user where username = #{username}")
    String getUserName(String username);

    @Select("select id, username, password, avatar, nickname, email, age, gender from user where username = #{username}")
    user selectByUsername(String username);
}
