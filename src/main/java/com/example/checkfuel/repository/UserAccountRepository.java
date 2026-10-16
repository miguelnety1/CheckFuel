package com.example.checkfuel.repository;

import com.example.checkfuel.model.UserAccount;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Mono;

public interface UserAccountRepository extends ReactiveCrudRepository<UserAccount, Long> {

    Mono<UserAccount> findByEmail(String email);
}
