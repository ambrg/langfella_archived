package com.zenkodyazilim.langfella.features.translation.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.PropertySource;

@Configuration
@PropertySource(value = "classpath:api-keys.properties", ignoreResourceNotFound = true)
public class ApiKeysConfiguration {
}

