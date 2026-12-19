package com.example.backend;

import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * エラーの応答を、RFC 9457 の ProblemDetail(JSON)にそろえる。
 * 入力の検証エラー(400)、ResponseStatusException(404、409 など)、JSON の読み取りエラー(400)が対象。
 */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

}
