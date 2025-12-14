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
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Forbidden: not logged in']);
    exit;
}

$user_id = intval($_SESSION['user_id']);

$sql = 'SELECT id, user_id, pet_id, pet_name, adopter_name, adopter_email, adopter_phone, adopter_age, adopter_address, housing_type, has_pets, experience, reason, message, status, notified, created_at FROM applications WHERE user_id = ? ORDER BY created_at DESC';
$stmt = $mysqli->prepare($sql);
if ($stmt === false) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Prepare failed']);
    exit;
}
$stmt->bind_param('i', $user_id);
$stmt->execute();
$res = $stmt->get_result();
$out = [];
while ($row = $res->fetch_assoc()) { $out[] = $row; }
$stmt->close();

echo json_encode(['success' => true, 'applications' => $out]);
exit;

?>
