package com.example.checkfuel.dto;

import com.example.checkfuel.model.UserAccount;

public record AccountResponse(Long id, String email, String displayName) {

    public static AccountResponse from(UserAccount account) {
        return new AccountResponse(account.id(), account.email(), account.displayName());
    }
}
