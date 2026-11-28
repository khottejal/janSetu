package com.jansetu.workforce.constant;

public enum RoleEnum {
    CITIZEN,
    DEPT_HEAD,
    OFFICE_HEAD,
    FIELD_JE,
    ADMIN;

    public static RoleEnum fromString(String raw) {
        if (raw == null || raw.isBlank()) {
            return FIELD_JE;
        }
        try {
            return RoleEnum.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return FIELD_JE;
        }
    }
}
