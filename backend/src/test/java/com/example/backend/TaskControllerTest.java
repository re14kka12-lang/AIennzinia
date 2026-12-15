package com.example.backend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class TaskControllerTest {

	@Test
	void escapeLikeは特殊文字を文字として扱う() {
		assertEquals("100\\%", TaskController.escapeLike("100%"));
		assertEquals("a\\_b", TaskController.escapeLike("a_b"));
		assertEquals("c:\\\\x", TaskController.escapeLike("c:\\x"));
		assertEquals("買い物", TaskController.escapeLike("買い物"));
	}

	@Test
	void keywordが長すぎると400() {
		TaskController controller = new TaskController(null, null, null);
		String tooLong = "a".repeat(TaskController.MAX_KEYWORD_LENGTH + 1);
		ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> controller.tasks(tooLong));
		assertEquals(400, e.getStatusCode().value());
	}

}
