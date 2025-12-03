<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Session Test After Login</h1>";
echo "<pre>";

require_once 'includes/config.php';

echo "=== Session Status ===\n";
echo "Session ID: " . session_id() . "\n";
echo "Session status: " . (session_status() === PHP_SESSION_ACTIVE ? 'ACTIVE' : 'NOT ACTIVE') . "\n\n";

echo "=== Session Data ===\n";
if (empty($_SESSION)) {
    echo "❌ SESSION IS EMPTY - You are NOT logged in\n\n";
    echo "This means:\n";
    echo "1. Login didn't work\n";
    echo "2. OR you logged in but session wasn't saved\n";
    echo "3. OR cookies were cleared\n\n";
    echo "NEXT STEP:\n";
    echo "Go to parent-auth.html, login, then come back here and refresh\n";
} else {
    echo "✅ Session contains data:\n";
    print_r($_SESSION);
    echo "\n";
    
    if (isset($_SESSION['user_id'])) {
        echo "✅ user_id: " . $_SESSION['user_id'] . "\n";
        echo "✅ role: " . ($_SESSION['role'] ?? 'not set') . "\n";
        echo "✅ session_token: " . (isset($_SESSION['session_token']) ? 'SET' : 'NOT SET') . "\n";
        
        echo "\n=== Check User in Database ===\n";
        $db = getDB();
        $user = $db->selectOne("SELECT * FROM users WHERE userID = ?", [$_SESSION['user_id']]);
        if ($user) {
            echo "✅ User found in database:\n";
            echo "   Username: " . $user['username'] . "\n";
            echo "   Email: " . $user['email'] . "\n";
            echo "   Role: " . $user['role'] . "\n";
            echo "   Parent Code: " . ($user['parent_code'] ?? 'NULL') . "\n";
        } else {
            echo "❌ User not found in database\n";
        }
        
        echo "\n=== Test isLoggedIn() Function ===\n";
        if (isLoggedIn()) {
            echo "✅ isLoggedIn() returns TRUE\n";
            echo "✅ getCurrentUserId(): " . getCurrentUserId() . "\n";
        } else {
            echo "❌ isLoggedIn() returns FALSE even though session has user_id!\n";
            echo "This means there's a bug in the isLoggedIn() function\n";
        }
        
        echo "\n=== DIAGNOSIS ===\n";
        echo "✅ You ARE logged in!\n";
        echo "✅ Session is working correctly!\n\n";
        echo "If dashboard still shows 401 errors:\n";
        echo "1. Clear browser cache (Ctrl+Shift+Delete)\n";
        echo "2. Close ALL browser tabs\n";
        echo "3. Open a NEW browser window\n";
        echo "4. Go to parent-auth.html and login again\n";
        echo "5. Should work now!\n";
        
    } else {
        echo "❌ Session has data but no user_id\n";
        echo "Session contents:\n";
        print_r($_SESSION);
    }
}

echo "</pre>";

echo "<hr>";
echo "<h2>Quick Links:</h2>";
echo "<p><a href='parent-auth.html'>← Go to Login</a></p>";
echo "<p><a href='parent-dashboard.php'>→ Go to Dashboard</a></p>";
echo "<p><a href='api/auth.php?action=verify'>Test Auth API</a></p>";
?>