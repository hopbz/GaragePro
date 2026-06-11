package com.garage.management;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableJpaAuditing
public class GarageManagementApplication {
    public static void main(String[] args) {
        SpringApplication.run(GarageManagementApplication.class, args);
    }
}
