package com.sahayak.backend.officer.repository;

import java.sql.*;
import java.time.LocalDateTime;
import java.util.Objects;
import javax.sql.DataSource;

import com.sahayak.backend.officer.dto.*;
import com.sahayak.backend.officer.model.*;
import com.sahayak.backend.officer.exception.*;
import com.sahayak.backend.officer.service.OfficerRequestValidator;

public class JdbcOfficerDecisionRepository {

    private final DataSource dataSource;

    public JdbcOfficerDecisionRepository(DataSource dataSource) {
        this.dataSource = Objects.requireNonNull(dataSource);
    }

    public OfficerDecisionResponse decide(
            OfficerDecisionRequest request) {

        OfficerRequestValidator.validate(request);

        try (Connection connection = dataSource.getConnection()) {

            connection.setAutoCommit(false);

            try {

                ApplicationStage previousStage =
                    lockPendingApplication(
                        connection, request.applicationId()
                    );

                boolean returning =
                    request.action() == OfficerAction.RETURN;

                String reasonCode = returning
                    ? request.reasonCode()
                    : null;

                if (returning) {
                    validateReturnReason(connection, reasonCode);
                }

                ApplicationStatus newStatus = returning
                    ? ApplicationStatus.RETURNED
                    : ApplicationStatus.APPROVED;

                ApplicationStage newStage = returning
                    ? previousStage
                    : ApplicationStage.DECISION;

                LocalDateTime now = databaseTime(connection);

                updateApplication(
                    connection,
                    request.applicationId(),
                    previousStage,
                    newStage,
                    newStatus,
                    now
                );

                long decisionId = insertDecision(
                    connection, request, reasonCode, now
                );

                if (previousStage != newStage) {
                    insertStageLog(
                        connection,
                        request.applicationId(),
                        newStage,
                        now
                    );
                }

                long auditId = insertAudit(
                    connection, request, reasonCode, now
                );

                OfficerDecisionResponse response =
                    new OfficerDecisionResponse(
                        decisionId,
                        request.applicationId(),
                        newStage,
                        newStatus,
                        now,
                        auditId
                    );

                connection.commit();

                return response;

            } catch (SQLException | RuntimeException ex) {

                try {
                    connection.rollback();
                } catch (SQLException rollbackError) {
                    ex.addSuppressed(rollbackError);
                }

                throw ex;
            }

        } catch (SQLException ex) {
            throw new OfficerRepositoryException(
                "Unable to process officer decision.", ex
            );
        }
    }

    private ApplicationStage lockPendingApplication(
            Connection connection, Long applicationId)
            throws SQLException {

        String sql = """
            SELECT stage, status
            FROM application
            WHERE id = ? AND is_demo = TRUE
              AND EXISTS (SELECT 1 FROM citizen_profile c WHERE c.id = application.citizen_id AND c.is_demo = TRUE)
            FOR UPDATE
            """;

        try (PreparedStatement ps =
                connection.prepareStatement(sql)) {

            ps.setLong(1, applicationId);

            try (ResultSet rs = ps.executeQuery()) {

                if (!rs.next()) {
                    throw new ApplicationNotFoundException(
                        applicationId
                    );
                }

                if (!"PENDING".equals(rs.getString("status"))) {
                    throw new OfficerConflictException(
                        "Only pending applications can be decided."
                    );
                }

                return ApplicationStage.valueOf(
                    rs.getString("stage")
                );
            }
        }
    }

    private void validateReturnReason(
            Connection connection, String reasonCode)
            throws SQLException {

        String sql = """
            SELECT code
            FROM return_reason
            WHERE code = ?
            """;

        try (PreparedStatement ps =
                connection.prepareStatement(sql)) {

            ps.setString(1, reasonCode);

            try (ResultSet rs = ps.executeQuery()) {

                if (!rs.next()) {
                    throw new InvalidOfficerRequestException(
                        "Invalid return reason code."
                    );
                }
            }
        }
    }

    private LocalDateTime databaseTime(Connection connection)
            throws SQLException {

        try (
            PreparedStatement ps = connection.prepareStatement(
                "SELECT LOCALTIMESTAMP"
            );
            ResultSet rs = ps.executeQuery()
        ) {
            rs.next();
            return rs.getObject(1, LocalDateTime.class);
        }
    }

    private void updateApplication(
            Connection connection,
            Long applicationId,
            ApplicationStage previousStage,
            ApplicationStage newStage,
            ApplicationStatus newStatus,
            LocalDateTime now) throws SQLException {

        String sql = """
            UPDATE application
            SET status = ?,
                stage = ?,
                stage_entered_at = CASE
                    WHEN stage <> ? THEN ?
                    ELSE stage_entered_at
                END
            WHERE id = ? AND status = 'PENDING'
            """;

        try (PreparedStatement ps =
                connection.prepareStatement(sql)) {

            ps.setString(1, newStatus.name());
            ps.setString(2, newStage.name());
            ps.setString(3, newStage.name());
            ps.setObject(4, now);
            ps.setLong(5, applicationId);

            if (ps.executeUpdate() != 1) {
                throw new OfficerConflictException(
                    "Application status has changed."
                );
            }
        }
    }

    private long insertDecision(
            Connection connection,
            OfficerDecisionRequest request,
            String reasonCode,
            LocalDateTime now) throws SQLException {

        String sql = """
            INSERT INTO decision (
                application_id,
                officer_id,
                action,
                reason_code,
                note,
                decided_at
            )
            VALUES (?, ?, ?, ?, ?, ?)
            """;

        try (PreparedStatement ps =
                connection.prepareStatement(
                    sql, new String[]{"id"}
                )) {

            ps.setLong(1, request.applicationId());
            ps.setString(2, request.officerId());
            ps.setString(3, request.action().name());
            ps.setString(4, reasonCode);
            ps.setString(5, request.note());
            ps.setObject(6, now);

            ps.executeUpdate();

            try (ResultSet keys = ps.getGeneratedKeys()) {

                if (!keys.next()) {
                    throw new SQLException(
                        "Decision ID was not generated."
                    );
                }

                return keys.getLong(1);
            }
        }
    }

    private void insertStageLog(
            Connection connection,
            Long applicationId,
            ApplicationStage stage,
            LocalDateTime now) throws SQLException {

        String sql = """
            INSERT INTO stage_log (
                application_id, stage, entered_at, note
            )
            VALUES (?, ?, ?, ?)
            """;

        try (PreparedStatement ps =
                connection.prepareStatement(sql)) {

            ps.setLong(1, applicationId);
            ps.setString(2, stage.name());
            ps.setObject(3, now);
            ps.setString(4, "Stage updated by officer decision.");

            ps.executeUpdate();
        }
    }

    private long insertAudit(
            Connection connection,
            OfficerDecisionRequest request,
            String reasonCode,
            LocalDateTime now) throws SQLException {

        String sql = """
            INSERT INTO audit_log (
                officer_id,
                application_id,
                action,
                reason_code,
                logged_at
            )
            VALUES (?, ?, ?, ?, ?)
            """;

        try (PreparedStatement ps =
                connection.prepareStatement(sql, new String[]{"id"})) {

            ps.setString(1, request.officerId());
            ps.setLong(2, request.applicationId());
            ps.setString(3, request.action().name());
            ps.setString(4, reasonCode);
            ps.setObject(5, now);

            if (ps.executeUpdate() != 1) {
                throw new SQLException("Audit insert failed.");
            }

            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (!keys.next()) {
                    throw new SQLException(
                        "Audit ID was not generated."
                    );
                }

                return keys.getLong(1);
            }
        }
    }
}
