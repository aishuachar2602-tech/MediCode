package com.medicode.dto;

import java.util.ArrayList;
import java.util.List;

public class ValidationResult {
    private boolean valid;
    private List<String> blockingErrors = new ArrayList<>();
    private List<String> warnings = new ArrayList<>();

    public ValidationResult() {}

    public ValidationResult(boolean valid, List<String> blockingErrors, List<String> warnings) {
        this.valid = valid;
        this.blockingErrors = blockingErrors;
        this.warnings = warnings;
    }

    public boolean isValid() { return valid; }
    public void setValid(boolean valid) { this.valid = valid; }

    public List<String> getBlockingErrors() { return blockingErrors; }
    public void setBlockingErrors(List<String> blockingErrors) { this.blockingErrors = blockingErrors; }

    public List<String> getWarnings() { return warnings; }
    public void setWarnings(List<String> warnings) { this.warnings = warnings; }

    public void addBlockingError(String error) {
        this.blockingErrors.add(error);
        this.valid = false;
    }

    public void addWarning(String warning) {
        this.warnings.add(warning);
    }
}
