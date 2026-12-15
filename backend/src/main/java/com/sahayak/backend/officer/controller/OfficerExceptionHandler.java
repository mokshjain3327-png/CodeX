package com.sahayak.backend.officer.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.sahayak.backend.officer.exception.*;

@RestControllerAdvice(assignableTypes = OfficerController.class)
public class OfficerExceptionHandler {

    @ExceptionHandler(InvalidOfficerRequestException.class)
    public ResponseEntity<Map<String, String>> invalidRequest(
            InvalidOfficerRequestException ex) {

        return error(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(ApplicationNotFoundException.class)
    public ResponseEntity<Map<String, String>> notFound(
            ApplicationNotFoundException ex) {

        return error(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(OfficerConflictException.class)
    public ResponseEntity<Map<String, String>> conflict(
            OfficerConflictException ex) {

        return error(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler({
        HttpMessageNotReadableException.class,
        MethodArgumentTypeMismatchException.class
    })
    public ResponseEntity<Map<String, String>> malformedRequest(
            Exception ex) {

        return error(
            HttpStatus.BAD_REQUEST,
            "Invalid request format."
        );
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> responseStatus(
            ResponseStatusException ex) {

        return ResponseEntity
            .status(ex.getStatusCode())
            .body(Map.of(
                "message",
                ex.getReason() == null
                    ? "Request rejected."
                    : ex.getReason()
            ));
    }

    @ExceptionHandler(OfficerRepositoryException.class)
    public ResponseEntity<Map<String, String>> databaseError(
            OfficerRepositoryException ex) {

        return error(
            HttpStatus.INTERNAL_SERVER_ERROR,
            "Database operation failed. Refresh before retrying."
        );
    }

    private ResponseEntity<Map<String, String>> error(
            HttpStatus status,
            String message) {

        return ResponseEntity
            .status(status)
            .body(Map.of(
                "message",
                message == null ? "Request failed." : message
            ));
    }
}
