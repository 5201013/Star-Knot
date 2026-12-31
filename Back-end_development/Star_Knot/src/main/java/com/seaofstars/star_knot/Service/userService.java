package com.seaofstars.star_knot.Service;

import com.seaofstars.star_knot.pojo.dto.userDTO;
import com.seaofstars.star_knot.pojo.result.Result;
import org.springframework.stereotype.Service;

@Service
public interface userService {

    Result register(userDTO userDTO);

    Result login(userDTO userDTO);

    Result emailLogin(userDTO userDTO);

    Result sendCode(userDTO userDTO);

    Result code(userDTO userDTO);
}
