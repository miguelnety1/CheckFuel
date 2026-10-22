package com.example.checkfuel;

import com.example.checkfuel.model.FavoriteStation;
import com.example.checkfuel.model.UserAccount;
import com.example.checkfuel.repository.FavoriteStationRepository;
import com.example.checkfuel.repository.UserAccountRepository;
import com.example.checkfuel.service.FuelService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.sql.init.mode=never")
@AutoConfigureMockMvc
class AccountIntegrationTests {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockitoBean
    private UserAccountRepository users;

    @MockitoBean
    private FavoriteStationRepository favorites;

    @MockitoBean
    private FuelService stations;

    private final Map<String, UserAccount> accounts = new HashMap<>();
    private final AtomicLong nextId = new AtomicLong();

    @BeforeEach
    void setUp() {
        accounts.clear();
        nextId.set(0);
        when(users.findByEmail(anyString())).thenAnswer(invocation ->
                Mono.justOrEmpty(accounts.get(invocation.getArgument(0, String.class))));
        when(users.save(any(UserAccount.class))).thenAnswer(invocation -> {
            UserAccount account = invocation.getArgument(0);
            if (accounts.containsKey(account.email())) {
                return Mono.error(new DuplicateKeyException("Duplicate email"));
            }
            var saved = new UserAccount(nextId.incrementAndGet(), account.email(), account.passwordHash(),
                    account.displayName(), account.createdAt(), account.updatedAt());
            accounts.put(saved.email(), saved);
            return Mono.just(saved);
        });
    }

    @Test
    void registrationHashesPasswordAndRejectsDuplicateEmail() throws Exception {
        register("Alice@example.com");
        var saved = accounts.get("alice@example.com");
        assertThat(saved.passwordHash()).isNotEqualTo("correct-password");
        assertThat(passwordEncoder.matches("correct-password", saved.passwordHash())).isTrue();
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(registrationJson("ALICE@example.com", "correct-password")))
                .andExpect(status().isConflict());
    }

    @Test
    void registrationValidatesEmailPasswordAndUtf8Length() throws Exception {
        for (String body : new String[] {
                registrationJson("invalid", "correct-password"),
                registrationJson("alice@example.com", "short"),
                registrationJson("alice@example.com", "é".repeat(37))
        }) {
            mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isBadRequest());
        }
        assertThat(accounts).isEmpty();
    }

    @Test
    void protectedEndpointsRequireSessionAndMutationsRequireCsrf() throws Exception {
        mvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/favorites")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(registrationJson("alice@example.com", "correct-password")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/auth/login").param("email", "alice@example.com").param("password", "correct-password"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/auth/csrf"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void loginPersistsSessionAndLogoutInvalidatesIt() throws Exception {
        register("alice@example.com");
        var session = login("ALICE@example.com");
        mvc.perform(get("/api/v1/auth/me").session(session))
                .andExpect(status().isOk()).andExpect(jsonPath("$.email").value("alice@example.com"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        mvc.perform(post("/api/v1/auth/logout").session(session)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/auth/logout").session(session).with(csrf())).andExpect(status().isNoContent());
        assertThat(session.isInvalid()).isTrue();
        mvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void incorrectPasswordsAndLegacyAccountsCannotLogin() throws Exception {
        register("alice@example.com");
        mvc.perform(post("/api/v1/auth/login").with(csrf())
                        .param("email", "alice@example.com").param("password", "incorrect-password"))
                .andExpect(status().isUnauthorized());
        accounts.put("legacy@example.com", new UserAccount(99L, "legacy@example.com", null, "Legacy", Instant.now(), Instant.now()));
        mvc.perform(post("/api/v1/auth/login").with(csrf())
                        .param("email", "legacy@example.com").param("password", "correct-password"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void favoritesBelongToAuthenticatedUser() throws Exception {
        register("alice@example.com");
        register("bob@example.com");
        var alice = login("alice@example.com");
        var bob = login("bob@example.com");
        when(favorites.findByUserId(1L)).thenReturn(Flux.just(new FavoriteStation(1L, 1L, "123", Instant.now())));
        when(favorites.findByUserId(2L)).thenReturn(Flux.empty());
        when(favorites.deleteByUserIdAndStationId(2L, "123")).thenReturn(Mono.empty());
        mvc.perform(get("/api/v1/favorites").session(alice)).andExpect(jsonPath("$[0]").value("123"));
        mvc.perform(get("/api/v1/favorites").session(bob).param("userId", "1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        mvc.perform(delete("/api/v1/favorites/123").session(bob).with(csrf()).param("userId", "1"))
                .andExpect(status().isNoContent());
        verify(favorites).deleteByUserIdAndStationId(2L, "123");
        mvc.perform(delete("/api/v1/favorites/123").session(alice)).andExpect(status().isForbidden());
        when(stations.getStationById("missing")).thenReturn(Optional.empty());
        mvc.perform(put("/api/v1/favorites/missing").session(alice).with(csrf())).andExpect(status().isNotFound());
    }

    private void register(String email) throws Exception {
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(registrationJson(email, "correct-password")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    private MockHttpSession login(String email) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/v1/auth/login").with(csrf())
                        .param("email", email).param("password", "correct-password"))
                .andExpect(status().isNoContent()).andReturn().getRequest().getSession(false);
    }

    private String registrationJson(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\",\"displayName\":\"Alice\"}";
    }
}
