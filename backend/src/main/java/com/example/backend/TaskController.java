package com.example.backend;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** ボード画面用の READ API。 */
@RestController
public class TaskController {

	static final int MAX_KEYWORD_LENGTH = 100;

	public record ListResponse(int id, String title, int position) {
	}

	public record TaskResponse(int id, int listId, String text, int position, String priority, LocalDate dueDate) {
	}

	private final TaskListRepository lists;

	private final CardRepository cards;

	public TaskController(TaskListRepository lists, CardRepository cards) {
		this.lists = lists;
		this.cards = cards;
	}

	@GetMapping("/api/lists")
	public List<ListResponse> lists() {
		return lists.findAllByOrderByPositionAsc().stream()
				.map(l -> new ListResponse(l.getId(), l.getTitle(), l.getPosition()))
				.toList();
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
		return found.stream()
				.map(c -> new TaskResponse(c.getId(), c.getListId(), c.getText(), c.getPosition(),
						c.getPriority(), c.getDueDate()))
				.toList();
	}

	/** LIKE の特殊文字(\ % _)を、文字そのものとして扱うためにエスケープする。 */
	static String escapeLike(String s) {
		return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
	}

}
