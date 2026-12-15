package com.sahayak.backend.officer.repository;

import java.sql.*;
import java.util.*;
import java.time.LocalDateTime;
import javax.sql.DataSource;

import com.sahayak.backend.officer.dto.ApplicationRecordDto;
import com.sahayak.backend.officer.dto.ApplicationRecordDto.*;
import com.sahayak.backend.officer.exception.*;

public class JdbcOfficerApplicationRepository {

    private final DataSource dataSource;

    public JdbcOfficerApplicationRepository(DataSource dataSource) {
        this.dataSource = Objects.requireNonNull(dataSource);
    }

    private static final String APPLICATION_SQL = """
        SELECT
            a.id,
            a.citizen_id,
            a.scheme_id,
            a.stage,
            a.status,
            a.created_at,
            a.stage_entered_at,
            c.full_name,
            s.name AS scheme_name,
            i.name AS institute_name,
            i.district
        FROM application a
        JOIN citizen_profile c ON c.id = a.citizen_id
        JOIN scheme s ON s.id = a.scheme_id
        LEFT JOIN institute i ON i.id = a.institute_id
        WHERE a.is_demo = TRUE AND c.is_demo = TRUE
        """;

    public List<ApplicationRecordDto> findAll() {
        return findApplications(null);
    }

    public ApplicationRecordDto findById(Long id) {

        return findApplications(id)
            .stream()
            .findFirst()
            .orElseThrow(() ->
                new ApplicationNotFoundException(id)
            );
    }

    private List<ApplicationRecordDto> findApplications(Long id) {

        List<ApplicationRecordDto> applications =
            new ArrayList<>();

        String sql = APPLICATION_SQL
            + (id == null ? "" : " AND a.id = ?")
            + " ORDER BY a.created_at DESC, a.id DESC";

        try (Connection connection = dataSource.getConnection()) {

            connection.setReadOnly(true);
            connection.setTransactionIsolation(
                Connection.TRANSACTION_REPEATABLE_READ
            );
            connection.setAutoCommit(false);

            try (PreparedStatement ps =
                    connection.prepareStatement(sql)) {

                if (id != null) {
                    ps.setLong(1, id);
                }

                try (ResultSet rs = ps.executeQuery()) {

                    while (rs.next()) {
                        applications.add(
                            mapApplication(connection, rs)
                        );
                    }
                }

                connection.commit();

                return List.copyOf(applications);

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
                "Unable to retrieve applications.", ex
            );
        }
    }

    private ApplicationRecordDto mapApplication(
            Connection connection,
            ResultSet rs) throws SQLException {

        long id = rs.getLong("id");

        String applicationId = String.valueOf(id);
        String schemeId = rs.getString("scheme_id");
        String scheme = rs.getString("scheme_name");
        String name = rs.getString("full_name");
        String institute = rs.getString("institute_name");

        String district = rs.getString("district");

        String stage = mapStage(rs.getString("stage"));
        String status = mapStatus(rs.getString("status"));

        String submittedAt = timestamp(rs, "created_at");
        String stageEnteredAt = timestamp(rs, "stage_entered_at");

        List<HistoryEventDto> history =
            new ArrayList<>();

        List<DecisionSummaryDto> decisions =
            new ArrayList<>();

        List<ReturnEventDto> returns =
            new ArrayList<>();

        history.add(new HistoryEventDto(
            "submission-" + id,
            submittedAt,
            "SUBMITTED",
            null,
            String.valueOf(rs.getLong("citizen_id")),
            "Applicant",
            "Application submitted.",
            null,
            "Pending",
            null,
            null
        ));

        loadStageHistory(connection, id, history);

        String completedAt = loadDecisions(
            connection,
            id,
            scheme,
            institute,
            decisions,
            history,
            returns
        );

        history.sort(
            Comparator.comparing(event ->
                LocalDateTime.parse(event.timestamp())
            )
        );

        return new ApplicationRecordDto(
            applicationId,
            name,
            "DEMO-****-" + rs.getLong("citizen_id"),
            initials(name),
            scheme,
            institute,
            district == null ? "Not recorded" : district,
            submittedAt,
            stageEnteredAt,
            "Completed".equals(status) ? completedAt : null,
            stage,
            status,
            loadDocuments(connection, schemeId),
            "Document verification results are not recorded.",
            loadRules(connection, schemeId),
            List.copyOf(decisions),
            List.copyOf(history),
            List.copyOf(returns)
        );
    }

    private List<DocumentDto> loadDocuments(
            Connection connection,
            String schemeId) throws SQLException {

        List<DocumentDto> documents = new ArrayList<>();

        String sql = """
            SELECT id, name, description, mandatory
            FROM required_document
            WHERE scheme_id = ?
            ORDER BY sort_order, id
            """;

        try (PreparedStatement ps =
                connection.prepareStatement(sql)) {

            ps.setString(1, schemeId);

            try (ResultSet rs = ps.executeQuery()) {

                while (rs.next()) {

                    documents.add(new DocumentDto(
                        String.valueOf(rs.getLong("id")),
                        rs.getString("name"),
                        rs.getBoolean("mandatory")
                            ? "Required"
                            : "Optional",
                        "Unavailable",
                        null,
                        "Submission and verification not recorded.",
                        null
                    ));
                }
            }
        }

        return List.copyOf(documents);
    }

