package com.example.checkfuel.service;

import com.example.checkfuel.dto.AccountResponse;
import com.example.checkfuel.dto.RegisterRequest;
import com.example.checkfuel.dto.UpdateAccountRequest;
import com.example.checkfuel.model.UserAccount;
import com.example.checkfuel.repository.UserAccountRepository;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;

@Service
public class AccountService {

    private final UserAccountRepository users;
    private final PasswordEncoder passwordEncoder;

    public AccountService(UserAccountRepository users, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    public AccountResponse register(RegisterRequest request) {
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La contraseña no puede superar 72 bytes UTF-8");
        }
        var now = Instant.now();
        var account = new UserAccount(null, request.email().strip().toLowerCase(Locale.ROOT),
                passwordEncoder.encode(request.password()), request.displayName().strip(), "USER", now, now);
        try {
            return AccountResponse.from(users.save(account).block(Duration.ofSeconds(10)));
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe una cuenta con ese correo");
        }
    }

    public UserAccount findByEmail(String email) {
        var account = users.findByEmail(email).block(Duration.ofSeconds(10));
        if (account == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Inicia sesión para continuar");
        }
        return account;
    }

    public void update(String email, UpdateAccountRequest request) {
        var account = verifyPassword(email, request.currentPassword());
        String passwordHash = account.passwordHash();
        if (request.newPassword() != null && !request.newPassword().isEmpty()) {
            if (request.newPassword().length() < 12
                    || request.newPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La nueva contraseña debe tener entre 12 y 72 caracteres y un máximo de 72 bytes UTF-8");
            }
            passwordHash = passwordEncoder.encode(request.newPassword());
        }
        var updated = new UserAccount(account.id(), request.email().strip().toLowerCase(Locale.ROOT),
                passwordHash, request.displayName().strip(), account.role(), account.createdAt(), Instant.now());
        try {
            users.save(updated).block(Duration.ofSeconds(10));
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe una cuenta con ese correo");
        }
    }

    public void delete(String email, String password) {
        var account = verifyPassword(email, password);
        users.deleteById(account.id()).block(Duration.ofSeconds(10));
    }

    private UserAccount verifyPassword(String email, String password) {
        var account = findByEmail(email);
        if (password.getBytes(StandardCharsets.UTF_8).length > 72
                || account.passwordHash() == null || !passwordEncoder.matches(password, account.passwordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La contraseña actual no es correcta");
        }
        return account;
    }
}
