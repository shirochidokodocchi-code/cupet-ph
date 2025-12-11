<?php
header('Content-Type: application/json; charset=utf-8');
session_start();

if (isset($_SESSION['user_id'])) {
    // Attempt to return a fuller user profile from the database when possible
    $dbHost = '127.0.0.1';
    $dbUser = 'root';
    $dbPass = '';
    $dbName = 'cupet_ph';

    $mysqli = new mysqli($dbHost, $dbUser, $dbPass, $dbName);
    if ($mysqli->connect_errno) {
        // Fallback to minimal session info when DB is not available
        echo json_encode(['success' => true, 'user' => ['id' => $_SESSION['user_id'], 'full_name' => $_SESSION['user_name'], 'is_admin' => isset($_SESSION['is_admin']) ? (int)$_SESSION['is_admin'] : 0]]);
        exit;
    }

    $userId = (int)$_SESSION['user_id'];
    $stmt = $mysqli->prepare('SELECT id, full_name, email, phone, address, is_admin FROM users WHERE id = ? LIMIT 1');
    $stmt->bind_param('i', $userId);
    $stmt->execute();
    $res = $stmt->get_result();
    $user = $res->fetch_assoc();
    $stmt->close();
    $mysqli->close();

    if ($user) {
        $user['is_admin'] = !empty($user['is_admin']) ? 1 : 0;
        echo json_encode(['success' => true, 'user' => $user]);
        exit;
    }

    // If DB didn't return a row, fall back to session data
    echo json_encode(['success' => true, 'user' => ['id' => $_SESSION['user_id'], 'full_name' => $_SESSION['user_name'], 'is_admin' => isset($_SESSION['is_admin']) ? (int)$_SESSION['is_admin'] : 0]]);
    exit;
}

http_response_code(401);
echo json_encode(['success' => false, 'error' => 'Not authenticated']);
exit;

?>
