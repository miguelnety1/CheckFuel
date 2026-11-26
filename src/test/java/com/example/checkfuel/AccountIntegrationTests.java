package com.example.checkfuel;

import com.example.checkfuel.model.FavoriteStation;
import com.example.checkfuel.model.UserAccount;
import com.example.checkfuel.repository.FavoriteStationRepository;
import com.example.checkfuel.repository.UserAccountRepository;
import com.example.checkfuel.service.FuelService;
import com.example.checkfuel.service.ReportService;
import com.example.checkfuel.service.PriceHistoryService;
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
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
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

    @MockitoBean
    private ReportService reports;

    @MockitoBean
    private PriceHistoryService priceHistory;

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
            if (accounts.containsKey(account.email()) && !accounts.get(account.email()).id().equals(account.id())) {
                return Mono.error(new DuplicateKeyException("Duplicate email"));
            }
            accounts.values().removeIf(existing -> existing.id().equals(account.id()));
            var saved = new UserAccount(account.id() == null ? nextId.incrementAndGet() : account.id(), account.email(), account.passwordHash(),
                    account.displayName(), account.role(), account.createdAt(), account.updatedAt());
            accounts.put(saved.email(), saved);
            return Mono.just(saved);
        });
    }

    @Test
    void priceHistoryIsPublic() throws Exception {
        mvc.perform(get("/api/v1/stations/123/price-history")).andExpect(status().isOk());
        verify(priceHistory).findByStation("123");
    }

    @Test
    void reportsRequireAuthenticationAndAdministratorRole() throws Exception {
        mvc.perform(post("/api/v1/reports").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"description\":\"Error\"}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/reports").with(user("user@example.com").roles("USER")))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/reports").with(user("admin@example.com").roles("ADMIN")))
                .andExpect(status().isOk());
        mvc.perform(put("/api/v1/admin/reports/1/status").with(user("user@example.com").roles("USER"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"RESOLVED\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/reports").with(user("user@example.com")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"description\":\"   \"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/v1/admin/reports/1/status").with(user("admin@example.com").roles("ADMIN"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"INVALID\"}"))
                .andExpect(status().isBadRequest());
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
        accounts.put("legacy@example.com", new UserAccount(99L, "legacy@example.com", null, "Legacy", "USER", Instant.now(), Instant.now()));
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

    @Test
    void updateRequiresPasswordAndCsrfAndEndsSession() throws Exception {
        register("alice@example.com");
        var session = login("alice@example.com");
        var otherSession = login("alice@example.com");
        String body = "{\"email\":\"updated@example.com\",\"displayName\":\"Updated\",\"currentPassword\":\"correct-password\",\"newPassword\":\"new-correct-password\"}";
        mvc.perform(put("/api/v1/auth/me").contentType(MediaType.APPLICATION_JSON).content(body).with(csrf()))
                .andExpect(status().isUnauthorized());
        mvc.perform(put("/api/v1/auth/me").session(session).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/v1/auth/me").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("correct-password\",\"newPassword", "wrong-password\",\"newPassword")))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/v1/auth/me").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isNoContent());
        assertThat(session.isInvalid()).isTrue();
        mvc.perform(get("/api/v1/auth/me").session(otherSession)).andExpect(status().isUnauthorized());
        assertThat(accounts).doesNotContainKey("alice@example.com");
        assertThat(passwordEncoder.matches("new-correct-password", accounts.get("updated@example.com").passwordHash())).isTrue();
        mvc.perform(post("/api/v1/auth/login").with(csrf()).param("email", "updated@example.com").param("password", "new-correct-password"))
                .andExpect(status().isNoContent());
    }

    @Test
    void updateRejectsDuplicateEmailAndInvalidPasswords() throws Exception {
        register("alice@example.com");
        register("bob@example.com");
        var session = login("alice@example.com");
        String body = "{\"email\":\"bob@example.com\",\"displayName\":\"Alice\",\"currentPassword\":\"correct-password\",\"newPassword\":\"\"}";
        mvc.perform(put("/api/v1/auth/me").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict());
        for (String password : new String[] { "short", "é".repeat(37) }) {
            mvc.perform(put("/api/v1/auth/me").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                            .content(body.replace("bob@example.com", "alice@example.com").replace("\"newPassword\":\"\"", "\"newPassword\":\"" + password + "\"")))
                    .andExpect(status().isBadRequest());
        }
        assertThat(session.isInvalid()).isFalse();
    }

    @Test
    void deletionRequiresPasswordAndCsrfAndDeletesOnlyCurrentAccount() throws Exception {
        register("alice@example.com");
        var session = login("alice@example.com");
        var otherSession = login("alice@example.com");
        String body = "{\"currentPassword\":\"correct-password\"}";
        when(users.deleteById(1L)).thenReturn(Mono.empty());
        mvc.perform(delete("/api/v1/auth/me").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/v1/auth/me").session(session).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/v1/auth/me").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"wrong-password\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(delete("/api/v1/auth/me").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isNoContent());
        verify(users).deleteById(1L);
        assertThat(session.isInvalid()).isTrue();
        mvc.perform(get("/api/v1/auth/me").session(otherSession)).andExpect(status().isUnauthorized());
    }

    @Test
    void updateCanKeepExistingPassword() throws Exception {
        register("alice@example.com");
        var session = login("alice@example.com");
        String oldHash = accounts.get("alice@example.com").passwordHash();
        mvc.perform(put("/api/v1/auth/me").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"alice@example.com\",\"displayName\":\"New name\",\"currentPassword\":\"correct-password\"}"))
                .andExpect(status().isNoContent());
        assertThat(accounts.get("alice@example.com").passwordHash()).isEqualTo(oldHash);
        assertThat(accounts.get("alice@example.com").displayName()).isEqualTo("New name");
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
