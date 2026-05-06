<?php
header('Content-Type: application/json; charset=utf-8');

// === CONFIGURAZIONE ===
// Percorso completo di python.exe (copia da dove python)
$pythonBin = 'C:/python311/python.exe';
// ======================

$url = $_GET['url'] ?? '';
$type = $_GET['type'] ?? 'seo';

if (!$url || !preg_match('/^https?:\/\//i', $url)) {
    echo json_encode(['error' => 'URL non valido.']);
    exit;
}

$analyzerScript = __DIR__ . '/analyzer/analyzer.py';
$analyzerScript = str_replace('\\', '/', $analyzerScript);

if (!file_exists($analyzerScript)) {
    echo json_encode(['error' => 'Script analyzer.py non trovato.', 'path' => $analyzerScript]);
    exit;
}

// Comando con slash normali e virgolette doppie
$command = '"' . $pythonBin . '" "' . $analyzerScript . '" ' . escapeshellarg($url) . ' ' . escapeshellarg($type) . ' 2>&1';

// Esegui
$output = shell_exec($command);

// Se vuoto, test di debug
if ($output === null || trim($output) === '') {
    echo json_encode([
        'error' => 'Nessun output dal backend Python.',
        'command' => $command
    ]);
    exit;
}

// Verifica JSON
$decoded = json_decode($output, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    echo json_encode([
        'error' => 'Errore nel parsing JSON.',
        'raw_output' => $output
    ]);
    exit;
}

// Restituisci il report
echo $output;