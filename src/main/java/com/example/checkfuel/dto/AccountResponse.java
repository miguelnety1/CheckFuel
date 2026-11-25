package com.example.checkfuel.dto;

import com.example.checkfuel.model.UserAccount;

public record AccountResponse(Long id, String email, String displayName, String role) {

    public static AccountResponse from(UserAccount account) {
        return new AccountResponse(account.id(), account.email(), account.displayName(), account.role());
    }
}
