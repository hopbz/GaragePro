import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class BcryptGenerator {
    public static void main(String[] args) {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        String hash = encoder.encode("Admin@123");
        System.out.println("New Hash for Admin@123: " + hash);
        boolean matches = encoder.matches("Admin@123", "$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iKEOCin3qNPqLiK0lKF2DdTCX3Gu");
        System.out.println("Does old hash match Admin@123? " + matches);
    }
}
