package com.example.backend;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface TaskListRepository extends JpaRepository<TaskList, Integer> {

	List<TaskList> findAllByOrderByPositionAsc();

	@Query("select coalesce(max(l.position), 0) from TaskList l")
	int maxPosition();

}
