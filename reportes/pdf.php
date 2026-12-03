<?php
// reportes/pdf.php
require_once '../database/conexion.php';

// Generador PDF
class SimplePDF
{
  private array $pages = [];
  private int $currentPage = 0;
  private string $content = '';

  public function addPage(): void
  {
    if ($this->currentPage > 0) {
      $this->pages[$this->currentPage] = $this->content;
    }
    $this->currentPage++;
    // Negro por defecto para trazos y relleno
    $this->content = "0 0 0 RG\n0 0 0 rg\n1 w\n";
  }

  public function setFillColor(float $r, float $g, float $b): void
  {
    $this->content .= sprintf("%.3f %.3f %.3f rg\n", $r, $g, $b);
  }

  public function setStrokeColor(float $r, float $g, float $b): void
  {
    $this->content .= sprintf("%.3f %.3f %.3f RG\n", $r, $g, $b);
  }

  public function setLineWidth(float $w): void
  {
    $this->content .= "{$w} w\n";
  }

  public function rect(float $x, float $y, float $w, float $h, string $style = 'S'): void
  {
    $op = match (strtoupper($style)) {
      'F' => 'f',
      'B', 'FD', 'DF' => 'B',
      default => 'S',
    };
    $this->content .= sprintf("%.2f %.2f %.2f %.2f re %s\n", $x, $y, $w, $h, $op);
  }

  public function line(float $x1, float $y1, float $x2, float $y2): void
  {
    $this->content .= sprintf("%.2f %.2f m %.2f %.2f l S\n", $x1, $y1, $x2, $y2);
  }

  public function textSize(float $x, float $y, int $size, string $txt): void
  {
    $clean = $this->escape($this->latin1($txt));
    $this->content .= "BT\n/F1 {$size} Tf\n1 0 0 1 " . sprintf("%.2f %.2f", $x, $y) . " Tm\n({$clean}) Tj\nET\n";
  }

  public function textRight(float $rightX, float $y, int $size, string $txt): void
  {
    $cleanStr = $this->latin1($txt);
    $width = $this->estimateWidth($cleanStr, $size);
    $x = $rightX - $width;
    $this->textSize($x, $y, $size, $txt);
  }

  private function estimateWidth(string $str, int $size): float
  {

    $avgFactor = 0.50;
    return strlen($str) * $size * $avgFactor;
  }

  private function latin1(string $str): string
  {
    $converted = @iconv('UTF-8', 'windows-1252//TRANSLIT', $str);
    return $converted !== false ? $converted : $str;
  }

  private function escape(string $s): string
  {
    return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $s);
  }

  public function output(string $filename = 'factura.pdf', bool $download = false): void
  {
    if ($this->currentPage === 0) {
      $this->addPage();
    }
    $this->pages[$this->currentPage] = $this->content;

    $pdf = "%PDF-1.4\n";
    $offsets = [];

    $addObj = function (string $body) use (&$pdf, &$offsets): int {
      $num = count($offsets) + 1;
      $offsets[$num] = strlen($pdf);
      $pdf .= "{$num} 0 obj\n{$body}\nendobj\n";
      return $num;
    };

    $catalogId = $addObj("");
    $pagesId = $addObj("");
    $fontId = $addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");

    $pageIds = [];
    foreach ($this->pages as $streamData) {
      $streamLen = strlen($streamData);
      $contentId = $addObj("<< /Length {$streamLen} >>\nstream\n{$streamData}endstream");
      $pageId = $addObj("<< /Type /Page /Parent {$pagesId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 {$fontId} 0 R >> >> /Contents {$contentId} 0 R >>");
      $pageIds[] = $pageId;
    }

    $kids = implode(' ', array_map(fn($id) => "{$id} 0 R", $pageIds));
    $pagesBody = "<< /Type /Pages /Kids [ {$kids} ] /Count " . count($pageIds) . " >>";
    $pagesOffset = $offsets[$pagesId];
    $pdf .= "{$pagesId} 0 obj\n{$pagesBody}\nendobj\n";
    $offsets[$pagesId] = $pagesOffset;

    $catalogBody = "<< /Type /Catalog /Pages {$pagesId} 0 R >>";
    $catalogOffset = $offsets[$catalogId];
    $pdf .= "{$catalogId} 0 obj\n{$catalogBody}\nendobj\n";
    $offsets[$catalogId] = $catalogOffset;

    $xrefPos = strlen($pdf);
    $totalObjs = count($offsets) + 1;
    $pdf .= "xref\n0 {$totalObjs}\n";
    $pdf .= "0000000000 65535 f \n";
    for ($i = 1; $i <= count($offsets); $i++) {
      $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
    }
    $pdf .= "trailer\n<< /Size {$totalObjs} /Root {$catalogId} 0 R >>\nstartxref\n{$xrefPos}\n%%EOF";

    header('Content-Type: application/pdf');
    header('Content-Disposition: ' . ($download ? 'attachment' : 'inline') . '; filename="' . $filename . '"');
    header('Content-Length: ' . strlen($pdf));
    echo $pdf;
  }
}

