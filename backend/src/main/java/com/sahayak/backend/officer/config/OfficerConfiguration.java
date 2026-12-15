package com.sahayak.backend.officer.config;

import javax.sql.DataSource;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.sahayak.backend.officer.repository.*;
import com.sahayak.backend.officer.service.*;

@Configuration
public class OfficerConfiguration {

    @Bean
    public JdbcOfficerRepository officerRepository(
            DataSource dataSource) {

        return new JdbcOfficerRepository(dataSource);
    }

    @Bean
    public JdbcOfficerApplicationRepository officerApplicationRepository(
            DataSource dataSource) {

        return new JdbcOfficerApplicationRepository(dataSource);
    }

    @Bean
    public JdbcOfficerDecisionRepository officerDecisionRepository(
            DataSource dataSource) {

        return new JdbcOfficerDecisionRepository(dataSource);
    }

    @Bean
    public JdbcOfficerAuditRepository officerAuditRepository(
            DataSource dataSource) {

        return new JdbcOfficerAuditRepository(dataSource);
    }

    @Bean
    public DefaultOfficerService defaultOfficerService(
            JdbcOfficerRepository repository,
            JdbcOfficerDecisionRepository decisionRepository,
            JdbcOfficerAuditRepository auditRepository) {

        return new DefaultOfficerService(
            repository,
            decisionRepository,
            auditRepository
        );
    }

    @Bean
    public OfficerApiService officerApiService(
            DefaultOfficerService officerService,
            JdbcOfficerApplicationRepository applicationRepository) {

        return new OfficerApiService(
            officerService,
            applicationRepository
        );
    }
}
