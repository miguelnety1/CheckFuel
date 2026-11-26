package com.example.checkfuel;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class CheckFuelApplication {

    public static void main(String[] args) {

        System.out.println("Java version: "
                + System.getProperty("java.version"));

        System.out.println("Java home: "
                + System.getProperty("java.home"));

        SpringApplication.run(CheckFuelApplication.class, args);
    }
}
