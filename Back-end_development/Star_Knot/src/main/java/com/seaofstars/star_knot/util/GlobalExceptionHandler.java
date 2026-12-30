package com.seaofstars.star_knot.util;

import com.seaofstars.star_knot.Exception.BusinessException;
import com.seaofstars.star_knot.pojo.result.Result;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@Slf4j
@RestControllerAdvice // 标记这是一个全局异常处理器
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public Result<Void> handleBusinessException(BusinessException e){
        log.warn("业务异常：{}", e.getMessage());
        return Result.error(e.getMessage()); // 获取异常信息并返回
    }
}
