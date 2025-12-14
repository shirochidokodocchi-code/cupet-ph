<?php
header('Content-Type: application/json; charset=utf-8');
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if (isset($_SESSION['user_id'])) {
    $dbHost = '127.0.0.1';
    $dbUser = 'root';
    $dbPass = '';
    $dbName = 'cupet_ph';

    $mysqli = new mysqli($dbHost, $dbUser, $dbPass, $dbName);
    if ($mysqli->connect_errno) {
        // Fallback to minimal session info when DB is not available
        echo json_encode(['success' => true, 'user' => ['id' => $_SESSION['user_id'], 'full_name' => $_SESSION['user_name'], 'role' => isset($_SESSION['role']) ? $_SESSION['role'] : 'member']]);
        exit;
    }

    $userId = (int)$_SESSION['user_id'];
    $stmt = $mysqli->prepare('SELECT id, full_name, email, role FROM users WHERE id = ? LIMIT 1');
    $stmt->bind_param('i', $userId);
    $stmt->execute();   
    $res = $stmt->get_result();
    $user = $res->fetch_assoc();
    $stmt->close();
    $mysqli->close();

    if ($user) {
        $user['role'] = !empty($user['role']) ? strtolower($user['role']) : 'member';
        $out = ['success' => true, 'user' => $user];
        $remote = $_SERVER['REMOTE_ADDR'] ?? '';
        if (isset($_GET['debug']) && $_GET['debug'] == '1' && in_array($remote, ['127.0.0.1', '::1', '::ffff:127.0.0.1'])) {
            $out['_debug'] = [
                'session_id' => session_id(),
                'session_present' => isset($_COOKIE[session_name()]) ? true : false,
                'cookie_name' => session_name(),
                'cookie_value' => isset($_COOKIE[session_name()]) ? $_COOKIE[session_name()] : null,
            ];
        }
        echo json_encode($out);
        exit;
    }
    $out = ['success' => true, 'user' => ['id' => $_SESSION['user_id'], 'full_name' => $_SESSION['user_name'], 'role' => isset($_SESSION['role']) ? strtolower($_SESSION['role']) : 'member']];
    $remote = $_SERVER['REMOTE_ADDR'] ?? '';
    if (isset($_GET['debug']) && $_GET['debug'] == '1' && in_array($remote, ['127.0.0.1', '::1', '::ffff:127.0.0.1'])) {
        $out['_debug'] = [
            'session_id' => session_id(),
            'session_present' => isset($_COOKIE[session_name()]) ? true : false,
            'cookie_name' => session_name(),
            'cookie_value' => isset($_COOKIE[session_name()]) ? $_COOKIE[session_name()] : null,
        ];
    }
    echo json_encode($out);
    exit;
}

http_response_code(401);
echo json_encode(['success' => false, 'error' => 'Not authenticated']);
exit;

?>
