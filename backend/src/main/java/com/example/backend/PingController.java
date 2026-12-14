package com.example.backend;

import java.util.Map;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** 動作確認用。バックエンドが起動しているかを返す。 */
@RestController
public class PingController {

	private final ObjectProvider<JdbcTemplate> jdbc;

	public PingController(ObjectProvider<JdbcTemplate> jdbc) {
		this.jdbc = jdbc;
	}

	@GetMapping("/api/ping")
	public Map<String, String> ping() {
		return Map.of("status", "ok");
	}

	/** DB に届いているかを確認する。nodb プロファイルでは JdbcTemplate が無いので 503。 */
	@GetMapping("/api/ping/db")
	public ResponseEntity<Map<String, String>> pingDb() {
		JdbcTemplate template = jdbc.getIfAvailable();
		if (template == null) {
			return ResponseEntity.status(503).body(Map.of("status", "no-db"));
		}
		String version = template.queryForObject("select version()", String.class);
		return ResponseEntity.ok(Map.of("status", "ok", "version", String.valueOf(version)));
	}

}
