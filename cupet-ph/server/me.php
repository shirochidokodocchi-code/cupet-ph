<?php
header('Content-Type: application/json; charset=utf-8');
session_start();

if (isset($_SESSION['user_id'])) {
    echo json_encode(['success' => true, 'user' => ['id' => $_SESSION['user_id'], 'full_name' => $_SESSION['user_name'], 'is_admin' => isset($_SESSION['is_admin']) ? (int)$_SESSION['is_admin'] : 0]]);
    exit;
}

http_response_code(401);
echo json_encode(['success' => false, 'error' => 'Not authenticated']);
exit;

?>
