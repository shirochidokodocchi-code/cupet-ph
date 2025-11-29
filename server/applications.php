<?php
header('Content-Type: application/json; charset=utf-8');
session_start();

$dbHost = '127.0.0.1';
$dbUser = 'root';
$dbPass = '';
$dbName = 'cupet_ph';

$mysqli = new mysqli($dbHost, $dbUser, $dbPass, $dbName);
if ($mysqli->connect_errno) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Database connection failed']);
    exit;
}

// only admins may modify application state
if (!isset($_SESSION['user_id']) || empty($_SESSION['is_admin'])) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Forbidden: admin only']);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];
$action = $input['action'] ?? '';

if ($action === 'update_status') {
    $appId = intval($input['application_id'] ?? 0);
    $status = trim($input['status'] ?? '');
    if ($appId <= 0 || !$status) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Invalid input']);
        exit;
    }
    // ensure applications table exists
    $res = $mysqli->query("SHOW TABLES LIKE 'applications'");
    if (!$res || $res->num_rows === 0) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Applications table is not available']);
        exit;
    }
    $stmt = $mysqli->prepare('UPDATE applications SET status = ? WHERE id = ?');
    $stmt->bind_param('si', $status, $appId);
    if ($stmt->execute()) {
        echo json_encode(['success' => true]);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Failed to update application']);
    }
    $stmt->close();
    exit;
}

http_response_code(400);
echo json_encode(['success' => false, 'error' => 'Unknown action']);
exit;

?>
