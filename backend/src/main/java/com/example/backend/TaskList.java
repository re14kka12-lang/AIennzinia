package com.example.backend;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** lists テーブル(ボードの縦列)。java.util.List と紛れないよう TaskList と呼ぶ。 */
@Entity
@Table(name = "lists")
public class TaskList {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Integer id;

	@Column(nullable = false)
	private String title;

	@Column(nullable = false)
	private Integer position;

	protected TaskList() {
	}

	public TaskList(String title, int position) {
		this.title = title;
		this.position = position;
	}

	public Integer getId() {
		return id;
	}

	public String getTitle() {
		return title;
	}

	public Integer getPosition() {
		return position;
	}

}
