package com.example.backend;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class BoardServiceTest {

	@Test
	void clampは1始まりの位置を挿入先の添字にする() {
		assertEquals(0, BoardService.clamp(1, 3));
		assertEquals(2, BoardService.clamp(3, 3));
		assertEquals(3, BoardService.clamp(4, 3)); // 末尾の次(末尾に追加)
		assertEquals(3, BoardService.clamp(99, 3)); // 範囲外は末尾
		assertEquals(0, BoardService.clamp(1, 0)); // 空のリスト
	}

}
