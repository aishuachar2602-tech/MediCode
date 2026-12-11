package com.medicode.service;

import com.medicode.model.User;
import com.medicode.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final IdGeneratorService idGeneratorService;
    private final AuditService auditService;

    public AuthService(UserRepository userRepository, IdGeneratorService idGeneratorService, AuditService auditService) {
        this.userRepository = userRepository;
        this.idGeneratorService = idGeneratorService;
        this.auditService = auditService;
    }

    public boolean hasAdminAccount() {
        return userRepository.countByRole("ADMIN") > 0;
    }

    public User authenticate(String email, String password) {
        if (email == null || password == null) return null;
        Optional<User> userOpt = userRepository.findByEmail(email.trim().toLowerCase());
        if (userOpt.isPresent() && userOpt.get().getPassword().equals(password)) {
            User user = userOpt.get();
            auditService.logEvent("USER", user.getId(), "USER_LOGIN", user.getId(), user.getRole(), "User logged in: " + user.getEmail());
            return user;
        }
        return null;
    }

    public User registerUser(String email, String password, String name, String role, String department, String organization, String phone) {
        String normalizedEmail = email.trim().toLowerCase();
        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            throw new IllegalArgumentException("User with email already exists");
        }

        String validRole = role.toUpperCase();
        String generatedId;
        switch (validRole) {
            case "DOCTOR":
                generatedId = idGeneratorService.generateDoctorId();
                break;
            case "CODER":
                generatedId = idGeneratorService.generateCoderId();
                break;
            case "STAFF":
                generatedId = idGeneratorService.generateStaffId();
                break;
            case "SUPERVISOR":
                generatedId = idGeneratorService.generateSupervisorId();
                break;
            case "ADMIN":
                generatedId = idGeneratorService.generateAdminId();
                break;
            default:
                throw new IllegalArgumentException("Invalid role: " + role);
        }

        User user = new User(generatedId, normalizedEmail, password, name, validRole, department, organization, phone);
        User saved = userRepository.save(user);
        auditService.logEvent("USER", saved.getId(), "USER_REGISTERED", saved.getId(), saved.getRole(), "Account created for " + saved.getName() + " with role " + saved.getRole());
        return saved;
    }

    public Optional<User> findById(String id) {
        return userRepository.findById(id);
    }

    public List<User> getUsersByRole(String role) {
        return userRepository.findByRole(role.toUpperCase());
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }
}
