<?php
// Licznik wejść. POST z gry (licznik.js) dodaje jedynkę do sum dziennych, GET pokazuje panel po haśle.
// Nie zapisuje adresów IP, przeglądarek ani niczego o pojedynczej osobie. Dane: licznik-dane.php obok (nie kasuj go przy wgrywaniu gry).
// Nowe hasło: php -r 'echo password_hash("nowe haslo", PASSWORD_BCRYPT);' i podmień HASLO.
const HASLO = '$2y$12$ZiMG99jhRy8KB43LWsWzruzl2g9nWIxbyIdEdXdLfKbEoZlC0wb/O';
const PLIK = __DIR__ . '/licznik-dane.php';
const NAG = "<?php http_response_code(404); exit; ?>\n";
const ZRODLA = ['tiktok' => 'TikTok', 'instagram' => 'Instagram', 'facebook' => 'Facebook', 'youtube' => 'YouTube', 'google' => 'Google', 'wprost' => 'Wprost lub nieznane', 'inne' => 'Inna strona'];
date_default_timezone_set('Europe/Warsaw');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');

function dane($f) {
    rewind($f);
    $t = stream_get_contents($f);
    if (trim($t) === '') return [];
    $d = strpos($t, NAG) === 0 ? json_decode(substr($t, strlen(NAG)), true) : null;
    return is_array($d) ? $d : null; // null = plik uszkodzony, nie nadpisuj
}

/* ---------- zliczanie ---------- */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_GET['k'])) {
    $k = $_GET['k'];
    $z = $_GET['z'] ?? 'wprost';
    $u = ($_GET['u'] ?? '') === 'telefon' ? 'telefon' : 'komputer';
    if (!in_array($k, ['wejscie', 'start'], true) || !is_string($z) || !isset(ZRODLA[$z]) || !in_array($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin', ['same-origin'], true)) {
        http_response_code(400);
        exit;
    }
    $f = @fopen(PLIK, 'c+');
    if (!$f || !flock($f, LOCK_EX)) {
        http_response_code(500);
        exit;
    }
    $d = dane($f);
    if ($d === null) {
        http_response_code(500);
        exit;
    }
    $dz = date('Y-m-d');
    foreach ($k === 'wejscie' ? [$k, "z_$z", "u_$u", 'g_' . date('G')] : [$k] as $p) $d[$dz][$p] = ($d[$dz][$p] ?? 0) + 1;
    $t = NAG . json_encode($d);
    rewind($f);
    fwrite($f, $t);
    ftruncate($f, strlen($t));
    fflush($f);
    flock($f, LOCK_UN);
    http_response_code(204);
    exit;
}

/* ---------- panel ---------- */
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-4HvZw9iDOlHngCURqnMUxVWnhx3GZnyrhRtOqJ91sz0='; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
session_name('licznik');
session_set_cookie_params(['httponly' => true, 'samesite' => 'Strict', 'secure' => !empty($_SERVER['HTTPS']), 'path' => $_SERVER['SCRIPT_NAME']]);
session_start();
$zle = 0;
if (isset($_POST['haslo']) && is_string($_POST['haslo'])) {
    if (password_verify(trim($_POST['haslo']), HASLO)) {
        session_regenerate_id(true);
        $_SESSION['ok'] = 1;
        header('Location: licznik.php', true, 303);
        exit;
    }
    sleep(1);
    $zle = 1;
}
$ok = !empty($_SESSION['ok']);
$n = fn($x) => number_format($x, 0, ',', ' ');
?><!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Licznik</title><style>
body{margin:0;background:#101216;color:#ece4d2;font:16px/1.45 system-ui,sans-serif}main{max-width:720px;margin:auto;padding:24px 16px 48px}h1{font-size:22px;margin:0 0 18px}h2{font-size:16px;margin:30px 0 8px;color:#ffc454}
.k{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.k div{background:#1b1f26;border-radius:10px;padding:12px 14px}.k b{display:block;font-size:28px}.k span,small{color:#a9a595}
table{width:100%;border-collapse:collapse}td,th{text-align:right;padding:6px 4px;border-bottom:1px solid #262b34;font-weight:400;font-variant-numeric:tabular-nums}td:first-child,th:first-child{text-align:left}th{color:#a9a595}
meter{width:100%;height:12px}input,button{font:inherit;padding:10px 12px;border-radius:8px;border:1px solid #3a4150;background:#1b1f26;color:inherit}button{background:#ffc454;color:#16130c;border:0;cursor:pointer}form{display:flex;gap:8px;flex-wrap:wrap}
</style></head><body><main><?php
if (!$ok) {
    http_response_code($zle ? 403 : 200);
    echo '<h1>Hasło</h1><form method="post"><input type="password" name="haslo" autocomplete="current-password" aria-label="Hasło" autofocus required><button>Wejdź</button></form>', $zle ? '<p>Złe hasło.</p>' : '', '</main></body></html>';
    exit;
}
$f = is_file(PLIK) ? fopen(PLIK, 'r') : null;
if ($f) flock($f, LOCK_SH);
$d = $f ? dane($f) : [];
if ($d === null) exit('<p>Plik licznik-dane.php jest uszkodzony. Licznik stoi, żeby go nie nadpisać.</p></main></body></html>');
krsort($d);
$suma = function ($od, $p) use ($d) {
    $s = 0;
    foreach ($d as $dz => $w) if ($dz >= $od) $s += $w[$p] ?? 0;
    return $s;
};
echo '<h1>Sekrety Wołowa: wejścia</h1>';
if (!is_writable($f ? PLIK : __DIR__)) echo '<p><b>Serwer nie może zapisać pliku licznika.</b> Nadaj prawo zapisu folderowi gry.</p>';
echo '<div class="k">';
foreach (['Dziś' => date('Y-m-d'), 'Ostatnie 7 dni' => date('Y-m-d', strtotime('-6 days')), 'Ostatnie 30 dni' => date('Y-m-d', strtotime('-29 days')), 'Od początku' => ''] as $t => $od) echo "<div><span>$t</span><b>{$n($suma($od, 'wejscie'))}</b><small>zaczęło grać: {$n($suma($od, 'start'))}</small></div>";
echo '</div><h2>Skąd przyszli</h2><table>';
$w = max(1, $suma('', 'wejscie'));
$Z = [];
foreach (ZRODLA as $k => $t) $Z[$t] = $suma('', "z_$k");
arsort($Z);
foreach (array_filter($Z) + ['Telefon' => $suma('', 'u_telefon'), 'Komputer' => $suma('', 'u_komputer')] as $t => $x) echo "<tr><td>$t</td><td style=\"width:45%\"><meter max=\"$w\" value=\"$x\"></meter></td><td>{$n($x)}</td></tr>";
echo '</table><h2>Dzień po dniu</h2><table><tr><th>Dzień</th><th>Wejścia</th><th>Zaczęło grać</th></tr>';
foreach (array_slice($d, 0, 60, true) as $dz => $x) echo '<tr><td>', htmlspecialchars($dz), '</td><td>', $n($x['wejscie'] ?? 0), '</td><td>', $n($x['start'] ?? 0), '</td></tr>';
echo '</table><p><small>Wejście to otwarcie strony, nie osoba: kto wejdzie trzy razy, liczy się trzy razy. Ta przeglądarka nie jest już liczona.</small></p>';
?><script>localStorage.setItem('wolow-nie-licz','1')</script></main></body></html>