    private List<RuleAssessmentDto> loadRules(
            Connection connection,
            String schemeId) throws SQLException {

        List<RuleAssessmentDto> rules = new ArrayList<>();

        String sql = """
            SELECT id, code, official_text,
                   source_url, last_verified
            FROM rule
            WHERE scheme_id = ?
            ORDER BY sort_order, id
            """;

        try (PreparedStatement ps =
                connection.prepareStatement(sql)) {

            ps.setString(1, schemeId);

            try (ResultSet rs = ps.executeQuery()) {

                while (rs.next()) {

                    rules.add(new RuleAssessmentDto(
                        String.valueOf(rs.getLong("id")),
                        rs.getString("code"),
                        "NEEDS_VERIFICATION",
                        rs.getString("official_text")
                            + " Evaluation result not available.",
                        rs.getString("source_url"),
                        rs.getDate("last_verified").toString()
                    ));
                }
            }
        }

        return List.copyOf(rules);
    }

    private void loadStageHistory(
            Connection connection,
            long applicationId,
            List<HistoryEventDto> history)
            throws SQLException {

        String sql = """
            SELECT id, stage, entered_at, note
            FROM stage_log
            WHERE application_id = ?
            ORDER BY entered_at, id
            """;

        try (PreparedStatement ps =
                connection.prepareStatement(sql)) {

            ps.setLong(1, applicationId);

            try (ResultSet rs = ps.executeQuery()) {

                while (rs.next()) {

                    String stage = mapStage(
                        rs.getString("stage")
                    );

                    history.add(new HistoryEventDto(
                        "stage-" + rs.getLong("id"),
                        timestamp(rs, "entered_at"),
                        "STAGE_ENTERED",
                        stage,
                        "SYSTEM",
                        "System",
                        "Application entered " + stage,
                        null,
                        null,
                        null,
                        rs.getString("note")
                    ));
                }
            }
        }
    }

    private String loadDecisions(
            Connection connection,
            long applicationId,
            String scheme,
            String institute,
            List<DecisionSummaryDto> decisions,
            List<HistoryEventDto> history,
            List<ReturnEventDto> returns)
            throws SQLException {

        String completedAt = null;

        String sql = """
            SELECT id, officer_id, action,
                   reason_code, note, decided_at
            FROM decision
            WHERE application_id = ?
            ORDER BY decided_at, id
            """;

        try (PreparedStatement ps =
                connection.prepareStatement(sql)) {

            ps.setLong(1, applicationId);

            try (ResultSet rs = ps.executeQuery()) {

                while (rs.next()) {

                    String id = "decision-" + rs.getLong("id");

                    boolean returned =
                        "RETURN".equals(rs.getString("action"));

                    String action = returned
                        ? "RETURN" : "ACCEPT";

                    String resultingStatus = returned
                        ? "Returned" : "Completed";

                    String time = timestamp(rs, "decided_at");
                    String officer = rs.getString("officer_id");
                    String reason = rs.getString("reason_code");
                    String note = rs.getString("note");

                    String historicalStage = findHistoricalStage(
                        connection,
                        applicationId,
                        rs.getObject(
                            "decided_at", LocalDateTime.class
                        )
                    );

                    decisions.add(new DecisionSummaryDto(
                        id,
                        action,
                        officer,
                        time,
                        null,
                        resultingStatus,
                        reason,
                        note,
                        false
                    ));

                    history.add(new HistoryEventDto(
                        id,
                        time,
                        returned ? "RETURNED" : "ACCEPTED",
                        historicalStage,
                        officer,
                        "Officer",
                        returned
                            ? "Application returned."
                            : "Application approved.",
                        null,
                        resultingStatus,
                        reason,
                        note
                    ));

                    if (returned && historicalStage != null) {

                        returns.add(new ReturnEventDto(
                            id,
                            String.valueOf(applicationId),
                            scheme,
                            institute,
                            historicalStage,
                            reason,
                            time,
                            officer,
                            note
                        ));
                    }

                    if (!returned) {
                        completedAt = time;
                    }
                }
            }
        }

        return completedAt;
    }

    private String findHistoricalStage(
            Connection connection,
            long applicationId,
            LocalDateTime decisionTime)
            throws SQLException {

        String sql = """
            SELECT stage
            FROM stage_log
            WHERE application_id = ?
              AND entered_at <= ?
            ORDER BY entered_at DESC, id DESC
            LIMIT 1
            """;

        try (PreparedStatement ps =
                connection.prepareStatement(sql)) {

            ps.setLong(1, applicationId);
            ps.setObject(2, decisionTime);

            try (ResultSet rs = ps.executeQuery()) {

                return rs.next()
                    ? mapStage(rs.getString("stage"))
                    : null;
            }
        }
    }

    private static String mapStage(String stage) {

        return switch (stage) {

            case "SUBMITTED", "DOCUMENT_CHECK"
                -> "Document Review";

            case "VERIFICATION"
                -> "Eligibility Check";

            case "DECISION"
                -> "Payment Approval";

            default -> throw new IllegalStateException(
                "Unsupported database stage: " + stage
            );
        };
    }

    private static String mapStatus(String status) {

        return switch (status) {

            case "PENDING" -> "Pending";

            case "RETURNED" -> "Returned";

            case "APPROVED" -> "Completed";

            default -> throw new IllegalStateException(
                "Unsupported database status: " + status
            );
        };
    }

    private static String timestamp(
            ResultSet rs, String column)
            throws SQLException {

        return rs.getObject(
            column, LocalDateTime.class
        ).toString();
    }

    private static String initials(String name) {

        StringBuilder result = new StringBuilder();

        for (String part : name.trim().split("\\s+")) {

            if (!part.isEmpty()) {
                result.append(
                    Character.toUpperCase(part.charAt(0))
                );
            }

            if (result.length() == 2) {
                break;
            }
        }

        return result.toString();
    }
}
