<?php
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
$arquivoHospedagem = __DIR__ . '/_private/hocworks-db.php';
$arquivoLocal = dirname(__DIR__) . '/hocworks-db.php';
$cfg = [];

if (is_file($arquivoHospedagem)) {
    $cfg = require $arquivoHospedagem;
} elseif (@is_file($arquivoLocal)) {
    $cfg = require $arquivoLocal;
}
$conn = new mysqli(getenv('DB_HOST') ?: ($cfg['host'] ?? 'localhost'), getenv('DB_USER') ?: ($cfg['usuario'] ?? 'root'), getenv('DB_PASS') !== false ? getenv('DB_PASS') : ($cfg['senha'] ?? ''), getenv('DB_NAME') ?: ($cfg['banco'] ?? 'hocworks_db'));
$conn->set_charset('utf8mb4');
