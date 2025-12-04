<?php
header('Content-Type: application/json; charset=utf-8');
// Simple signup endpoint for XAMPP (MySQL). Place this in your htdocs or project folder.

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
$full_name = trim($input['full_name'] ?? '');
$email = trim($input['email'] ?? '');
$password = $input['password'] ?? '';
$phone = trim($input['phone'] ?? '');
$address = trim($input['address'] ?? '');

if (!$full_name || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 6) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid input. Ensure name, valid email and password (min 6 chars) provided.']);
    exit;
}

// Check if email already exists
$stmt = $mysqli->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
$stmt->bind_param('s', $email);
$stmt->execute();
$stmt->store_result();
if ($stmt->num_rows > 0) {
    http_response_code(409);
    echo json_encode(['error' => 'Email already registered']);
    exit;
}
$stmt->close();

$password_hash = password_hash($password, PASSWORD_DEFAULT);

$stmt = $mysqli->prepare('INSERT INTO users (full_name, email, password_hash, phone, address) VALUES (?, ?, ?, ?, ?)');
if (!$stmt) {
    http_response_code(500);
    echo json_encode(['error' => 'Prepare failed']);
    exit;
}
$stmt->bind_param('sssss', $full_name, $email, $password_hash, $phone, $address);
if ($stmt->execute()) {
    http_response_code(201);
    echo json_encode(['success' => true, 'message' => 'User registered']);
} else {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to create user']);
}
$stmt->close();
$mysqli->close();

?>
