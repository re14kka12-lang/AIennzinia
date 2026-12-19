package com.example.backend;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

/** API の入出力(JSON の形、優先度の値、エラーの形式)を、DB なしで確かめる。 */
class ApiTest {

	private BoardService board;

	private MockMvc mvc;

	@BeforeEach
	void setUp() {
		board = mock(BoardService.class);
		mvc = MockMvcBuilders.standaloneSetup(new TaskController(board))
				.setControllerAdvice(new ApiExceptionHandler()).build();
	}

	private String json(String priority) {
		return "{\"listId\":1,\"text\":\"買い物\",\"priority\":" + priority + ",\"dueDate\":\"2026-12-15\"}";
	}

	@Test
	void 優先度は小文字の文字列で受け取り_小文字で返す() throws Exception {
		Card saved = new Card(1, "買い物", 1, Priority.HIGH, java.time.LocalDate.of(2026, 12, 15));
		ReflectionTestUtils.setField(saved, "id", 7);
		when(board.addCard(eq(1), eq("買い物"), eq(Priority.HIGH), any())).thenReturn(saved);

		mvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(json("\"high\"")))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.id").value(7))
				.andExpect(jsonPath("$.priority").value("high"))
				.andExpect(jsonPath("$.dueDate").value("2026-12-15"));
	}

	@Test
	void 優先度は省略とnullを許す() throws Exception {
		Card saved = new Card(1, "買い物", 1, null, null);
		ReflectionTestUtils.setField(saved, "id", 8);
		when(board.addCard(eq(1), eq("買い物"), eq(null), any())).thenReturn(saved);

		mvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(json("null")))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.priority").doesNotExist());
	}

	@Test
	void 不正な優先度は400() throws Exception {
		mvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(json("\"urgent\"")))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
	}

	@Test
	void 空のテキストは400() throws Exception {
		mvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON)
				.content("{\"listId\":1,\"text\":\"  \"}"))
				.andExpect(status().isBadRequest());
	}

	@Test
	void 存在しないリストは404のProblemDetail() throws Exception {
		when(board.addCard(eq(99), any(), any(), any()))
				.thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "リストがありません"));

		mvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON)
				.content("{\"listId\":99,\"text\":\"x\"}"))
				.andExpect(status().isNotFound())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(404))
				.andExpect(jsonPath("$.detail").value("リストがありません"));
	}

}
