package com.zenkodyazilim.langfella.integration.auth;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@ActiveProfiles("test")
public class AuthControllerTest {
    private static final String COOKIE = "langfella_refresh";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JdbcTemplate jdbcTemplate;
    @Autowired
    private EntityManager entityManager;

    @Test
    public void testRegisteringLogsIn() throws Exception {
        var response = register("Reader@Example.com", "long enough");

        assertEquals("reader@example.com", JsonPath.read(response.getContentAsString(), "$.email"));
        mockMvc.perform(get("/api/words").header("Authorization", "Bearer " + jwt(response)))
                .andExpect(status().isOk());
    }

    @Test
    public void testRefreshTokenIsNotReadableByScripts() throws Exception {
        var cookie = register("reader@example.com", "long enough").getHeader("Set-Cookie");

        assertNotNull(cookie);
        assertTrue(cookie.contains("HttpOnly"));
        assertTrue(cookie.contains("Secure"));
        assertTrue(cookie.contains("SameSite=Strict"));
        assertTrue(cookie.contains("Path=/api/auth"));
    }

    @Test
    public void testLoginIgnoresTheCaseOfTheEmail() throws Exception {
        register("reader@example.com", "long enough");

        login("READER@example.com", "long enough").andExpect(status().isOk());
    }

    @Test
    public void testLoginWithWrongPassword() throws Exception {
        register("reader@example.com", "long enough");

        login("reader@example.com", "something else")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Wrong email or password"));
        login("nobody@example.com", "something else")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Wrong email or password"));
    }

    @Test
    public void testEmailCanBeRegisteredOnce() throws Exception {
        register("reader@example.com", "long enough");

        postRegister("READER@example.com", "long enough")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This email address is already registered"));
    }

    @Test
    public void testShortPasswordIsRefused() throws Exception {
        postRegister("reader@example.com", "short")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Password must be between 8 and 72 characters"));
    }

    @Test
    public void testRefreshGivesANewWorkingLogin() throws Exception {
        var cookie = register("reader@example.com", "long enough").getCookie(COOKIE);

        var refreshed = mockMvc.perform(post("/api/auth/refresh").cookie(cookie))
                .andExpect(status().isOk())
                .andExpect(cookie().maxAge(COOKIE, 30 * 24 * 60 * 60))
                .andReturn().getResponse();

        mockMvc.perform(get("/api/words").header("Authorization", "Bearer " + jwt(refreshed)))
                .andExpect(status().isOk());
    }

    @Test
    public void testRefreshIsRefusedWithoutAValidToken() throws Exception {
        mockMvc.perform(post("/api/auth/refresh")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/auth/refresh").cookie(new Cookie(COOKIE, "made-up")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    public void testRefreshIsRefusedAfterLogout() throws Exception {
        var cookie = register("reader@example.com", "long enough").getCookie(COOKIE);

        mockMvc.perform(post("/api/auth/logout").cookie(cookie))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge(COOKIE, 0));

        mockMvc.perform(post("/api/auth/refresh").cookie(cookie)).andExpect(status().isUnauthorized());
    }

    @Test
    public void testRefreshIsRefusedAfterItsLifetime() throws Exception {
        var cookie = register("reader@example.com", "long enough").getCookie(COOKIE);
        jdbcTemplate.update("update refresh_tokens set expires_at = dateadd('SECOND', -1, current_timestamp)");
        entityManager.clear(); // so that the changed row is read again

        mockMvc.perform(post("/api/auth/refresh").cookie(cookie)).andExpect(status().isUnauthorized());
    }

    @Test
    public void testOnlyTheFrontendIsAllowedByCors() throws Exception {
        mockMvc.perform(options("/api/words")
                        .header("Origin", "http://localhost:4200")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"));
        mockMvc.perform(options("/api/words")
                        .header("Origin", "http://evil.example")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }

    private MockHttpServletResponse register(String email, String password) throws Exception {
        return postRegister(email, password).andExpect(status().isOk()).andReturn().getResponse();
    }

    private ResultActions postRegister(String email, String password) throws Exception {
        return mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email": "%s", "password": "%s", "userName": "Reader", "languageCode": "en"}
                        """.formatted(email, password)));
    }

    private ResultActions login(String email, String password) throws Exception {
        return mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email": "%s", "password": "%s"}
                        """.formatted(email, password)));
    }

    private static String jwt(MockHttpServletResponse response) throws Exception {
        return JsonPath.read(response.getContentAsString(), "$.jwt");
    }
}
