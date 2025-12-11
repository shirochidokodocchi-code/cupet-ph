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

// Note: creating applications is allowed for public users; admin-only checks are applied per-action below.

$method = $_SERVER['REQUEST_METHOD'];

// Allow GET for admins to list applications
if ($method === 'GET') {
    // admin only
    if (!isset($_SESSION['user_id']) || empty($_SESSION['is_admin'])) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Forbidden: admin only']);
        exit;
    }
    // optional param ?user_id= or ?pet_id= or ?status=
    $user_filter = isset($_GET['user_id']) ? intval($_GET['user_id']) : null;
    $pet_filter = isset($_GET['pet_id']) ? intval($_GET['pet_id']) : null;
    $status_filter = isset($_GET['status']) ? trim($_GET['status']) : null;

    $sql = 'SELECT id, user_id, pet_id, pet_name, adopter_name, adopter_email, adopter_phone, adopter_age, adopter_address, housing_type, has_pets, experience, reason, message, status, notified, created_at FROM applications';
    $conds = [];
    $params = [];
    if ($user_filter) { $conds[] = 'user_id = ?'; $params[] = $user_filter; }
    if ($pet_filter) { $conds[] = 'pet_id = ?'; $params[] = $pet_filter; }
    if ($status_filter) { $conds[] = 'status = ?'; $params[] = $status_filter; }
    if (count($conds) > 0) {
        $sql .= ' WHERE ' . implode(' AND ', $conds);
    }
    $sql .= ' ORDER BY created_at DESC';

    $stmt = $mysqli->prepare($sql);
    if ($stmt === false) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Prepare failed']);
        exit;
    }
    if (count($params) > 0) {
        // build types
        $types = '';
        foreach ($params as $p) { $types .= is_int($p) ? 'i' : 's'; }
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $res = $stmt->get_result();
    $out = [];
    while ($row = $res->fetch_assoc()) { $out[] = $row; }
    echo json_encode(['success' => true, 'applications' => $out]);
    $stmt->close();
    exit;
}

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];
$action = $input['action'] ?? '';

if ($action === 'update_status') {
    // admin-only
    if (!isset($_SESSION['user_id']) || empty($_SESSION['is_admin'])) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Forbidden: admin only']);
        exit;
    }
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
    // perform update inside transaction and update pet status if linked
    $mysqli->begin_transaction();
    try {
        // fetch pet_id for this application
        $q = $mysqli->prepare('SELECT pet_id FROM applications WHERE id = ? FOR UPDATE');
        $q->bind_param('i', $appId);
        $q->execute();
        $r = $q->get_result();
        $row = $r->fetch_assoc();
        $pet_id = $row ? intval($row['pet_id']) : null;
        $q->close();

        $stmt = $mysqli->prepare('UPDATE applications SET status = ?, notified = 0 WHERE id = ?');
        $stmt->bind_param('si', $status, $appId);
        if (!$stmt->execute()) throw new Exception('Failed to update application');
        $stmt->close();

        if ($pet_id) {
            if ($status === 'accepted') {
                // set pet status to adopted and record adopted date
                $upd = $mysqli->prepare("UPDATE pets SET status = 'adopted', adopted_date = CURDATE() WHERE id = ?");
                $upd->bind_param('i', $pet_id);
                if (!$upd->execute()) throw new Exception('Failed to update pet status');
                $upd->close();
            } elseif ($status === 'rejected' || $status === 'reviewed') {
                // return pet to available and clear adopted date
                $upd = $mysqli->prepare("UPDATE pets SET status = 'available', adopted_date = NULL WHERE id = ?");
                $upd->bind_param('i', $pet_id);
                if (!$upd->execute()) throw new Exception('Failed to update pet status');
                $upd->close();
            }
        }

        $mysqli->commit();
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        $mysqli->rollback();
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
    exit;
}

// Create a new application (public)
if ($action === 'create' || $action === '') {
    // ensure applications table exists
    $res = $mysqli->query("SHOW TABLES LIKE 'applications'");
    if (!$res || $res->num_rows === 0) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Applications table is not available']);
        exit;
    }

    // map inputs (allow both camelCase and snake_case keys)
    $pet_id = isset($input['petId']) ? intval($input['petId']) : (isset($input['pet_id']) ? intval($input['pet_id']) : null);
    $pet_name = trim($input['petName'] ?? $input['pet_name'] ?? '');
    $adopter_name = trim($input['adopter_name'] ?? $input['name'] ?? $input['adopterName'] ?? '');
    $adopter_email = trim($input['adopter_email'] ?? $input['email'] ?? $input['adopterEmail'] ?? '');
    $adopter_phone = trim($input['adopter_phone'] ?? $input['phone'] ?? $input['adopterPhone'] ?? '');
    $adopter_age = isset($input['adopter_age']) ? intval($input['adopter_age']) : (isset($input['age']) ? intval($input['age']) : null);
    $adopter_address = trim($input['adopter_address'] ?? $input['address'] ?? $input['adopterAddress'] ?? '');
    $housing_type = trim($input['housing_type'] ?? $input['housingType'] ?? '');
    $has_pets = null;
    if (isset($input['has_pets'])) $has_pets = ($input['has_pets'] === 'yes' || $input['has_pets'] === '1' || $input['has_pets'] === 1) ? 1 : 0;
    elseif (isset($input['hasPets'])) $has_pets = ($input['hasPets'] === 'yes' || $input['hasPets'] === '1' || $input['hasPets'] === 1) ? 1 : 0;
    $experience = trim($input['experience'] ?? '');
    $reason = trim($input['reason'] ?? '');
    $message = trim($input['message'] ?? '');

    if (!$adopter_name || !$adopter_email) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Name and email are required']);
        exit;
    }

    $user_id = isset($_SESSION['user_id']) ? intval($_SESSION['user_id']) : null;
    // normalize some values
    if ($has_pets === null) $has_pets = 0;
    if ($pet_id === null) $pet_id = null;
    $status = 'pending';

    $stmt = $mysqli->prepare('INSERT INTO applications (user_id, pet_id, pet_name, adopter_name, adopter_email, adopter_phone, adopter_age, adopter_address, housing_type, has_pets, experience, reason, message, status, notified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)');
    if (!$stmt) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Prepare failed']);
        exit;
    }
    $stmt->bind_param('iissssississss', $user_id, $pet_id, $pet_name, $adopter_name, $adopter_email, $adopter_phone, $adopter_age, $adopter_address, $housing_type, $has_pets, $experience, $reason, $message, $status);
    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'id' => $stmt->insert_id]);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Failed to create application']);
    }
    $stmt->close();
    exit;
}

http_response_code(400);
echo json_encode(['success' => false, 'error' => 'Unknown action']);
exit;

?>
