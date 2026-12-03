<?php
// api/cotizar.php
session_start();
require_once '../database/conexion.php';
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode(['estado' => 'error', 'mensaje' => 'Método no permitido']);
  exit;
}

$d = json_decode(file_get_contents('php://input'), true) ?? [];
$cliente = trim($d['cliente'] ?? 'Consumidor Final');
$identificacion = trim($d['identificacion'] ?? '9999999999');
$carrito = $d['carrito'] ?? [];

if ($cliente === '') {
  $cliente = 'Consumidor Final';
}
if ($identificacion === '') {
  $identificacion = '9999999999';
}

if (empty($carrito) || !is_array($carrito)) {
  http_response_code(400);
  echo json_encode(['estado' => 'error', 'mensaje' => 'El carrito está vacío']);
  exit;
}

try {
  $pdo->beginTransaction();

  $subtotal = 0.0;
  $itemsValidados = [];

  //Traer también SKU, MARCA y MODELO desde EQUIPOS
  $stmtCheck = $pdo->prepare("SELECT id, sku, marca, modelo, precio_unitario, stock FROM equipos WHERE id = :id FOR UPDATE");
  foreach ($carrito as $item) {
    $equipoId = (int)($item['id'] ?? 0);
    $cantidad = (int)($item['cantidad'] ?? 0);

    if ($equipoId <= 0 || $cantidad <= 0) {
      throw new Exception("Ítem inválido en el carrito.");
    }

    $stmtCheck->execute([':id' => $equipoId]);
    $rowEq = $stmtCheck->fetch();
    if (!$rowEq) {
      throw new Exception("El equipo con ID {$equipoId} no existe.");
    }
    $eq = array_change_key_case($rowEq, CASE_LOWER);

    $stockActual = (int)($eq['stock'] ?? 0);
    if ($stockActual < $cantidad) {
      throw new Exception("Stock insuficiente para {$eq['marca']} {$eq['modelo']} (disponible: {$stockActual}).");
    }

    $precioUnit = (float)($eq['precio_unitario'] ?? 0);
    $subLinea = round($precioUnit * $cantidad, 2);
    $subtotal = round($subtotal + $subLinea, 2);

    $itemsValidados[] = [
      'equipo_id' => $equipoId,
      'sku' => (string)($eq['sku'] ?? ''),
      'marca' => (string)($eq['marca'] ?? ''),
      'modelo' => (string)($eq['modelo'] ?? ''),
      'cantidad' => $cantidad,
      'precio_lista' => $precioUnit,
      'subtotal_linea' => $subLinea
    ];
  }

  $iva = round($subtotal * 0.15, 2);
  $total = round($subtotal + $iva, 2);
  $numeroFactura = 'FAC-' . date('YmdHis') . '-' . rand(100, 999);
  $usuarioId = isset($_SESSION['user_id']) ? (int)$_SESSION['user_id'] : null;

  // 2. Insertar cabecera en cotizaciones
  $sqlCot = "INSERT INTO cotizaciones (
                    numero_factura,
                    usuario_id,
                    nombre_cliente,
                    identificacion_cliente,
                    subtotal,
                    iva,
                    total
               ) VALUES (
                    :num_fac,
                    :usuario_id,
                    :cliente,
                    :ident,
                    :subtotal,
                    :iva,
                    :total
               )";
  $stmtCot = $pdo->prepare($sqlCot);
  $stmtCot->execute([
    ':num_fac' => $numeroFactura,
    ':usuario_id' => $usuarioId,
    ':cliente' => $cliente,
    ':ident' => $identificacion,
    ':subtotal' => $subtotal,
    ':iva' => $iva,
    ':total' => $total
  ]);

  // 3. Obtener el ID real recién creado
  $stmtId = $pdo->prepare("SELECT id FROM cotizaciones WHERE numero_factura = :num_fac");
  $stmtId->execute([':num_fac' => $numeroFactura]);
  $rowId = $stmtId->fetch();
  $cotId = $rowId ? (int)(array_change_key_case($rowId, CASE_LOWER)['id'] ?? 0) : 0;

  if ($cotId <= 0) {
    throw new Exception("No se pudo obtener el ID de la cotización/factura generada.");
  }

  // 4. Insertar detalle con SKU, MARCA y MODELO y descontar stock
  $stmtDetalle = $pdo->prepare("INSERT INTO detalles_cotizacion (
                                    cotizacion_id,
                                    equipo_id,
                                    sku,
                                    marca,
                                    modelo,
                                    cantidad,
                                    precio_lista,
                                    subtotal_linea
                                ) VALUES (
                                    :cot_id,
                                    :equipo_id,
                                    :sku,
                                    :marca,
                                    :modelo,
                                    :cantidad,
                                    :precio_lista,
                                    :subtotal_linea
                                )");
  $stmtStock = $pdo->prepare("UPDATE equipos SET stock = stock - :cantidad WHERE id = :equipo_id");

  foreach ($itemsValidados as $det) {
    $stmtDetalle->execute([
      ':cot_id' => $cotId,
      ':equipo_id' => $det['equipo_id'],
      ':sku' => $det['sku'],
      ':marca' => $det['marca'],
      ':modelo' => $det['modelo'],
      ':cantidad' => $det['cantidad'],
      ':precio_lista' => $det['precio_lista'],
      ':subtotal_linea' => $det['subtotal_linea']
    ]);

    $stmtStock->execute([
      ':cantidad' => $det['cantidad'],
      ':equipo_id' => $det['equipo_id']
    ]);
  }

  $pdo->commit();

  echo json_encode([
    'estado' => 'exito',
    'id' => $cotId,
    'numero_factura' => $numeroFactura,
    'cliente' => $cliente,
    'subtotal' => $subtotal,
    'iva' => $iva,
    'total' => $total,
    'mensaje' => 'Factura generada correctamente'
  ]);
} catch (Exception $e) {
  if ($pdo->inTransaction()) {
    $pdo->rollBack();
  }
  http_response_code(400);
  echo json_encode([
    'estado' => 'error',
    'mensaje' => $e->getMessage()
  ]);
}
