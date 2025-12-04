<?php
declare(strict_types=1);

function sanitize_string(?string $s): string {
  return trim($s ?? '');
}

function validate_email(string $email): bool {
  return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function validate_phone(string $phone): bool {
  return preg_match('/^[0-9+\-\s()]{7,}$/', $phone) === 1;
}

function validate_age($age): bool {
  if (!is_numeric($age)) return false;
  $a = (int)$age;
  return $a >= 18 && $a <= 120;
}

function validate_housing_type(string $type): bool {
  $allowed = ['House','Apartment','Condo','Townhouse','Other'];
  return in_array($type, $allowed, true);
}

function require_fields(array $data, array $required): array {
  $missing = [];
  foreach ($required as $key) {
    if (!array_key_exists($key, $data)) {
      $missing[] = $key;
      continue;
    }
    $val = is_string($data[$key]) ? $data[$key] : (string)$data[$key];
    if (sanitize_string($val) === '') {
      $missing[] = $key;
    }
  }
  return $missing;
}
