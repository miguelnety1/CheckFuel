package com.example.checkfuel;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = "price-history.initial-delay-ms=3600000")
class CheckFuelApplicationTests {

    @Test
    void contextLoads() {
    }

}
