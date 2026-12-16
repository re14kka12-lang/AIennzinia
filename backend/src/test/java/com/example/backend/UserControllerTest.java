package com.example.backend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Validation;
import jakarta.validation.Validator;

class UserControllerTest {

	private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

	private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

	private UserRepository users;

	private UserController controller;

	@BeforeEach
	void setUp() {
		users = mock(UserRepository.class);
		controller = new UserController(users, encoder);
	}

	private boolean valid(String username, String password) {
		return validator.validate(new UserController.RegisterRequest(username, password)).isEmpty();
	}

	@Test
	void 登録するとパスワードはハッシュ化して保存し_レスポンスには含めない() {
		// DB が採番する id を、テストでは代わりに設定する
		when(users.saveAndFlush(any(User.class))).thenAnswer(inv -> {
			User u = inv.getArgument(0);
			org.springframework.test.util.ReflectionTestUtils.setField(u, "id", 1);
			return u;
		});

		UserController.UserResponse res = controller
				.register(new UserController.RegisterRequest("taro", "password123"));

		ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
		verify(users).saveAndFlush(saved.capture());
		assertEquals("taro", res.username());
		assertNotEquals("password123", saved.getValue().getPasswordHash());
		assertTrue(encoder.matches("password123", saved.getValue().getPasswordHash()));
		assertFalse(res.toString().contains("password123"));
	}

	@Test
	void 同じユーザー名は409() {
		when(users.existsByUsernameIgnoreCase("Taro")).thenReturn(true);

		ResponseStatusException e = assertThrows(ResponseStatusException.class,
				() -> controller.register(new UserController.RegisterRequest("Taro", "password123")));

		assertEquals(409, e.getStatusCode().value());
		verify(users, never()).saveAndFlush(any());
	}

	@Test
	void 同時登録でDBの一意制約に当たっても409() {
		when(users.saveAndFlush(any(User.class))).thenThrow(new DataIntegrityViolationException("duplicate"));

		ResponseStatusException e = assertThrows(ResponseStatusException.class,
				() -> controller.register(new UserController.RegisterRequest("taro", "password123")));

		assertEquals(409, e.getStatusCode().value());
	}

	@Test
	void ユーザー名の検証() {
		assertTrue(valid("abc", "password123"));
		assertTrue(valid("a_b-C9", "password123"));
		assertTrue(valid("a".repeat(30), "password123"));
		assertFalse(valid("ab", "password123")); // 短すぎる
		assertFalse(valid("a".repeat(31), "password123")); // 長すぎる
		assertFalse(valid("taro yamada", "password123")); // 空白
		assertFalse(valid("たろう", "password123")); // 半角英数字以外
		assertFalse(valid("   ", "password123"));
		assertFalse(valid(null, "password123"));
	}

	@Test
	void パスワードの検証() {
		assertTrue(valid("taro", "12345678"));
		assertTrue(valid("taro", "a".repeat(72)));
		assertFalse(valid("taro", "1234567")); // 短すぎる
		assertFalse(valid("taro", "a".repeat(73))); // BCrypt の上限を超える
		assertFalse(valid("taro", "パスワードパスワード")); // ASCII 以外(72 バイトを超えうる)
		assertFalse(valid("taro", null));
	}

	@Test
	void リクエストのtoStringにパスワードを含めない() {
		String s = new UserController.RegisterRequest("taro", "password123").toString();
		assertFalse(s.contains("password123"));
	}

}
