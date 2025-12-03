<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Session Diagnostic Test</h1>";
echo "<pre>";

echo "=== 1. PHP Session Info ===\n";
echo "Session status: " . session_status() . " (1=disabled, 2=active, 3=none)\n";
echo "Session ID: " . session_id() . "\n";
echo "Session save path: " . session_save_path() . "\n";
echo "Session name: " . session_name() . "\n";

// Start session if not started
if (session_status() === PHP_SESSION_NONE) {
    session_start();
    echo "Session started\n";
}

echo "\n=== 2. Test Session Write ===\n";
$_SESSION['test_key'] = 'test_value_' . time();
echo "Wrote to session: test_key = " . $_SESSION['test_key'] . "\n";

echo "\n=== 3. Current Session Data ===\n";
if (empty($_SESSION)) {
    echo "⚠️ SESSION IS EMPTY\n";
} else {
    echo "Session contains " . count($_SESSION) . " items:\n";
    print_r($_SESSION);
}

echo "\n=== 4. Cookies ===\n";
if (empty($_COOKIE)) {
    echo "⚠️ NO COOKIES SET\n";
} else {
    echo "Cookies:\n";
    print_r($_COOKIE);
}

echo "\n=== 5. Test Config Include ===\n";
require_once 'BrightMinds/BrightMinds/BrightMinds/includes/config.php';
echo "✓ Config included successfully\n";
echo "Session status after config: " . session_status() . "\n";
echo "Session ID after config: " . session_id() . "\n";

echo "\n=== 6. Check if user_id in session ===\n";
if (isset($_SESSION['user_id'])) {
    echo "✓ user_id found: " . $_SESSION['user_id'] . "\n";
    echo "✓ role: " . ($_SESSION['role'] ?? 'not set') . "\n";
    echo "✓ session_token: " . ($_SESSION['session_token'] ?? 'not set') . "\n";
} else {
    echo "❌ user_id NOT in session\n";
    echo "This means login didn't set the session properly\n";
}

echo "\n=== 7. Check Session in Database ===\n";
$db = getDB();
if (isset($_SESSION['session_token'])) {
    $token = $_SESSION['session_token'];
    echo "Looking for token: $token\n";
    
    $session = $db->selectOne("
        SELECT * FROM user_sessions 
        WHERE session_token = ? AND is_active = 1
    ", [$token]);
    
    if ($session) {
        echo "✓ Session found in database:\n";
        print_r($session);
    } else {
        echo "❌ Session NOT found in database\n";
    }
} else {
    echo "No session_token in PHP session to check\n";
}

echo "\n=== 8. Session File Check ===\n";
$sessionPath = session_save_path();
if (empty($sessionPath)) {
    $sessionPath = sys_get_temp_dir();
}
echo "Session files should be in: $sessionPath\n";

if (is_writable($sessionPath)) {
    echo "✓ Session path is writable\n";
} else {
    echo "❌ Session path is NOT writable - THIS IS THE PROBLEM!\n";
}

// List session files
$files = glob($sessionPath . '/sess_*');
echo "Session files found: " . count($files) . "\n";
if (count($files) > 0) {
    echo "Latest 3 session files:\n";
    $files = array_slice($files, -3);
    foreach ($files as $file) {
        echo "  - " . basename($file) . " (" . date('Y-m-d H:i:s', filemtime($file)) . ")\n";
    }
}

echo "\n=== DIAGNOSIS ===\n";
if (!isset($_SESSION['user_id'])) {
    echo "❌ PROBLEM: Session doesn't have user_id\n";
    echo "\nPossible causes:\n";
    echo "1. Login didn't actually succeed\n";
    echo "2. Session path is not writable\n";
    echo "3. Cookies are blocked\n";
    echo "4. There's still a duplicate session somewhere\n";
} else {
    echo "✓ Session looks OK from here\n";
    echo "If dashboard still fails, the problem is with how requireAuth() checks the session\n";
}

echo "</pre>";

echo "<hr>";
echo "<h2>Next Step:</h2>";
echo "<p>1. <a href='parent-auth.html'>Login here</a></p>";
echo "<p>2. Come back to this page and refresh</p>";
echo "<p>3. Check if user_id appears in section 6 above</p>";
?>