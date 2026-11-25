package com.example.checkfuel.controller;

import com.example.checkfuel.dto.CreateReportRequest;
import com.example.checkfuel.dto.UpdateReportStatusRequest;
import com.example.checkfuel.model.Report;
import com.example.checkfuel.service.ReportService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class ReportController {
    private final ReportService reports;

    public ReportController(ReportService reports) {
        this.reports = reports;
    }

    @PostMapping("/reports")
    @ResponseStatus(HttpStatus.CREATED)
    public Report create(@Valid @RequestBody CreateReportRequest request, Principal principal) {
        return reports.create(principal.getName(), request);
    }

    @GetMapping("/admin/reports")
    public List<Report> recent(@RequestParam(defaultValue = "9223372036854775807") long beforeId) {
        return reports.recent(beforeId);
    }

    @PutMapping("/admin/reports/{id}/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateStatus(@PathVariable long id, @Valid @RequestBody UpdateReportStatusRequest request) {
        reports.updateStatus(id, request.status());
    }
}
