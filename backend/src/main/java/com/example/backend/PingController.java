package com.example.backend;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** 動作確認用。バックエンドが起動しているかを返す。 */
@RestController
public class PingController {

	@GetMapping("/api/ping")
	public Map<String, String> ping() {
		return Map.of("status", "ok");
	}

}
