package com.medicode.repository;

import com.medicode.model.Encounter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EncounterRepository extends JpaRepository<Encounter, String> {
    List<Encounter> findByPatientId(String patientId);
}