try {
  $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;

  if ($id > 0) {
    $stmtCab = $pdo->prepare("SELECT id, numero_factura, nombre_cliente, identificacion_cliente, subtotal, iva, total, fecha_creacion
                               FROM cotizaciones WHERE id = :id");
    $stmtCab->execute([':id' => $id]);
  } else {
    $stmtCab = $pdo->query("SELECT id, numero_factura, nombre_cliente, identificacion_cliente, subtotal, iva, total, fecha_creacion
                             FROM cotizaciones ORDER BY id DESC FETCH FIRST 1 ROWS ONLY");
  }

  $cabRaw = $stmtCab->fetch();
  if (!$cabRaw) {
    http_response_code(404);
    die("No se encontró ninguna factura/cotización en Oracle 21c.");
  }
  $cab = array_change_key_case($cabRaw, CASE_LOWER);


  $stmtDet = $pdo->prepare("SELECT
                                d.cantidad,
                                d.precio_lista,
                                d.subtotal_linea,
                                COALESCE(d.sku, e.sku) AS sku,
                                COALESCE(d.marca, e.marca) AS marca,
                                COALESCE(d.modelo, e.modelo) AS modelo
                            FROM detalles_cotizacion d
                            LEFT JOIN equipos e ON e.id = d.equipo_id
                            WHERE d.cotizacion_id = :cot_id
                            ORDER BY d.id ASC");
  $stmtDet->execute([':cot_id' => (int)$cab['id']]);
  $detalles = array_map(fn($r) => array_change_key_case($r, CASE_LOWER), $stmtDet->fetchAll());

  $pdf = new SimplePDF();
  $pdf->addPage();

  $numFac = $cab['numero_factura'] ?: ('COT-' . $cab['id']);
  $fechaStr = substr((string)$cab['fecha_creacion'], 0, 19);
  $clienteStr = $cab['nombre_cliente'] ?: 'Consumidor Final';
  $identStr = $cab['identificacion_cliente'] ?: '9999999999';

  // --- ENCABEZADO SUPERIOR (Banner verde oscuro institucional) ---
  $pdf->setFillColor(0.11, 0.36, 0.22);
  $pdf->rect(40, 718, 532, 42, 'F');

  $pdf->setFillColor(1, 1, 1);
  $pdf->textSize(52, 742, 15, "COTIZATECH");
  $pdf->textSize(52, 726, 9, "COMPROBANTE DE COTIZACIÓN / FACTURA");

  $pdf->textRight(560, 742, 10, "N°: {$numFac}");
  $pdf->textRight(560, 726, 9, "Fecha: {$fechaStr}");

  // --- RECUADRO DATOS DEL CLIENTE ---
  $pdf->setFillColor(0.96, 0.98, 0.97);
  $pdf->setStrokeColor(0.80, 0.86, 0.82);
  $pdf->setLineWidth(0.8);
  $pdf->rect(40, 658, 532, 48, 'B');

  $pdf->setFillColor(0.11, 0.36, 0.22);
  $pdf->textSize(52, 688, 9, "DATOS DEL CLIENTE");

  $pdf->setFillColor(0.12, 0.14, 0.16);
  $pdf->textSize(52, 672, 10, "Cliente: " . substr($clienteStr, 0, 48));
  $pdf->textRight(560, 672, 10, "Identificación / RUC / CI: " . substr($identStr, 0, 20));

  // --- CABECERA DE TABLA DE ÍTEMS ---
  $y = 625;
  $drawTableHeader = function (float $yPos) use ($pdf): void {
    $pdf->setFillColor(0.16, 0.45, 0.28);
    $pdf->rect(40, $yPos - 5, 532, 20, 'F');

    $pdf->setFillColor(1, 1, 1);
    $pdf->textSize(48, $yPos, 9, "SKU");
    $pdf->textSize(130, $yPos, 9, "DESCRIPCIÓN DEL EQUIPO");
    $pdf->textRight(415, $yPos, 9, "CANT.");
    $pdf->textRight(485, $yPos, 9, "P. UNIT.");
    $pdf->textRight(564, $yPos, 9, "SUBTOTAL");
  };

  $drawTableHeader($y);
  $y -= 20;

  $filaIdx = 0;
  foreach ($detalles as $d) {
    if ($y < 185) {
      $pdf->addPage();
      $y = 735;
      $drawTableHeader($y);
      $y -= 20;
      $filaIdx = 0;
    }

    // Fila alternada suave
    if ($filaIdx % 2 === 1) {
      $pdf->setFillColor(0.97, 0.98, 0.98);
      $pdf->rect(40, $y - 4, 532, 18, 'F');
    }

    // Línea divisoria inferior sutil
    $pdf->setStrokeColor(0.90, 0.92, 0.91);
    $pdf->setLineWidth(0.4);
    $pdf->line(40, $y - 4, 572, $y - 4);

    $desc = trim(($d['marca'] ?? '') . ' ' . ($d['modelo'] ?? ''));
    $cant = (int)($d['cantidad'] ?? 0);
    $pUnit = (float)($d['precio_lista'] ?? 0);
    $subL = (float)($d['subtotal_linea'] ?? ($cant * $pUnit));

    $pdf->setFillColor(0.15, 0.17, 0.19);
    $pdf->textSize(48, $y, 9, substr((string)($d['sku'] ?? ''), 0, 14));
    $pdf->textSize(130, $y, 9, substr($desc, 0, 46));
    $pdf->textRight(415, $y, 9, (string)$cant);
    $pdf->textRight(485, $y, 9, "$" . number_format($pUnit, 2));
    $pdf->textRight(564, $y, 9, "$" . number_format($subL, 2));

    $y -= 18;
    $filaIdx++;
  }

  // --- CAJA DE TOTALES ALINEADA A LA DERECHA ---
  $sub = (float)($cab['subtotal'] ?? 0);
  $iva = (float)($cab['iva'] ?? 0);
  $tot = (float)($cab['total'] ?? 0);

  $boxTop = min($y - 12, 560);
  if ($boxTop < 110) {
    $pdf->addPage();
    $boxTop = 720;
  }

  $pdf->setFillColor(0.97, 0.99, 0.98);
  $pdf->setStrokeColor(0.75, 0.83, 0.78);
  $pdf->setLineWidth(0.8);
  $pdf->rect(355, $boxTop - 68, 217, 68, 'B');

  $pdf->setFillColor(0.25, 0.28, 0.30);
  $pdf->textSize(368, $boxTop - 16, 10, "Subtotal:");
  $pdf->textRight(560, $boxTop - 16, 10, "$" . number_format($sub, 2));

  $pdf->textSize(368, $boxTop - 34, 10, "IVA (15%):");
  $pdf->textRight(560, $boxTop - 34, 10, "$" . number_format($iva, 2));

  $pdf->setStrokeColor(0.11, 0.36, 0.22);
  $pdf->setLineWidth(1.0);
  $pdf->line(368, $boxTop - 43, 560, $boxTop - 43);

  $pdf->setFillColor(0.11, 0.36, 0.22);
  $pdf->textSize(368, $boxTop - 58, 11, "TOTAL A PAGAR:");
  $pdf->textRight(560, $boxTop - 58, 11, "$" . number_format($tot, 2));

  // --- PIE DE PÁGINA ---
  $pdf->setFillColor(0.45, 0.48, 0.50);
  $pdf->textSize(40, 42, 8, "Documento generado por CotizaTech - Todos los valores expresados en USD.");
  $pdf->textRight(572, 42, 8, "Gracias por su preferencia");

  $download = isset($_GET['download']) && $_GET['download'] === '1';
  $pdf->output("factura_{$numFac}.pdf", $download);
} catch (Exception $e) {
  http_response_code(500);
  echo "Error al generar PDF: " . htmlspecialchars($e->getMessage());
}
