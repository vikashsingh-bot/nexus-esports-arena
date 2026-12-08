package com.nexus.esports;

import java.io.IOException;
import java.io.PrintWriter;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Arrays;
import java.util.List;
import java.util.regex.Pattern;

// =============================================================================
// SERVLET SPECIFICATION NOTE:
// For Apache Tomcat 8 / 9 (Java EE): use javax.servlet.*
// For Apache Tomcat 10 / 11 (Jakarta EE): replace 'javax.servlet' with 'jakarta.servlet'
// =============================================================================
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/**
 * =============================================================================
 * Project: Nexus Esports Arena - Online Tournament Registration Platform
 * Course:  Project-I (B308), BCA 3rd Semester, Session 2026-27
 * College: M.M. Institute of Computer Technology & Business Management (MMICT&BM)
 *          Maharishi Markandeshwar (Deemed to be University), Mullana-Ambala
 * Team:    Avinash Kumar (Roll No: 13250241) & Vikash Singh Maharana (Roll No: 13250566)
 * Guide:   Dr. Poonam Singh
 *
 * File: RegisterServlet.java
 * Role: Controller / Server-Side Handler for Tournament Registrations (GET & POST)
 * =============================================================================
 */
@WebServlet(name = "RegisterServlet", urlPatterns = {"/RegisterServlet", "/register"})
public class RegisterServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;

    // Database Connection Credentials (configure according to your local MySQL setup)
    private static final String DB_DRIVER = "com.mysql.cj.jdbc.Driver";
    private static final String DB_URL = "jdbc:mysql://localhost:3306/nexus_esports_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC";
    private static final String DB_USER = "root";
    private static final String DB_PASSWORD = "root";

    // Allowed tournament games (validates against unauthorized or tampered options)
    private static final List<String> VALID_GAMES = Arrays.asList(
        "BGMI",
        "Free Fire",
        "Valorant",
        "Counter-Strike 2",
        "Call of Duty Mobile",
        "League of Legends",
        "Dota 2",
        "Mobile Legends",
        "EA FC (FIFA)",
        "Tekken 8"
    );

    private static final Pattern EMAIL_PATTERN = Pattern.compile(
        "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,6}$"
    );

    @Override
    public void init() throws ServletException {
        super.init();
        try {
            Class.forName(DB_DRIVER);
        } catch (ClassNotFoundException e) {
            System.err.println("[Nexus Arena] MySQL JDBC Driver not found: " + e.getMessage());
        }
    }

    /**
     * Handles HTTP GET requests to return recent registrations JSON for the live roster feed.
     */
    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");
        response.setCharacterEncoding("UTF-8");
        response.setContentType("application/json");

        StringBuilder json = new StringBuilder();
        json.append("{\"success\":true,\"registrations\":[");

        String selectSQL = "SELECT id, player_name, team_name, game, registered_at FROM REGISTRATIONS ORDER BY registered_at DESC LIMIT 12";

        try (Connection conn = DriverManager.getConnection(DB_URL, DB_USER, DB_PASSWORD);
             PreparedStatement pstmt = conn.prepareStatement(selectSQL);
             ResultSet rs = pstmt.executeQuery()) {

            boolean first = true;
            while (rs.next()) {
                if (!first) json.append(",");
                first = false;
                int id = rs.getInt("id");
                json.append("{");
                json.append("\"id\":").append(id).append(",");
                json.append("\"entry_code\":\"NX-").append(1000 + id).append("\",");
                json.append("\"player_name\":\"").append(escapeJson(rs.getString("player_name"))).append("\",");
                json.append("\"team_name\":\"").append(escapeJson(rs.getString("team_name"))).append("\",");
                json.append("\"game\":\"").append(escapeJson(rs.getString("game"))).append("\",");
                json.append("\"registered_at\":\"").append(escapeJson(String.valueOf(rs.getTimestamp("registered_at")))).append("\"");
                json.append("}");
            }
        } catch (SQLException ex) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().print("{\"success\":false,\"message\":\"Database read error.\"}");
            return;
        }

        json.append("]}");
        response.getWriter().print(json.toString());
    }

    /**
     * Handles HTTP POST requests sent from the registration form.
     */
    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");
        response.setCharacterEncoding("UTF-8");

        String playerName = request.getParameter("player_name");
        String email = request.getParameter("email");
        String teamName = request.getParameter("team_name");
        String game = request.getParameter("game");

        String requestedWith = request.getHeader("X-Requested-With");
        String acceptHeader = request.getHeader("Accept");
        boolean isAjax = (requestedWith != null && requestedWith.equalsIgnoreCase("XMLHttpRequest"))
                      || (acceptHeader != null && acceptHeader.contains("application/json"));

        String validationError = validateInputs(playerName, email, game);
        if (validationError != null) {
            if (isAjax) {
                sendJsonResponse(response, HttpServletResponse.SC_BAD_REQUEST, false, validationError, null, null, null);
            } else {
                sendHtmlErrorResponse(response, validationError);
            }
            return;
        }

        playerName = playerName.trim();
        email = email.trim().toLowerCase();
        teamName = teamName != null ? teamName.trim() : "";
        game = game.trim();

        String insertSQL = "INSERT INTO REGISTRATIONS (player_name, email, team_name, game) VALUES (?, ?, ?, ?)";

        try (Connection conn = DriverManager.getConnection(DB_URL, DB_USER, DB_PASSWORD);
             PreparedStatement pstmt = conn.prepareStatement(insertSQL, Statement.RETURN_GENERATED_KEYS)) {

            pstmt.setString(1, playerName);
            pstmt.setString(2, email);
            pstmt.setString(3, teamName);
            pstmt.setString(4, game);

            int rowsAffected = pstmt.executeUpdate();
            int registrationId = -1;

            if (rowsAffected > 0) {
                try (ResultSet generatedKeys = pstmt.getGeneratedKeys()) {
                    if (generatedKeys.next()) {
                        registrationId = generatedKeys.getInt(1);
                    }
                }

                String entryCode = "NX-" + (1000 + registrationId);
                if (isAjax) {
                    sendJsonResponse(response, HttpServletResponse.SC_OK, true,
                            "Registration successful! You have been drafted for the arena.",
                            entryCode, playerName, game);
                } else {
                    sendHtmlSuccessResponse(response, entryCode, playerName, teamName, email, game);
                }
            } else {
                throw new SQLException("Failed to record registration in the database.");
            }

        } catch (SQLException ex) {
            System.err.println("[Nexus Arena] SQL Error during registration: " + ex.getMessage());
            boolean isDuplicate = "23000".equals(ex.getSQLState());
            int status = isDuplicate ? HttpServletResponse.SC_CONFLICT : HttpServletResponse.SC_INTERNAL_SERVER_ERROR;
            String errorMsg = isDuplicate
                    ? "This email is already registered for " + game + "."
                    : "A database error occurred while processing your entry. Please try again.";

            if (isAjax) {
                sendJsonResponse(response, status, false, errorMsg, null, null, null);
            } else {
                sendHtmlErrorResponse(response, errorMsg);
            }
        }
    }

    private String validateInputs(String playerName, String email, String game) {
        if (playerName == null || playerName.trim().isEmpty()) {
            return "Player Name is required.";
        }
        if (playerName.trim().length() < 2 || playerName.trim().length() > 100) {
            return "Player Name must be between 2 and 100 characters.";
        }
        if (email == null || email.trim().isEmpty()) {
            return "Email Address is required.";
        }
        if (!EMAIL_PATTERN.matcher(email.trim()).matches()) {
            return "Please enter a valid email address (e.g., student@example.com).";
        }
        if (game == null || game.trim().isEmpty()) {
            return "Please select a tournament game.";
        }
        if (!VALID_GAMES.contains(game.trim())) {
            return "Selected game '" + game + "' is not a recognized tournament title.";
        }
        return null;
    }

    private void sendJsonResponse(HttpServletResponse response, int statusCode, boolean success,
                                  String message, String registrationId, String playerName, String game)
            throws IOException {
        response.setContentType("application/json");
        response.setStatus(statusCode);

        PrintWriter out = response.getWriter();
        StringBuilder json = new StringBuilder();
        json.append("{");
        json.append("\"success\":").append(success).append(",");
        json.append("\"message\":\"").append(escapeJson(message)).append("\"");
        if (success && registrationId != null) {
            json.append(",\"registrationId\":\"").append(escapeJson(registrationId)).append("\"");
            json.append(",\"playerName\":\"").append(escapeJson(playerName)).append("\"");
            json.append(",\"game\":\"").append(escapeJson(game)).append("\"");
        }
        json.append("}");
        out.print(json.toString());
        out.flush();
    }

    private void sendHtmlSuccessResponse(HttpServletResponse response, String entryCode,
                                         String playerName, String teamName, String email, String game)
            throws IOException {
        response.setContentType("text/html");
        PrintWriter out = response.getWriter();

        out.println("<!DOCTYPE html>");
        out.println("<html lang='en'>");
        out.println("<head>");
        out.println("  <meta charset='UTF-8'>");
        out.println("  <meta name='viewport' content='width=device-width, initial-scale=1.0'>");
        out.println("  <title>Registration Confirmed - Nexus Esports Arena</title>");
        out.println("  <link rel='stylesheet' href='https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'>");
        out.println("  <style>");
        out.println("    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Inter', sans-serif; }");
        out.println("    body { background-color: #0d111a; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 20px; }");
        out.println("    .card { background: #151c2a; border: 1px solid #2563eb; border-radius: 12px; max-width: 500px; width: 100%; padding: 32px 28px; text-align: center; }");
        out.println("    .icon-badge { width: 60px; height: 60px; background: rgba(16, 185, 129, 0.12); border: 1px solid rgba(16, 185, 129, 0.35); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px auto; font-size: 26px; color: #10b981; }");
        out.println("    h1 { font-size: 1.5rem; margin-bottom: 6px; color: #ffffff; }");
        out.println("    p.sub { color: #94a3b8; font-size: 0.9rem; margin-bottom: 22px; }");
        out.println("    .details-box { background: #0d121c; border: 1px solid #1f293d; border-radius: 8px; padding: 14px 18px; margin-bottom: 22px; text-align: left; font-size: 0.9rem; }");
        out.println("    .detail-row { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px solid rgba(255,255,255,0.05); }");
        out.println("    .detail-row:last-child { border-bottom: none; }");
        out.println("    .detail-label { color: #94a3b8; }");
        out.println("    .detail-val { color: #ffffff; font-weight: 600; }");
        out.println("    .btn { display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; padding: 10px 24px; border-radius: 6px; font-weight: 600; }");
        out.println("  </style>");
        out.println("</head>");
        out.println("<body>");
        out.println("  <div class='card'>");
        out.println("    <div class='icon-badge'><i class='fa-solid fa-check'></i></div>");
        out.println("    <h1>Registration Confirmed</h1>");
        out.println("    <p class='sub'>You have officially entered the Nexus Esports Arena roster!</p>");
        out.println("    <div class='details-box'>");
        out.println("      <div class='detail-row'><span class='detail-label'>Entry ID:</span><span class='detail-val' style='color:#60a5fa;'>#" + escapeHtml(entryCode) + "</span></div>");
        out.println("      <div class='detail-row'><span class='detail-label'>Player Name:</span><span class='detail-val'>" + escapeHtml(playerName) + "</span></div>");
        if (teamName != null && !teamName.isEmpty()) {
            out.println("      <div class='detail-row'><span class='detail-label'>Squad/Team:</span><span class='detail-val'>" + escapeHtml(teamName) + "</span></div>");
        }
        out.println("      <div class='detail-row'><span class='detail-label'>Email:</span><span class='detail-val'>" + escapeHtml(email) + "</span></div>");
        out.println("      <div class='detail-row'><span class='detail-label'>Tournament Game:</span><span class='detail-val'>" + escapeHtml(game) + "</span></div>");
        out.println("      <div class='detail-row'><span class='detail-label'>Status:</span><span class='detail-val' style='color:#10b981;'><i class='fa-solid fa-circle-check'></i> Verified Active</span></div>");
        out.println("    </div>");
        out.println("    <a href='index.html' class='btn'><i class='fa-solid fa-arrow-left'></i> Return to Arena Hub</a>");
        out.println("  </div>");
        out.println("</body>");
        out.println("</html>");
    }

    private void sendHtmlErrorResponse(HttpServletResponse response, String errorMessage)
            throws IOException {
        response.setContentType("text/html");
        PrintWriter out = response.getWriter();

        out.println("<!DOCTYPE html>");
        out.println("<html lang='en'>");
        out.println("<head>");
        out.println("  <meta charset='UTF-8'>");
        out.println("  <meta name='viewport' content='width=device-width, initial-scale=1.0'>");
        out.println("  <title>Registration Error - Nexus Esports Arena</title>");
        out.println("  <style>");
        out.println("    body { background-color: #0d111a; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: Inter, sans-serif; padding: 20px; }");
        out.println("    .error-card { background: #151c2a; border: 1px solid #ef4444; border-radius: 10px; max-width: 460px; width: 100%; padding: 28px; text-align: center; }");
        out.println("    h2 { color: #ef4444; margin-bottom: 12px; }");
        out.println("    p { color: #cbd5e1; margin-bottom: 20px; font-size: 0.92rem; }");
        out.println("    a { display: inline-block; background: #2563eb; color: #fff; padding: 9px 20px; text-decoration: none; border-radius: 6px; font-weight: 600; }");
        out.println("  </style>");
        out.println("</head>");
        out.println("<body>");
        out.println("  <div class='error-card'>");
        out.println("    <h2>Registration Failed</h2>");
        out.println("    <p>" + escapeHtml(errorMessage) + "</p>");
        out.println("    <a href='index.html#registration'>&larr; Try Again</a>");
        out.println("  </div>");
        out.println("</body>");
        out.println("</html>");
    }

    private String escapeHtml(String input) {
        if (input == null) return "";
        return input.replace("&", "&amp;")
                    .replace("<", "&lt;")
                    .replace(">", "&gt;")
                    .replace("\"", "&quot;")
                    .replace("'", "&#39;");
    }

    private String escapeJson(String input) {
        if (input == null) return "";
        return input.replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\b", "\\b")
                    .replace("\f", "\\f")
                    .replace("\n", "\\n")
                    .replace("\r", "\\r")
                    .replace("\t", "\\t");
    }
}
