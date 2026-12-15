package com.example.backend;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** ボードの書き込み(追加、移動)。position の更新は 1 つのトランザクションでまとめて行う。 */
@Service
public class BoardService {

	private final TaskListRepository lists;

	private final CardRepository cards;

	public BoardService(TaskListRepository lists, CardRepository cards) {
		this.lists = lists;
		this.cards = cards;
	}

	@Transactional
	public TaskList addList(String title) {
		return lists.save(new TaskList(title, lists.maxPosition() + 1));
	}

	@Transactional
	public Card addCard(int listId, String text, String priority, LocalDate dueDate) {
		requireList(listId);
		return cards.save(new Card(listId, text, cards.maxPosition(listId) + 1, priority, dueDate));
	}

	/** カードを listId のリストの position(1 始まり)へ移動する。範囲外は末尾にする。 */
	@Transactional
	public Card moveCard(int cardId, int listId, int position) {
		Card card = cards.findById(cardId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "カードがありません"));
		requireList(listId);
		int sourceListId = card.getListId();

		List<Card> target = new ArrayList<>(cards.findByListIdOrderByPositionAsc(listId));
		target.removeIf(c -> c.getId().equals(cardId));
		target.add(clamp(position, target.size()), card);
		renumber(target, listId);

		if (sourceListId != listId) {
			List<Card> source = new ArrayList<>(cards.findByListIdOrderByPositionAsc(sourceListId));
			source.removeIf(c -> c.getId().equals(cardId));
			renumber(source, sourceListId);
		}
		return card;
	}

	private void renumber(List<Card> ordered, int listId) {
		for (int i = 0; i < ordered.size(); i++) {
			ordered.get(i).moveTo(listId, i + 1);
		}
	}

	/** 1 始まりの position を、挿入先の添字(0 〜 size)にする。 */
	static int clamp(int position, int size) {
		return Math.max(0, Math.min(position - 1, size));
	}

	private void requireList(int listId) {
		if (!lists.existsById(listId)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "リストがありません");
		}
	}

}
