<?php
declare(strict_types=1);

require_once __DIR__ . '/../src/ApplicationController.php';
require_once __DIR__ . '/../src/config.php';

header('Access-Control-Allow-Origin: ' . FRONTEND_ORIGIN);
header('Access-Control-Allow-Methods: GET, POST, PATCH, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

function json(int $status,