package com.seaofstars.star_knot.controller;

import com.seaofstars.star_knot.Service.userService;
import com.seaofstars.star_knot.pojo.dto.userDTO;

import com.seaofstars.star_knot.pojo.result.Result;
import com.seaofstars.star_knot.util.EmailUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/user")
public class userController {
    @Autowired
    private userService userService;

    @PostMapping("/register")
    public Result register(@RequestBody userDTO userDTO) {
        return userService.register(userDTO);
    }

    @PostMapping("/login")
    public Result login(@RequestBody userDTO userDTO){
        return userService.login(userDTO);
    }

    @PostMapping("/emailLogin")
    public Result emailLogin(@RequestBody userDTO userDTO) {
        return userService.emailLogin(userDTO);
    }

    @PostMapping("/emailLogin/sendCode")
    public Result sendCode(@RequestBody userDTO userDTO) {
        return userService.sendCode(userDTO);
    }

    /*
    * 邮箱登录验证码验证
    * */
    @PostMapping("/emailLogin/code")
    public Result code(@RequestBody userDTO userDTO) {
        return userService.code(userDTO);
    }
}
