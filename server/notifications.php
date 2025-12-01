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

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Not authenticated']);
    exit;
}

$userId = intval($_SESSION['user_id']);
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // return unseen notifications (applications with status != pending and notified = 0)
    $res = $mysqli->prepare('SELECT id, pet_id, pet_name, status, created_at FROM applications WHERE user_id = ? AND notified = 0 AND status <> ? ORDER BY created_at DESC');
    $pending = 'pending';
    $res->bind_param('is', $userId, $pending);
    $res->execute();
    $r = $res->get_result();
    $out = [];
    while ($row = $r->fetch_assoc()) {
        $out[] = $row;
    }
    echo json_encode(['success' => true, 'notifications' => $out]);
    exit;
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $action = $input['action'] ?? '';
    if ($action === 'mark_seen') {
        $appId = intval($input['application_id'] ?? 0);
        if ($appId <= 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Invalid application id']);
            exit;
        }
        $stmt = $mysqli->prepare('UPDATE applications SET notified = 1 WHERE id = ? AND user_id = ?');
        $stmt->bind_param('ii', $appId, $userId);
        if ($stmt->execute()) {
            echo json_encode(['success' => true]);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to mark seen']);
        }
        $stmt->close();
        exit;
    }
    if ($action === 'mark_all') {
        $stmt = $mysqli->prepare('UPDATE applications SET notified = 1 WHERE user_id = ?');
        $stmt->bind_param('i', $userId);
        if ($stmt->execute()) {
            echo json_encode(['success' => true]);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Failed to mark all seen']);
        }
        $stmt->close();
        exit;
    }
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Unknown action']);
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'error' => 'Method not allowed']);
exit;

?>
