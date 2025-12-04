<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/validators.php';

class ApplicationController {
  public static function create(array $input): array {
    $required = ['full_name','email','phone','age','address','housing_type'];
    $missing = require_fields($input, $required);
    if (!empty($missing)) {
      return ['status' => 400, 'data' => ['error' => 'Missing required fields', 'fields' => $missing]];
    }

    $full_name = sanitize_string((string)$input['full_name']);
    $email = sanitize_string((string)$input['email']);
    $phone = sanitize_string((string)$input['phone']);
    $age = (int)$input['age'];
    $address = sanitize_string((string)$input['address']);
    $housing_type = sanitize_string((string)$input['housing_type']);
    $has_other_pets = isset($input['has_other_pets']) && ($input['has_other_pets'] == 1 || $input['has_other_pets'] === '1') ? 1 : 0;
    $previous_experience = sanitize_string($input['previous_experience'] ?? '');
    $motivation = sanitize_string($input['motivation'] ?? '');
    $pet_name = sanitize_string($input['pet_name'] ?? '');

    if (!validate_email($email)) return ['status' => 422, 'data' => ['error' => 'Invalid email']];
    if (!validate_phone($phone)) return ['status' => 422, 'data' => ['error' => 'Invalid phone']];
    if (!validate_age($age)) return ['status' => 422, 'data' => ['error' => 'Invalid age']];
    if (!validate_housing_type($housing_type)) return ['status' => 422, 'data' => ['error' => 'Invalid housing type']];

    try {
      $pdo = db();
      $stmt = $pdo->prepare("
        INSERT INTO adoption_applications
          (full_name, email, phone, age, address, housing_type, has_other_pets, previous_experience, motivation)
        VALUES
          (:full_name, :email, :phone, :age, :address, :housing_type, :has_other_pets, :previous_experience, :motivation)
      ");
      $stmt->execute([
        ':full_name' => $full_name,
        ':email' => $email,
        ':phone' => $phone,
        ':age' => $age,
        ':address' => $address,
        ':housing_type' => $housing_type,
        ':has_other_pets' => $has_other_pets,
        ':previous_experience' => $previous_experience,
        ':motivation' => $motivation,
      ]);

      $id = (int)$pdo->lastInsertId();
      $message = $pet_name
        ? "Thank you for your interest in adopting {$pet_name}! Our team will review your application and contact you within 2–3 business days."
        : "Thank you for your interest in adopting! Our team will review your application and contact you within 2–3 business days.";

      return [
        'status' => 201,
        'data' => [
          'title' => 'Application Received',
          'message' => $message,
          'id' => $id
        ]
      ];
    } catch (Throwable $e) {
      return ['status' => 500, 'data' => ['error' => 'Server error']];
    }
  }

  public static function list(array $query): array {
    $pdo = db();
    $sql = "SELECT id, full_name, status, submitted_at FROM adoption_applications ORDER BY submitted_at DESC LIMIT 100";
    $stmt = $pdo->query($sql);
    return ['status' => 200, 'data' => $stmt->fetchAll()];
  }

  public static function get(int $id): array {
    $pdo = db();
    $stmt = $pdo->prepare("SELECT id, full_name, status, submitted_at FROM adoption_applications WHERE id = :id");
    $stmt->execute([':id' => $id]);
    $row = $stmt->fetch();
    if (!$row) return ['status' => 404, 'data' => ['error' => 'Not found']];
    return ['status' => 200, 'data' => $row];
  }

  public static function updateStatus(int $id, string $status): array {
    if (!in_array($status, ['pending','approved','rejected'], true)) {
      return ['status' => 422, 'data' => ['error' => 'Invalid status']];
    }
    $pdo = db();
    $stmt = $pdo->prepare("UPDATE adoption_applications SET status = :status WHERE id = :id");
    $stmt->execute([':status' => $status, ':id' => $id]);
    if ($stmt->rowCount() === 0) return ['status' => 404, 'data' => ['error' => 'Not found']];
    return ['status' => 200, 'data' => ['message' => 'Status updated']];
  }
}
