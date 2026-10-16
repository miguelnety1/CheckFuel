package com.example.checkfuel.exception;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class ErrorResponse {

    private int code; private String message;

    public static ErrorResponse createErrorResponse(int code, String message){
        return new ErrorResponse(code, message);
    }

}
