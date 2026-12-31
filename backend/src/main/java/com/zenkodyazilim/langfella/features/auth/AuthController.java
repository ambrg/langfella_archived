package com.zenkodyazilim.langfella.features.auth;

import com.zenkodyazilim.langfella.common.security.CustomUser;
import com.zenkodyazilim.langfella.common.security.CustomUserDetailsService;
import com.zenkodyazilim.langfella.common.security.JwtUtil;
import com.zenkodyazilim.langfella.common.security.UserRepository;
import com.zenkodyazilim.langfella.features.auth.dtos.LoginRequest;
import com.zenkodyazilim.langfella.features.auth.dtos.LoginResponse;
import com.zenkodyazilim.langfella.features.auth.dtos.RegisterRequest;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;

/**
 * A login gives a short-lived JWT, and a refresh token to get the next JWT with.
 * The refresh token is in an HttpOnly cookie, so scripts on the page can't read it.
 */
@RestController
@RequestMapping(AuthController.PATH)
@AllArgsConstructor
public class AuthController {
    static final String PATH = "/api/auth";
    static final String REFRESH_COOKIE = "langfella_refresh";

    private final JwtUtil jwtUtils;
    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final CustomUserDetailsService userDetailsService;
    private final RegistrationService registrationService;
    private final RefreshTokenService refreshTokenService;

    @PostMapping("/register")
    public ResponseEntity<LoginResponse> register(@Valid @RequestBody RegisterRequest registerRequest,
                                                  HttpServletRequest request) {
        return startSession(registrationService.register(registerRequest), request);
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest loginRequest,
                                               HttpServletRequest request) {
        var email = RegistrationService.normalizeEmail(loginRequest.email());
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, loginRequest.password()));
        } catch (AuthenticationException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong email or password");
        }
        return startSession(userRepository.findByEmail(email).orElseThrow(), request);
    }

    @PostMapping("/refresh")
    public ResponseEntity<LoginResponse> refresh(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
                                                 HttpServletRequest request) {
        if (refreshToken == null) {
            throw sessionEnded();
        }
        var user = refreshTokenService.use(refreshToken)
                .flatMap(userRepository::findById)
                .orElseThrow(AuthController::sessionEnded);
        return withSession(user, refreshToken, request);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
                                       HttpServletRequest request) {
        if (refreshToken != null) {
            refreshTokenService.revoke(refreshToken);
        }
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, refreshCookie("", Duration.ZERO, request))
                .build();
    }

    private ResponseEntity<LoginResponse> startSession(CustomUser user, HttpServletRequest request) {
        return withSession(user, refreshTokenService.create(user.getId()), request);
    }

    private ResponseEntity<LoginResponse> withSession(CustomUser user, String refreshToken, HttpServletRequest request) {
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie(refreshToken, refreshTokenService.getLifetime(), request))
                .body(toResponse(user));
    }

    private LoginResponse toResponse(CustomUser user) {
        var jwt = jwtUtils.generateTokenFromUserDetails(userDetailsService.loadUserByUsername(user.getEmail()));
        return new LoginResponse(user.getId(), user.getEmail(), user.getUsername(), jwt);
    }

    private static String refreshCookie(String value, Duration maxAge, HttpServletRequest request) {
        return ResponseCookie.from(REFRESH_COOKIE, value)
                .httpOnly(true)
                .secure(request.isSecure())
                .sameSite("Strict")
                .path(PATH)
                .maxAge(maxAge)
                .build()
                .toString();
    }

    private static ResponseStatusException sessionEnded() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Your session has ended. Please log in again.");
    }
}
