<?php
// api/equipos.php
require_once '../database/conexion.php';
header('Content-Type: application/json; charset=utf-8');

$method = $_SERVER['REQUEST_METHOD'];

function normalizarFila(array $fila): array
{
  return array_change_key_case($fila, CASE_LOWER);
}

try {
  if ($method === 'GET') {
    $q = trim($_GET['q'] ?? '');

    if ($q !== '') {
      $sql = "SELECT id, sku, categoria, marca, modelo, precio_unitario, stock
                    FROM equipos
                    WHERE UPPER(sku) LIKE UPPER(:q)
                       OR UPPER(categoria) LIKE UPPER(:q)
                       OR UPPER(marca) LIKE UPPER(:q)
                       OR UPPER(modelo) LIKE UPPER(:q)
                    ORDER BY id DESC";
      $stmt = $pdo->prepare($sql);
      $stmt->execute([':q' => '%' . $q . '%']);
    } else {
      $stmt = $pdo->query("SELECT id, sku, categoria, marca, modelo, precio_unitario, stock FROM equipos ORDER BY id DESC");
    }

    $datos = array_map('normalizarFila', $stmt->fetchAll());
    echo json_encode($datos);
  } elseif ($method === 'POST') {
    $d = json_decode(file_get_contents('php://input'), true) ?? [];

    $sql = "INSERT INTO equipos (sku, categoria, marca, modelo, precio_unitario, stock)
                VALUES (:sku, :categoria, :marca, :modelo, :precio_unitario, :stock)";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
      ':sku' => trim($d['sku'] ?? ''),
      ':categoria' => trim($d['categoria'] ?? ''),
      ':marca' => trim($d['marca'] ?? ''),
      ':modelo' => trim($d['modelo'] ?? ''),
      ':precio_unitario' => (float)($d['precio_unitario'] ?? 0),
      ':stock' => (int)($d['stock'] ?? 0),
    ]);

    echo json_encode(['estado' => 'exito', 'mensaje' => 'Equipo registrado']);
  } elseif ($method === 'PUT') {
    $d = json_decode(file_get_contents('php://input'), true) ?? [];

    if (empty($d['id'])) {
      http_response_code(400);
      echo json_encode(['estado' => 'error', 'mensaje' => 'ID de equipo requerido']);
      exit;
    }

    $sql = "UPDATE equipos
                SET sku = :sku,
                    categoria = :categoria,
                    marca = :marca,
                    modelo = :modelo,
                    precio_unitario = :precio_unitario,
                    stock = :stock
                WHERE id = :id";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
      ':sku' => trim($d['sku'] ?? ''),
      ':categoria' => trim($d['categoria'] ?? ''),
      ':marca' => trim($d['marca'] ?? ''),
      ':modelo' => trim($d['modelo'] ?? ''),
      ':precio_unitario' => (float)($d['precio_unitario'] ?? 0),
      ':stock' => (int)($d['stock'] ?? 0),
      ':id' => (int)$d['id'],
    ]);

    echo json_encode(['estado' => 'exito', 'mensaje' => 'Equipo actualizado']);
  } elseif ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) {
      http_response_code(400);
      echo json_encode(['estado' => 'error', 'mensaje' => 'ID inválido']);
      exit;
    }

    $stmt = $pdo->prepare("DELETE FROM equipos WHERE id = :id");
    $stmt->execute([':id' => $id]);

    if ($stmt->rowCount() === 0) {
      http_response_code(404);
      echo json_encode(['estado' => 'error', 'mensaje' => 'El equipo no existe o ya fue eliminado']);
      exit;
    }

    echo json_encode(['estado' => 'exito', 'mensaje' => 'Equipo eliminado']);
  } else {
    http_response_code(405);
    echo json_encode(['estado' => 'error', 'mensaje' => 'Método no permitido']);
  }
} catch (PDOException $e) {
  $msg = $e->getMessage();

  if (strpos($msg, 'ORA-02292') !== false || (string)$e->getCode() === '2292') {
    http_response_code(409);
    echo json_encode([
      'estado' => 'error',
      'mensaje' => 'No se puede eliminar este equipo porque ya está asociado a una o más cotizaciones.'
    ]);
    exit;
  }

  if (strpos($msg, 'ORA-00001') !== false || (string)$e->getCode() === '1') {
    http_response_code(409);
    echo json_encode([
      'estado' => 'error',
      'mensaje' => 'Ya existe un equipo registrado con ese SKU.'
    ]);
    exit;
  }

  http_response_code(500);
  echo json_encode(['estado' => 'error', 'mensaje' => 'Error en equipos: ' . $msg]);
} catch (Exception $e) {
  http_response_code(500);
  echo json_encode(['estado' => 'error', 'mensaje' => 'Error en equipos: ' . $e->getMessage()]);
}
