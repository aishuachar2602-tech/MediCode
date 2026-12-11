package com.medicode.repository;

import com.medicode.model.IcdCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface IcdCodeRepository extends JpaRepository<IcdCode, String> {
    List<IcdCode> findByCodeContainingIgnoreCaseOrDescriptionContainingIgnoreCase(String code, String description);
}
