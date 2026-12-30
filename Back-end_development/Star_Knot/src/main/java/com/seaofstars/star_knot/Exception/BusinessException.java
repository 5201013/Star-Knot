package com.seaofstars.star_knot.Exception;

import lombok.Getter;

@Getter // 生成 getter 方法
public class BusinessException extends RuntimeException{

    public BusinessException(String message){
        super(message); // 调用父类构造方法，传入错误信息
    }
}
