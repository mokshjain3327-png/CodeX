package com.sahayak.backend.officer.repository;

import java.sql.*;
import java.time.LocalDateTime;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import javax.sql.DataSource;

import com.sahayak.backend.officer.dto.OfficerQueueItem;
import com.sahayak.backend.officer.dto.ReturnReasonDto;
import com.sahayak.backend.officer.model.ApplicationStage;
import com.sahayak.backend.officer.model.ApplicationStatus;
import com.sahayak.backend.officer.exception.OfficerRepositoryException;

public class JdbcOfficerRepository implements OfficerRepository {

    private final DataSource dataSource;

    public JdbcOfficerRepository(DataSource dataSource) {
        this.dataSource = Objects.requireNonNull(dataSource);
    }

    private static final String PENDING_APPLICATIONS_SQL = """
        SELECT
            a.id AS application_id,
            c.id AS citizen_id,
            c.full_name AS citizen_name,
            s.id AS scheme_id,
            s.name AS scheme_name,
            i.id AS institute_id,
            i.name AS institute_name,
            a.stage,
            a.status,
            a.created_at,
            a.stage_entered_at
        FROM application a
        JOIN citizen_profile c ON c.id = a.citizen_id
        JOIN scheme s ON s.id = a.scheme_id
        LEFT JOIN institute i ON i.id = a.institute_id
        WHERE a.status = ? AND a.is_demo = TRUE AND c.is_demo = TRUE
        ORDER BY a.stage_entered_at ASC, a.id ASC
        """;

    private static final String RETURN_REASONS_SQL = """
        SELECT code, description
        FROM return_reason
        ORDER BY code
        """;

    @Override
    public List<OfficerQueueItem> findPendingApplications() {

        List<OfficerQueueItem> applications = new ArrayList<>();

        try (
            Connection connection = dataSource.getConnection();
            PreparedStatement statement =
                connection.prepareStatement(PENDING_APPLICATIONS_SQL)
        ) {

            statement.setString(1, ApplicationStatus.PENDING.name());

            try (ResultSet rs = statement.executeQuery()) {

                while (rs.next()) {
                    applications.add(mapQueueItem(rs));
                }
            }

            return List.copyOf(applications);

        } catch (SQLException ex) {
            throw new OfficerRepositoryException(
                "Unable to fetch pending applications.", ex
            );
        }
    }

    @Override
    public List<ReturnReasonDto> findReturnReasons() {

        List<ReturnReasonDto> reasons = new ArrayList<>();

        try (
            Connection connection = dataSource.getConnection();
            PreparedStatement statement =
                connection.prepareStatement(RETURN_REASONS_SQL);
            ResultSet rs = statement.executeQuery()
        ) {

            while (rs.next()) {
                reasons.add(new ReturnReasonDto(
                    rs.getString("code"),
                    rs.getString("description")
                ));
            }

            return List.copyOf(reasons);

        } catch (SQLException ex) {
            throw new OfficerRepositoryException(
                "Unable to fetch return reasons.", ex
            );
        }
    }

    private OfficerQueueItem mapQueueItem(ResultSet rs)
            throws SQLException {

        LocalDateTime createdAt =
            rs.getObject("created_at", LocalDateTime.class);

        LocalDateTime stageEnteredAt =
            rs.getObject("stage_entered_at", LocalDateTime.class);

        long daysWaiting = Math.max(
            0,
            Duration.between(
                stageEnteredAt,
                LocalDateTime.now()
            ).toDays()
        );

        return new OfficerQueueItem(
            rs.getLong("application_id"),
            rs.getLong("citizen_id"),
            rs.getString("citizen_name"),
            rs.getString("scheme_id"),
            rs.getString("scheme_name"),
            rs.getObject("institute_id", Long.class),
            rs.getString("institute_name"),
            ApplicationStage.valueOf(rs.getString("stage")),
            ApplicationStatus.valueOf(rs.getString("status")),
            createdAt,
            stageEnteredAt,
            daysWaiting
        );
    }
}
