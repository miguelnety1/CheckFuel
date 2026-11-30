package com.example.checkfuel;

import com.example.checkfuel.service.FuelService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Duration;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@EnabledIfEnvironmentVariable(named = "CHECKFUEL_SECURITY_TEST_DB", matches = "true")
@SpringBootTest(properties = {"spring.sql.init.mode=always", "price-history.initial-delay-ms=3600000"})
@AutoConfigureMockMvc
class SecurityDatabaseTests {
    @Autowired private MockMvc mvc;
    @Autowired private DatabaseClient database;
    @MockitoBean private FuelService stations;

    @Test
    void databaseEnforcesReportOwnershipAccessAndAuthorAnonymization() throws Exception {
        var suffix = UUID.randomUUID().toString();
        var authorEmail = "author-" + suffix + "@example.com";
        var adminEmail = "admin-" + suffix + "@example.com";
        var password = "correct-password";
        register(authorEmail, password);
        register(adminEmail, password);
        var author = login(authorEmail, password);
        mvc.perform(get("/api/v1/admin/reports").session(author)).andExpect(status().isForbidden());

        database.sql("UPDATE app_users SET role = 'ADMIN' WHERE email = :email")
                .bind("email", adminEmail).fetch().rowsUpdated().block(Duration.ofSeconds(10));
        var admin = login(adminEmail, password);
        var authorId = database.sql("SELECT id FROM app_users WHERE email = :email")
                .bind("email", authorEmail).map((row, metadata) -> row.get("id", Long.class))
                .one().block(Duration.ofSeconds(10));
        var adminId = database.sql("SELECT id FROM app_users WHERE email = :email")
                .bind("email", adminEmail).map((row, metadata) -> row.get("id", Long.class))
                .one().block(Duration.ofSeconds(10));

        mvc.perform(post("/api/v1/reports").session(author).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"description\":\"Security test\",\"userId\":" + adminId + ",\"status\":\"RESOLVED\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.userId").value(authorId))
                .andExpect(jsonPath("$.status").value("PENDING"));
        var reportId = database.sql("SELECT id FROM reports WHERE user_id = :userId")
                .bind("userId", authorId).map((row, metadata) -> row.get("id", Long.class))
                .one().block(Duration.ofSeconds(10));
        mvc.perform(put("/api/v1/admin/reports/" + reportId + "/status").session(author).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"RESOLVED\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/v1/admin/reports/" + reportId + "/status").session(admin).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"RESOLVED\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(delete("/api/v1/auth/me").session(author).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"" + password + "\"}"))
                .andExpect(status().isNoContent());
        var anonymized = database.sql("SELECT user_id, status FROM reports WHERE id = :id")
                .bind("id", reportId).map((row, metadata) -> row.get("user_id") == null && "RESOLVED".equals(row.get("status", String.class)))
                .one().block(Duration.ofSeconds(10));
        assertThat(anonymized).isTrue();
    }

    private void register(String email, String password) throws Exception {
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\",\"displayName\":\"Test\"}"))
                .andExpect(status().isCreated());
    }

    private MockHttpSession login(String email, String password) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/v1/auth/login").with(csrf()).param("email", email).param("password", password))
                .andExpect(status().isNoContent()).andReturn().getRequest().getSession(false);
    }
}
