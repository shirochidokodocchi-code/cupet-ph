<?php
header('Content-Type: application/json; charset=utf-8');
// Simple login endpoint for XAMPP (MySQL). Place this in your htdocs or project folder.

// Ensure session cookie is set for the full site path and is HTTP-only. Set SameSite to Lax for compatibility.
if (PHP_VERSION_ID >= 70300) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'domain' => '',
        'secure' => isset($_SERVER['HTTPS']) && ($_SERVER['HTTPS'] === 'on' || $_SERVER['HTTPS'] === 1),
        'httponly' => true,
        'samesite' => 'Lax'
    ]);
} else {
    // older PHP: set path and httponly
    session_set_cookie_params(0, '/', '', isset($_SERVER['HTTPS']) && ($_SERVER['HTTPS'] === 'on' || $_SERVER['HTTPS'] === 1), true);
    // SameSite cannot be set portably on very old PHP versions
}
session_start();

$dbHost = '127.0.0.1';
$dbUser = 'root';
$dbPass = ''; // change if you have a password
$dbName = 'cupet_ph';

$mysqli = new mysqli($dbHost, $dbUser, $dbPass, $dbName);
if ($mysqli->connect_errno) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$email = trim($input['email'] ?? '');
$password = $input['password'] ?? '';

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !$password) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid input']);
    exit;
}

$stmt = $mysqli->prepare('SELECT id, full_name, password_hash, is_admin FROM users WHERE email = ? LIMIT 1');
$stmt->bind_param('s', $email);
$stmt->execute();
$stmt->store_result();
if ($stmt->num_rows === 0) {
    http_response_code(401);
    echo json_encode(['error' => 'Invalid credentials']);
    exit;
}
    $stmt->bind_result($id, $full_name, $password_hash, $is_admin);
$stmt->fetch();

if (!password_verify($password, $password_hash)) {
    http_response_code(401);
    echo json_encode(['error' => 'Invalid credentials']);
    exit;
}

// Authentication successful; set session
session_regenerate_id(true);
$_SESSION['user_id'] = $id;
$_SESSION['user_name'] = $full_name;
// store admin flag in session for server-side checks
$_SESSION['is_admin'] = !empty($is_admin) ? 1 : 0;

// Update last_login
$update = $mysqli->prepare('UPDATE users SET last_login = NOW() WHERE id = ?');
$update->bind_param('i', $id);
$update->execute();
$update->close();

echo json_encode(['success' => true, 'user' => ['id' => $id, 'full_name' => $full_name, 'is_admin' => !empty($is_admin) ? 1 : 0]]);

$stmt->close();
$mysqli->close();

?>
