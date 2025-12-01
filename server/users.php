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

// only admins should access admin user listing/details
if (!isset($_SESSION['user_id']) || empty($_SESSION['is_admin'])) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Forbidden: admin only']);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

// Helper: check if applications table exists
function has_applications_table($mysqli) {
    $res = $mysqli->query("SHOW TABLES LIKE 'applications'");
    return $res && $res->num_rows > 0;
}

if ($method === 'GET') {
    // if user_id provided, return that user's details + applications if available
    $user_id = isset($_GET['user_id']) ? intval($_GET['user_id']) : 0;
    if ($user_id > 0) {
        $stmt = $mysqli->prepare('SELECT id, full_name, email, is_admin, phone, address, created_at FROM users WHERE id = ? LIMIT 1');
        $stmt->bind_param('i', $user_id);
        $stmt->execute();
        $res = $stmt->get_result();
        $user = $res->fetch_assoc();
        $stmt->close();
        if (!$user) {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'User not found']);
            exit;
        }
        $user['is_admin'] = !empty($user['is_admin']) ? 1 : 0;
        // include applications if table exists
        $user['applications'] = [];
        if (has_applications_table($mysqli)) {
            $stmt = $mysqli->prepare('SELECT id, user_id, pet_id, pet_name, adopter_name, adopter_email, adopter_phone, adopter_age, adopter_address, housing_type, has_pets, experience, reason, message, status, created_at FROM applications WHERE user_id = ? ORDER BY created_at DESC');
            $stmt->bind_param('i', $user_id);
            $stmt->execute();
            $res = $stmt->get_result();
            while ($row = $res->fetch_assoc()) {
                $user['applications'][] = $row;
            }
            $stmt->close();
        }
        echo json_encode(['success' => true, 'user' => $user]);
        exit;
    }

    // otherwise list users with optional application counts
    $withApps = has_applications_table($mysqli);
    if ($withApps) {
        $sql = 'SELECT u.id, u.full_name AS name, u.email, u.is_admin, COUNT(a.id) AS application_count FROM users u LEFT JOIN applications a ON a.user_id = u.id GROUP BY u.id ORDER BY u.created_at DESC';
    } else {
        $sql = 'SELECT id, full_name AS name, email, is_admin, 0 AS application_count FROM users ORDER BY created_at DESC';
    }
    $res = $mysqli->query($sql);
    $out = [];
    while ($row = $res->fetch_assoc()) {
        $row['is_admin'] = !empty($row['is_admin']) ? 1 : 0;
        $out[] = $row;
    }
    echo json_encode(['success' => true, 'users' => $out]);
    exit;
}

// POST not supported for this endpoint for writes; use applications.php for modifying application state
http_response_code(405);
echo json_encode(['success' => false, 'error' => 'Method not allowed']);
exit;

?>
