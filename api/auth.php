<?php
// api/auth.php
ob_start();
session_start();
require_once '../database/conexion.php';

ob_clean();
header('Content-Type: application/json; charset=utf-8');

$datos = json_decode(file_get_contents('php://input'), true) ?? [];
$email = trim($datos['email'] ?? '');
$password = $datos['password'] ?? '';

if ($email === '' || $password === '') {
  http_response_code(400);
  echo json_encode(['estado' => 'error', 'mensaje' => 'Ingrese correo y contraseña']);
  exit;
}

try {
  $stmt = $pdo->prepare("SELECT id, email, password FROM usuarios WHERE LOWER(email) = LOWER(:email)");
  $stmt->execute([':email' => $email]);
  $row = $stmt->fetch();
  $user = $row ? array_change_key_case($row, CASE_LOWER) : null;

  if ($user && password_verify($password, $user['password'])) {
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_email'] = $user['email'];

    echo json_encode([
      'estado' => 'exito',
      'mensaje' => 'Inicio de sesión exitoso'
    ]);
  } else {
    http_response_code(401);
    echo json_encode(['estado' => 'error', 'mensaje' => 'Credenciales inválidas']);
  }
} catch (Exception $e) {
  http_response_code(500);
  echo json_encode(['estado' => 'error', 'mensaje' => 'Error de servidor: ' . $e->getMessage()]);
}
