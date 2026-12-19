package com.example.backend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

class BoardServiceTest {

	private TaskListRepository lists;

	private CardRepository cards;

	private BoardService service;

	@BeforeEach
	void setUp() {
		lists = mock(TaskListRepository.class);
		cards = mock(CardRepository.class);
		service = new BoardService(lists, cards);
	}

	private static Card card(int id, int listId, int position) {
		Card c = new Card(listId, "card" + id, position, null, null);
		ReflectionTestUtils.setField(c, "id", id);
		return c;
	}

	@Test
	void clampは1始まりの位置を挿入先の添字にする() {
		assertEquals(0, BoardService.clamp(1, 3));
		assertEquals(2, BoardService.clamp(3, 3));
		assertEquals(3, BoardService.clamp(4, 3)); // 末尾の次(末尾に追加)
		assertEquals(3, BoardService.clamp(99, 3)); // 範囲外は末尾
		assertEquals(0, BoardService.clamp(1, 0)); // 空のリスト
	}

	@Test
	void 同じリスト内で移動すると_positionが1から振り直される() {
		Card a = card(1, 10, 1);
		Card b = card(2, 10, 2);
		Card c = card(3, 10, 3);
		when(lists.existsById(10)).thenReturn(true);
		when(cards.findById(1)).thenReturn(Optional.of(a));
		when(cards.findByListIdOrderByPositionAsc(10)).thenReturn(List.of(a, b, c));

		service.moveCard(1, 10, 3);

		assertEquals(3, a.getPosition());
		assertEquals(1, b.getPosition());
		assertEquals(2, c.getPosition());
	}

	@Test
	void 別のリストへ移動すると_移動元と移動先の両方が振り直される() {
		Card a = card(1, 10, 1);
		Card b = card(2, 10, 2);
		Card x = card(3, 20, 1);
		Card y = card(4, 20, 2);
		when(lists.existsById(20)).thenReturn(true);
		when(cards.findById(1)).thenReturn(Optional.of(a));
		when(cards.findByListIdOrderByPositionAsc(20)).thenReturn(List.of(x, y));
		when(cards.findByListIdOrderByPositionAsc(10)).thenReturn(List.of(a, b));

		service.moveCard(1, 20, 2);

		assertEquals(20, a.getListId());
		assertEquals(2, a.getPosition());
		assertEquals(1, x.getPosition());
		assertEquals(3, y.getPosition());
		assertEquals(10, b.getListId());
		assertEquals(1, b.getPosition());
	}

	@Test
	void 範囲外の位置は末尾になる() {
		Card a = card(1, 10, 1);
		Card b = card(2, 10, 2);
		when(lists.existsById(10)).thenReturn(true);
		when(cards.findById(1)).thenReturn(Optional.of(a));
		when(cards.findByListIdOrderByPositionAsc(10)).thenReturn(List.of(a, b));

		service.moveCard(1, 10, 99);

		assertEquals(1, b.getPosition());
		assertEquals(2, a.getPosition());
	}

	@Test
	void 存在しないカードやリストへの移動は404() {
		when(cards.findById(9)).thenReturn(Optional.empty());
		ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> service.moveCard(9, 10, 1));
		assertEquals(404, e.getStatusCode().value());

		Card a = card(1, 10, 1);
		when(cards.findById(1)).thenReturn(Optional.of(a));
		when(lists.existsById(99)).thenReturn(false);
		e = assertThrows(ResponseStatusException.class, () -> service.moveCard(1, 99, 1));
		assertEquals(404, e.getStatusCode().value());
	}

	@Test
	void カードを削除すると_残りのpositionが詰められる() {
		Card a = card(1, 10, 1);
		Card b = card(2, 10, 2);
		Card c = card(3, 10, 3);
		when(cards.findById(2)).thenReturn(Optional.of(b));
		when(cards.findByListIdOrderByPositionAsc(10)).thenReturn(List.of(a, c));

		service.deleteCard(2);

		verify(cards).delete(b);
		assertEquals(1, a.getPosition());
		assertEquals(2, c.getPosition());
	}

	@Test
	void カードの追加は_リストの末尾に入る() {
		when(lists.existsById(10)).thenReturn(true);
		when(cards.maxPosition(10)).thenReturn(4);
		when(cards.save(any(Card.class))).thenAnswer(inv -> inv.getArgument(0));

		Card added = service.addCard(10, "買い物", Priority.HIGH, null);

		assertEquals(5, added.getPosition());
		assertEquals(Priority.HIGH, added.getPriority());
	}

	@Test
	void 存在しないリストへのカード追加は404で_保存しない() {
		when(lists.existsById(99)).thenReturn(false);

		assertThrows(ResponseStatusException.class, () -> service.addCard(99, "x", null, null));

		verify(cards, never()).save(any());
	}

	@Test
	void リストの追加は末尾に入る() {
		when(lists.maxPosition()).thenReturn(2);
		when(lists.save(any(TaskList.class))).thenAnswer(inv -> inv.getArgument(0));

		assertEquals(3, service.addList("進行中").getPosition());
	}

	@Test
	void カードの更新で_優先度と期限を解除できる() {
		Card a = new Card(10, "旧", 1, Priority.LOW, java.time.LocalDate.of(2026, 12, 15));
		when(cards.findById(1)).thenReturn(Optional.of(a));

		service.updateCard(1, "新", null, null);

		assertEquals("新", a.getText());
		assertEquals(null, a.getPriority());
		assertEquals(null, a.getDueDate());
	}

}
