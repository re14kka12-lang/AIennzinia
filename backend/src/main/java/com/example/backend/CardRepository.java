package com.example.backend;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CardRepository extends JpaRepository<Card, Integer> {

	/** リストの並び順、カードの並び順で全件を返す。 */
	@Query("""
			select c from Card c, TaskList l
			where c.listId = l.id
			order by l.position, c.position
			""")
	List<Card> findAllOrdered();

	/** テキストの部分一致(大文字小文字を区別しない)。pattern は LIKE 用にエスケープ済みで、エスケープ文字は \ 。 */
	@Query("""
			select c from Card c, TaskList l
			where c.listId = l.id
			  and lower(c.text) like lower(:pattern) escape '\\'
			order by l.position, c.position
			""")
	List<Card> search(@Param("pattern") String pattern);

	List<Card> findByListIdOrderByPositionAsc(Integer listId);

	@Query("select coalesce(max(c.position), 0) from Card c where c.listId = :listId")
	int maxPosition(@Param("listId") Integer listId);

}
