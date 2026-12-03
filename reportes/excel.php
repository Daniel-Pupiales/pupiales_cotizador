<?php
// reportes/excel.php
require_once '../database/conexion.php';

try {
  //Inventario
  $stmtInv = $pdo->query("SELECT id, sku, categoria, marca, modelo, precio_unitario, stock FROM equipos ORDER BY id ASC");
  $equipos = array_map(fn($r) => array_change_key_case($r, CASE_LOWER), $stmtInv->fetchAll());

  //Equipos vendidos 
  $stmtVen = $pdo->query("
    SELECT
      COALESCE(d.equipo_id, 0) AS equipo_id,
      COALESCE(d.sku, e.sku, 'N/A') AS sku,
      COALESCE(e.categoria, 'N/A') AS categoria,
      COALESCE(d.marca, e.marca, '') AS marca,
      COALESCE(d.modelo, e.modelo, '') AS modelo,
      SUM(d.cantidad) AS total_vendido,
      AVG(d.precio_lista) AS precio_promedio,
      SUM(d.subtotal_linea) AS total_vendido_usd
    FROM detalles_cotizacion d
    LEFT JOIN equipos e ON e.id = d.equipo_id
    GROUP BY
      COALESCE(d.equipo_id, 0),
      COALESCE(d.sku, e.sku, 'N/A'),
      COALESCE(e.categoria, 'N/A'),
      COALESCE(d.marca, e.marca, ''),
      COALESCE(d.modelo, e.modelo, '')
    ORDER BY total_vendido DESC, sku ASC
  ");
  $vendidos = array_map(fn($r) => array_change_key_case($r, CASE_LOWER), $stmtVen->fetchAll());

  $filename = 'reporte_equipos_oracle_' . date('Ymd_His') . '.xls';

  header('Content-Type: application/vnd.ms-excel; charset=UTF-8');
  header('Content-Disposition: attachment; filename="' . $filename . '"');
  header('Pragma: no-cache');
  header('Expires: 0');

  echo "\xEF\xBB\xBF";
  echo "<html><head><meta charset='UTF-8'></head><body>";

  // INVENTARIO
  echo "<h3>Reporte de Inventario de Equipos (Oracle 21c)</h3>";
  echo "<table border='1' cellpadding='6' cellspacing='0'>";
  echo "<tr style='background-color:#1e293b;color:#ffffff;font-weight:bold;'>
            <th>ID</th>
            <th>SKU</th>
            <th>Categoría</th>
            <th>Marca</th>
            <th>Modelo</th>
            <th>Precio Unitario ($)</th>
            <th>Stock</th>
            <th>Valor Total ($)</th>
          </tr>";

  $totalGeneral = 0.0;
  foreach ($equipos as $eq) {
    $precio = (float)($eq['precio_unitario'] ?? 0);
    $stock = (int)($eq['stock'] ?? 0);
    $valorLinea = round($precio * $stock, 2);
    $totalGeneral += $valorLinea;

    echo "<tr>
                <td>" . htmlspecialchars((string)$eq['id']) . "</td>
                <td>" . htmlspecialchars((string)$eq['sku']) . "</td>
                <td>" . htmlspecialchars((string)$eq['categoria']) . "</td>
                <td>" . htmlspecialchars((string)$eq['marca']) . "</td>
                <td>" . htmlspecialchars((string)$eq['modelo']) . "</td>
                <td>" . number_format($precio, 2, '.', '') . "</td>
                <td>" . $stock . "</td>
                <td>" . number_format($valorLinea, 2, '.', '') . "</td>
              </tr>";
  }

  echo "<tr style='font-weight:bold;background-color:#f1f5f9;'>
            <td colspan='7' align='right'>Valor Total del Inventario:</td>
            <td>" . number_format($totalGeneral, 2, '.', '') . "</td>
          </tr>";
  echo "</table>";

  //EQUIPOS VENDIDOS
  echo "<br><h3>Equipos Vendidos / Facturados</h3>";
  echo "<table border='1' cellpadding='6' cellspacing='0'>";
  echo "<tr style='background-color:#14532d;color:#ffffff;font-weight:bold;'>
            <th>ID Equipo</th>
            <th>SKU</th>
            <th>Categoría</th>
            <th>Equipo</th>
            <th>Unidades Vendidas</th>
            <th>Precio Prom. ($)</th>
            <th>Total Vendido ($)</th>
          </tr>";

  $totalUnidadesVendidas = 0;
  $totalMontoVendido = 0.0;

  foreach ($vendidos as $v) {
    $equipoId = (int)($v['equipo_id'] ?? 0);
    $equipoNombre = trim(($v['marca'] ?? '') . ' ' . ($v['modelo'] ?? ''));
    $unidVend = (int)($v['total_vendido'] ?? 0);
    $pProm = (float)($v['precio_promedio'] ?? 0);
    $montoVend = (float)($v['total_vendido_usd'] ?? ($unidVend * $pProm));

    $totalUnidadesVendidas += $unidVend;
    $totalMontoVendido += $montoVend;

    echo "<tr>
                <td>" . ($equipoId > 0 ? $equipoId : 'N/A') . "</td>
                <td>" . htmlspecialchars((string)$v['sku']) . "</td>
                <td>" . htmlspecialchars((string)$v['categoria']) . "</td>
                <td>" . htmlspecialchars($equipoNombre) . "</td>
                <td>" . $unidVend . "</td>
                <td>" . number_format($pProm, 2, '.', '') . "</td>
                <td>" . number_format($montoVend, 2, '.', '') . "</td>
              </tr>";
  }

  echo "<tr style='font-weight:bold;background-color:#f0fdf4;'>
            <td colspan='4' align='right'>Totales Vendidos:</td>
            <td>" . $totalUnidadesVendidas . "</td>
            <td>-</td>
            <td>" . number_format($totalMontoVendido, 2, '.', '') . "</td>
          </tr>";
  echo "</table>";

  echo "</body></html>";
  exit;
} catch (Exception $e) {
  http_response_code(500);
  echo "Error al generar reporte Excel: " . htmlspecialchars($e->getMessage());
}
