package com.garage.management.config;

import com.garage.management.entity.Role;
import com.garage.management.entity.User;
import com.garage.management.repository.RoleRepository;
import com.garage.management.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Component
@RequiredArgsConstructor
@Slf4j
public class DefaultDataInitializer implements CommandLineRunner {

    private static final String DEFAULT_PASSWORD = "Admin@123";
    private static final Set<String> LEGACY_DEFAULT_HASHES = Set.of(
            "$2b$10$EZWZUoQVlX6sQX.0SqBrLeNvzAY74Eg.fFBAy3J26g0lPyCGRV1uq",
            "$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iKEOCin3qNPqLiK0lKF2DdTCX3Gu",
            "$2b$10$C9Pg8XwEdAHczT0K3YT8LOv65d7S3vjGKjJuiNO68ilL8Cc76M3fi"
    );

    private static final Map<String, String> DEFAULT_ROLES = Map.of(
            "ADMIN", "Quản trị viên - toàn quyền",
            "MANAGER", "Quản lý - xem báo cáo, quản lý dữ liệu",
            "RECEPTIONIST", "Lễ tân - tiếp nhận xe, lập phiếu",
            "CASHIER", "Thu ngân - lập phiếu thu tiền"
    );

    private static final Map<String, SeedUser> DEFAULT_USERS = Map.of(
            "admin", new SeedUser("Quản Trị Viên", "admin@garage.com", "ADMIN"),
            "manager", new SeedUser("Người Quản Lý", "manager@garage.com", "MANAGER"),
            "receptionist", new SeedUser("Nhân Viên Lễ Tân", "reception@garage.com", "RECEPTIONIST"),
            "cashier", new SeedUser("Nhân Viên Thu Ngân", "cashier@garage.com", "CASHIER")
    );

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        DEFAULT_ROLES.forEach(this::ensureRoleExists);
        DEFAULT_USERS.forEach(this::ensureUserExists);
    }

    private void ensureRoleExists(String roleName, String description) {
        roleRepository.findByName(roleName).ifPresentOrElse(
            role -> {
                if (!description.equals(role.getDescription())) {
                    role.setDescription(description);
                    roleRepository.save(role);
                }
            },
            () -> roleRepository.save(Role.builder()
                    .name(roleName)
                    .description(description)
                    .createdAt(LocalDateTime.now())
                    .build())
        );
    }

    private void ensureUserExists(String username, SeedUser seed) {
        Role role = roleRepository.findByName(seed.roleName())
                .orElseThrow(() -> new IllegalStateException("Missing role: " + seed.roleName()));

        Optional<User> existing = userRepository.findByUsername(username);
        if (existing.isEmpty()) {
            log.info("Creating missing default user {}", username);
            userRepository.save(User.builder()
                    .username(username)
                    .password(passwordEncoder.encode(DEFAULT_PASSWORD))
                    .fullName(seed.fullName())
                    .email(seed.email())
                    .role(role)
                    .isActive(true)
                    .build());
            return;
        }

        User user = existing.get();
        boolean changed = false;
        boolean passwordOk = passwordEncoder.matches(DEFAULT_PASSWORD, user.getPassword());
        if (!passwordOk) {
            log.info("Resetting password for default user: {}", username);
            user.setPassword(passwordEncoder.encode(DEFAULT_PASSWORD));
            changed = true;
        }
        if (!Boolean.TRUE.equals(user.getIsActive())) {
            user.setIsActive(true);
            changed = true;
        }
        if (user.getRole() == null || !seed.roleName().equals(user.getRole().getName())) {
            user.setRole(role);
            changed = true;
        }
        if (!seed.fullName().equals(user.getFullName())) {
            user.setFullName(seed.fullName());
            changed = true;
        }
        if (changed) userRepository.save(user);
    }

    private record SeedUser(String fullName, String email, String roleName) {
    }
}
