package com.example.backend;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** ユーザー登録の API。ログインや認証は行わない。 */
@RestController
public class UserController {

	static final String DUPLICATE_MESSAGE = "そのユーザー名は使われています";

	/** パスワードの上限 72 は、BCrypt が扱える最大のバイト数(半角英数字なら 72 文字)。 */
	public record RegisterRequest(
			@NotBlank @Size(min = 3, max = 30) @Pattern(regexp = "[A-Za-z0-9_-]*") String username,
			@NotBlank @Size(min = 8, max = 72) @Pattern(regexp = "\\p{ASCII}*") String password) {

		/** パスワードをログなどに出さない。 */
		@Override
		public String toString() {
			return "RegisterRequest[username=" + username + "]";
		}
	}

	public record UserResponse(int id, String username) {
	}

	private final UserRepository users;

	private final PasswordEncoder encoder;

	public UserController(UserRepository users, PasswordEncoder encoder) {
		this.users = users;
		this.encoder = encoder;
	}

	/** ユーザーを登録する。パスワードはハッシュ化して保存し、レスポンスには含めない。 */
	@PostMapping("/api/users")
	@ResponseStatus(HttpStatus.CREATED)
	public UserResponse register(@Valid @RequestBody RegisterRequest req) {
		if (users.existsByUsernameIgnoreCase(req.username())) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, DUPLICATE_MESSAGE);
		}
		try {
			User saved = users.saveAndFlush(new User(req.username(), encoder.encode(req.password())));
			return new UserResponse(saved.getId(), saved.getUsername());
		}
		catch (DataIntegrityViolationException e) {
			// 同時に同じ名前で登録されたときは、DB の一意インデックスが止める
			throw new ResponseStatusException(HttpStatus.CONFLICT, DUPLICATE_MESSAGE);
		}
	}

}
