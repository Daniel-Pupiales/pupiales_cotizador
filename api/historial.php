<?php
// api/historial.php
require_once '../database/conexion.php';
header('Content-Type: application/json; charset=utf-8');

try {
  $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;

  if ($id > 0) {
    $stmtCab = $pdo->prepare("SELECT id, numero_factura, nombre_cliente, identificacion_cliente, subtotal, iva, total, fecha_creacion
                                  FROM cotizaciones WHERE id = :id");
    $stmtCab->execute([':id' => $id]);
    $cab = $stmtCab->fetch();

    if (!$cab) {
      http_response_code(404);
      echo json_encode(['estado' => 'error', 'mensaje' => 'Factura no encontrada']);
      exit;
    }

    $stmtDet = $pdo->prepare("SELECT d.id, d.equipo_id, e.sku, e.marca, e.modelo, d.cantidad, d.precio_lista, d.subtotal_linea
                                  FROM detalles_cotizacion d
                                  JOIN equipos e ON e.id = d.equipo_id
                                  WHERE d.cotizacion_id = :id
                                  ORDER BY d.id ASC");
    $stmtDet->execute([':id' => $id]);

    echo json_encode([
      'estado' => 'exito',
      'factura' => array_change_key_case($cab, CASE_LOWER),
      'detalles' => array_map(fn($r) => array_change_key_case($r, CASE_LOWER), $stmtDet->fetchAll())
    ]);
  } else {
    $stmt = $pdo->query("SELECT id, numero_factura, nombre_cliente, identificacion_cliente, subtotal, iva, total, fecha_creacion
                             FROM cotizaciones ORDER BY id DESC");
    $lista = array_map(fn($r) => array_change_key_case($r, CASE_LOWER), $stmt->fetchAll());
    echo json_encode($lista);
  }
} catch (Exception $e) {
  http_response_code(500);
  echo json_encode(['estado' => 'error', 'mensaje' => $e->getMessage()]);
}
