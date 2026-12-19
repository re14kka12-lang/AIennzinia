package com.example.backend;

import java.time.LocalDate;
import java.time.OffsetDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

/** cards テーブル(タスク)。 */
@Entity
@Table(name = "cards")
public class Card {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Integer id;

	@Column(name = "list_id", nullable = false)
	private Integer listId;

	@Column(nullable = false)
	private String text;

	@Column(nullable = false)
	private Integer position;

	@Convert(converter = PriorityConverter.class)
	private Priority priority;

	@Column(name = "due_date")
	private LocalDate dueDate;

	// 作成時は DB の既定値(now())が入る。更新時だけアプリ側で更新する
	@Column(name = "updated_at", insertable = false)
	private OffsetDateTime updatedAt;

	protected Card() {
	}

	public Card(int listId, String text, int position, Priority priority, LocalDate dueDate) {
		this.listId = listId;
		this.text = text;
		this.position = position;
		this.priority = priority;
		this.dueDate = dueDate;
	}

	@PreUpdate
	void touch() {
		updatedAt = OffsetDateTime.now();
	}

	public Integer getId() {
		return id;
	}

	public Integer getListId() {
		return listId;
	}

	public String getText() {
		return text;
	}

	public Integer getPosition() {
		return position;
	}

	public Priority getPriority() {
		return priority;
	}

	public LocalDate getDueDate() {
		return dueDate;
	}

	public void update(String text, Priority priority, LocalDate dueDate) {
		this.text = text;
		this.priority = priority;
		this.dueDate = dueDate;
	}

	public void moveTo(int listId, int position) {
		this.listId = listId;
		this.position = position;
	}

}
