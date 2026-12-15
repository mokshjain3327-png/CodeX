package com.sahayak.backend.officer.repository;

import java.sql.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import javax.sql.DataSource;

import com.sahayak.backend.officer.dto.AuditEventDto;
import com.sahayak.backend.officer.exception.OfficerRepositoryException;

public class JdbcOfficerAuditRepository {

    private final DataSource dataSource;

    public JdbcOfficerAuditRepository(DataSource dataSource) {
        this.dataSource = Objects.requireNonNull(dataSource);
    }

    private static final String AUDIT_SQL = """
        SELECT
            id,
            officer_id,
            application_id,
            action,
            reason_code,
            logged_at
        FROM audit_log
        WHERE EXISTS (
            SELECT 1
            FROM application a
            JOIN citizen_profile c ON c.id = a.citizen_id
            WHERE a.id = audit_log.application_id
              AND a.is_demo = TRUE
              AND c.is_demo = TRUE
        )
        ORDER BY logged_at DESC, id DESC
        """;

    public List<AuditEventDto> findAll() {

        List<AuditEventDto> events = new ArrayList<>();

        try (
            Connection connection = dataSource.getConnection();
            PreparedStatement ps =
                connection.prepareStatement(AUDIT_SQL);
            ResultSet rs = ps.executeQuery()
        ) {

            while (rs.next()) {

                String action = rs.getString("action");

                String resultingStatus = switch (action) {
                    case "APPROVE" -> "Completed";
                    case "RETURN" -> "Returned";
                    default -> null;
                };

                LocalDateTime timestamp =
                    rs.getObject("logged_at", LocalDateTime.class);

                events.add(new AuditEventDto(
                    String.valueOf(rs.getLong("id")),
                    rs.getString("officer_id"),
                    String.valueOf(rs.getLong("application_id")),
                    "BACKEND_DECISION",
                    timestamp.toString(),
                    null,
                    resultingStatus,
                    rs.getString("reason_code"),
                    null,
                    false
                ));
            }

            return List.copyOf(events);

        } catch (SQLException ex) {

            throw new OfficerRepositoryException(
                "Unable to retrieve officer audit history.", ex
            );
        }
    }
}
