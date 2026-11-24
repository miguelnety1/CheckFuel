package com.example.checkfuel.controller;

import com.example.checkfuel.dto.AccountResponse;
import com.example.checkfuel.dto.RegisterRequest;
import com.example.checkfuel.dto.UpdateAccountRequest;
import com.example.checkfuel.dto.DeleteAccountRequest;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import com.example.checkfuel.service.AccountService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AccountController {

    private final AccountService accounts;
    private final SessionRegistry sessions;

    public AccountController(AccountService accounts, SessionRegistry sessions) {
        this.accounts = accounts;
        this.sessions = sessions;
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("headerName", token.getHeaderName(), "token", token.getToken());
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AccountResponse register(@Valid @RequestBody RegisterRequest request) {
        return accounts.register(request);
    }

    @GetMapping("/me")
    public AccountResponse currentUser(Principal principal) {
        return AccountResponse.from(accounts.findByEmail(principal.getName()));
    }

    @PutMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void update(@Valid @RequestBody UpdateAccountRequest body, Authentication authentication,
                       HttpServletRequest request, HttpServletResponse response) {
        accounts.update(authentication.getName(), body);
        expireSessions(authentication.getName());
        new SecurityContextLogoutHandler().logout(request, response, authentication);
    }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@Valid @RequestBody DeleteAccountRequest body, Authentication authentication,
                       HttpServletRequest request, HttpServletResponse response) {
        accounts.delete(authentication.getName(), body.currentPassword());
        expireSessions(authentication.getName());
        new SecurityContextLogoutHandler().logout(request, response, authentication);
    }

    private void expireSessions(String email) {
        sessions.getAllPrincipals().stream()
                .filter(principal -> principal instanceof UserDetails user && user.getUsername().equals(email))
                .forEach(principal -> sessions.getAllSessions(principal, false)
                        .forEach(session -> session.expireNow()));
    }
}
