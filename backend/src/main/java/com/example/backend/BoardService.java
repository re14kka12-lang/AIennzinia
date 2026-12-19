package com.example.backend;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** ボードの読み取りと書き込み(追加、移動、更新、削除)。position の更新は 1 つのトランザクションでまとめて行う。 */
@Service
public class BoardService {

	private final TaskListRepository lists;

	private final CardRepository cards;

	public BoardService(TaskListRepository lists, CardRepository cards) {
		this.lists = lists;
		this.cards = cards;
	}

	@Transactional(readOnly = true)
	public List<TaskList> findLists() {
		return lists.findAllByOrderByPositionAsc();
	}

	/** pattern は LIKE 用にエスケープ済みの検索語。null なら全件を返す。 */
	@Transactional(readOnly = true)
	public List<Card> findCards(String pattern) {
		return pattern == null ? cards.findAllOrdered() : cards.search(pattern);
	}

	@Transactional
	public TaskList addList(String title) {
		return lists.save(new TaskList(title, lists.maxPosition() + 1));
	}

	@Transactional
	public Card addCard(int listId, String text, Priority priority, LocalDate dueDate) {
		requireList(listId);
		return cards.save(new Card(listId, text, cards.maxPosition(listId) + 1, priority, dueDate));
	}

	/** カードを listId のリストの position(1 始まり)へ移動する。範囲外は末尾にする。 */
	@Transactional
	public Card moveCard(int cardId, int listId, int position) {
		Card card = findCard(cardId);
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

	/** カードの内容(テキスト、優先度、期限)を更新する。優先度と期限は null で解除する。 */
	@Transactional
	public Card updateCard(int cardId, String text, Priority priority, LocalDate dueDate) {
		Card card = findCard(cardId);
		card.update(text, priority, dueDate);
		return card;
	}

	/** カードを削除し、同じリストの残りの position を詰め直す。 */
	@Transactional
	public void deleteCard(int cardId) {
		Card card = findCard(cardId);
		int listId = card.getListId();
		cards.delete(card);
		List<Card> rest = new ArrayList<>(cards.findByListIdOrderByPositionAsc(listId));
		rest.removeIf(c -> c.getId().equals(cardId));
		renumber(rest, listId);
	}

	private Card findCard(int cardId) {
		return cards.findById(cardId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "カードがありません"));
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
