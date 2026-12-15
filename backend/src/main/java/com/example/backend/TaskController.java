package com.example.backend;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** ボード画面用の API(リストとタスク=カード)。 */
@RestController
public class TaskController {

	static final int MAX_KEYWORD_LENGTH = 100;

	public record ListResponse(int id, String title, int position) {
	}

	public record TaskResponse(int id, int listId, String text, int position, String priority, LocalDate dueDate) {
	}

	public record CreateListRequest(@NotBlank @Size(max = 100) String title) {
	}

	public record CreateTaskRequest(
			@NotNull Integer listId,
			@NotBlank @Size(max = 500) String text,
			@Pattern(regexp = "high|medium|low") String priority,
			LocalDate dueDate) {
	}

	public record UpdateTaskRequest(
			@NotBlank @Size(max = 500) String text,
			@Pattern(regexp = "high|medium|low") String priority,
			LocalDate dueDate) {
	}

	public record MoveTaskRequest(@NotNull Integer listId, @NotNull @Min(1) Integer position) {
	}

	private final TaskListRepository lists;

	private final CardRepository cards;

	private final BoardService board;

	public TaskController(TaskListRepository lists, CardRepository cards, BoardService board) {
		this.lists = lists;
		this.cards = cards;
		this.board = board;
	}

	@GetMapping("/api/lists")
	public List<ListResponse> lists() {
		return lists.findAllByOrderByPositionAsc().stream().map(TaskController::toResponse).toList();
	}

	/** keyword を指定すると、テキストに含まれるカードだけを返す。 */
	@GetMapping("/api/tasks")
	public List<TaskResponse> tasks(@RequestParam(required = false) String keyword) {
		String kw = keyword == null ? "" : keyword.trim();
		if (kw.length() > MAX_KEYWORD_LENGTH) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"keyword は " + MAX_KEYWORD_LENGTH + " 文字までです");
		}
		List<Card> found = kw.isEmpty() ? cards.findAllOrdered() : cards.search("%" + escapeLike(kw) + "%");
		return found.stream().map(TaskController::toResponse).toList();
	}

	/** リストを末尾に追加する。 */
	@PostMapping("/api/lists")
	@ResponseStatus(HttpStatus.CREATED)
	public ListResponse addList(@Valid @RequestBody CreateListRequest req) {
		return toResponse(board.addList(req.title().trim()));
	}

	/** カードを、指定したリストの末尾に追加する。 */
	@PostMapping("/api/tasks")
	@ResponseStatus(HttpStatus.CREATED)
	public TaskResponse addTask(@Valid @RequestBody CreateTaskRequest req) {
		return toResponse(board.addCard(req.listId(), req.text().trim(), req.priority(), req.dueDate()));
	}

	/** カードの内容を更新する。priority と dueDate は null で解除する。 */
	@PutMapping("/api/tasks/{id}")
	public TaskResponse updateTask(@PathVariable int id, @Valid @RequestBody UpdateTaskRequest req) {
		return toResponse(board.updateCard(id, req.text().trim(), req.priority(), req.dueDate()));
	}

	/** カードを削除する。 */
	@DeleteMapping("/api/tasks/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteTask(@PathVariable int id) {
		board.deleteCard(id);
	}

	/** カードを、指定したリストの position(1 始まり)へ移動する。 */
	@PatchMapping("/api/tasks/{id}/move")
	public TaskResponse moveTask(@PathVariable int id, @Valid @RequestBody MoveTaskRequest req) {
		return toResponse(board.moveCard(id, req.listId(), req.position()));
	}

	private static ListResponse toResponse(TaskList l) {
		return new ListResponse(l.getId(), l.getTitle(), l.getPosition());
	}

	private static TaskResponse toResponse(Card c) {
		return new TaskResponse(c.getId(), c.getListId(), c.getText(), c.getPosition(), c.getPriority(),
				c.getDueDate());
	}

	/** LIKE の特殊文字(\ % _)を、文字そのものとして扱うためにエスケープする。 */
	static String escapeLike(String s) {
		return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
	}

}
