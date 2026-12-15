package com.example.backend;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** cards テーブル(タスク)。 */
@Entity
@Table(name = "cards")
public class Card {

	@Id
	private Integer id;

	@Column(name = "list_id", nullable = false)
	private Integer listId;

	@Column(nullable = false)
	private String text;

	@Column(nullable = false)
	private Integer position;

	private String priority;

	@Column(name = "due_date")
	private LocalDate dueDate;

	protected Card() {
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

	public String getPriority() {
		return priority;
	}

	public LocalDate getDueDate() {
		return dueDate;
	}

}
