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
    echo json_encode(['error' => 'Database connection failed']);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Public: list available pets
    $res = $mysqli->query('SELECT id, name, type, breed, age, gender, size, image, description, vaccinated, neutered, status, adopted_date FROM pets ORDER BY id DESC');
    $pets = [];
    while ($row = $res->fetch_assoc()) {
        $pets[] = $row;
    }
    echo json_encode(['success' => true, 'pets' => $pets]);
    exit;
}

// For POST operations (create/delete) require admin role
if (!isset($_SESSION['user_id']) || (isset($_SESSION['role']) ? $_SESSION['role'] !== 'admin' : true)) {
    http_response_code(403);
    echo json_encode(['error' => 'Forbidden: admin only']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];

// Delete pet
if (!empty($input['action']) && $input['action'] === 'delete') {
    $id = intval($input['id'] ?? 0);
    if ($id <= 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid pet id']);
        exit;
    }
    $stmt = $mysqli->prepare('DELETE FROM pets WHERE id = ?');
    $stmt->bind_param('i', $id);
    if ($stmt->execute()) {
        echo json_encode(['success' => true]);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to delete pet']);
    }
    $stmt->close();
    $mysqli->close();
    exit;
}

// Update pet (admin)
if (!empty($input['action']) && $input['action'] === 'update') {
    $id = intval($input['id'] ?? 0);
    if ($id <= 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid pet id']);
        exit;
    }

    $name = trim($input['name'] ?? '');
    if (!$name) {
        http_response_code(400);
        echo json_encode(['error' => 'Name is required']);
        exit;
    }

    $type = trim($input['type'] ?? '');
    $breed = trim($input['breed'] ?? '');
    $age = trim($input['age'] ?? '');
    $gender = trim($input['gender'] ?? '');
    $size = trim($input['size'] ?? '');
    $image = trim($input['image'] ?? '');
    $description = trim($input['description'] ?? '');
    $vaccinated = trim($input['vaccinated'] ?? '');
    $neutered = trim($input['neutered'] ?? '');
    $status = trim($input['status'] ?? '') ?: 'available';
    $adopted_date = trim($input['adopted_date'] ?? '') ?: null;

    $stmt = $mysqli->prepare('UPDATE pets SET name = ?, type = ?, breed = ?, age = ?, gender = ?, size = ?, image = ?, description = ?, vaccinated = ?, neutered = ?, status = ?, adopted_date = ? WHERE id = ?');
    if (!$stmt) {
        http_response_code(500);
        echo json_encode(['error' => 'Prepare failed']);
        exit;
    }
    $stmt->bind_param('ssssssssssssi', $name, $type, $breed, $age, $gender, $size, $image, $description, $vaccinated, $neutered, $status, $adopted_date, $id);
    if ($stmt->execute()) {
        echo json_encode(['success' => true]);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to update pet']);
    }
    $stmt->close();
    $mysqli->close();
    exit;
}

// Create pet
$name = trim($input['name'] ?? '');
// optional status & adopted_date
$status = trim($input['status'] ?? '') ?: 'available';
$adopted_date = trim($input['adopted_date'] ?? '') ?: null;
if (!$name) {
    http_response_code(400);
    echo json_encode(['error' => 'Name is required']);
    exit;
}
$type = trim($input['type'] ?? '');
$breed = trim($input['breed'] ?? '');
$age = trim($input['age'] ?? '');
$gender = trim($input['gender'] ?? '');
$size = trim($input['size'] ?? '');
$image = trim($input['image'] ?? '');
$description = trim($input['description'] ?? '');
$vaccinated = trim($input['vaccinated'] ?? '');
$neutered = trim($input['neutered'] ?? '');

// If creating with adopted status include adopted_date field
$stmt = $mysqli->prepare('INSERT INTO pets (name, type, breed, age, gender, size, image, description, vaccinated, neutered, status, adopted_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
if (!$stmt) {
    http_response_code(500);
    echo json_encode(['error' => 'Prepare failed']);
    exit;
}
// bind with status and adopted_date (adopted_date may be NULL)
 $stmt->bind_param('ssssssssssss', $name, $type, $breed, $age, $gender, $size, $image, $description, $vaccinated, $neutered, $status, $adopted_date);
if ($stmt->execute()) {
    echo json_encode(['success' => true, 'id' => $stmt->insert_id]);
} else {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to create pet']);
}

$stmt->close();
$mysqli->close();

?>
