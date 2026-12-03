<?php
// database/conexion.php

$host = "localhost";
$puerto = "1521";
$servicio = "XEPDB1";
$usuario = "COTIZATECH_APP";
$password = "CotizaApp2026#";

$dsn = "oci:dbname=//{$host}:{$puerto}/{$servicio};charset=AL32UTF8";

try {
  $pdo = new PDO($dsn, $usuario, $password, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  ]);
} catch (PDOException $e) {
  http_response_code(500);
  die(json_encode([
    'estado' => 'error',
    'mensaje' => 'Error de conexión a Oracle 21c: ' . $e->getMessage()
  ]));
}
