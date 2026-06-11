package com.garage.management.controller;

import io.swagger.v3.oas.annotations.Hidden;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.view.RedirectView;

@RestController
@Hidden
public class RedirectController {

    @GetMapping("/")
    public RedirectView redirectToSwagger(HttpServletRequest request) {
        return new RedirectView(request.getContextPath() + "/swagger-ui/index.html");
    }
}
