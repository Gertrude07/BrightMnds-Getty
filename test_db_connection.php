<!DOCTYPE html>
<html>
<head>
    <title>Database Connection Test</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            max-width: 800px;
            margin: 50px auto;
            padding: 20px;
        }
        .success { color: green; background: #e8f5e9; padding: 15px; border-radius: 5px; }
        .error { color: red; background: #ffebee; padding: 15px; border-radius: 5px; }
        .info { background: #e3f2fd; padding: 15px; border-radius: 5px; margin: 20px 0; }
        ul { margin: 10px 0; }
        code { background: #f5f5f5; padding: 2px 6px; border-radius: 3px; }
        h1 { color: #1976d2; }
        form { margin: 20px 0; padding: 20px; background: #f9f9f9; border-radius: 5px; }
        input[type="password"] { padding: 8px; width: 300px; font-size: 14px; }
        button { padding: 10px 20px; background: #1976d2; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 14px; }
        button:hover { background: #1565c0; }
    </style>
</head>
<body>
    <h1>🔍 Bright Minds - Database Connection Test</h1>
    
    <?php
    // Get password from form or use empty
    $testPassword = $_POST['password'] ?? '';
    $testing = isset($_POST['test']);
    
    if ($testing) {
        echo "<h2>Testing Connection...</h2>";
        
        $host = 'localhost';
        $port = 3306;
        $user = 'root';
        $pass = $testPassword;
        $dbname = 'bright_minds_db';
        
        try {
            $conn = @new mysqli($host, $user, $pass, $dbname, $port);
            
            if ($conn->connect_error) {
                echo "<div class='error'>";
                echo "<h3>❌ Connection Failed</h3>";
                echo "<p><strong>Error:</strong> " . $conn->connect_error . "</p>";
                echo "<p><strong>Password tested:</strong> " . ($pass === '' ? '(empty)' : '<code>' . htmlspecialchars($pass) . '</code>') . "</p>";
                echo "</div>";
                
                echo "<div class='info'>";
                echo "<h4>💡 Try these common passwords:</h4>";
                echo "<ul>";
                echo "<li>Empty password (leave blank)</li>";
                echo "<li><code>root</code></li>";
                echo "<li><code>password</code></li>";
                echo "<li><code>mysql</code></li>";
                echo "<li><code>admin</code></li>";
                echo "</ul>";
                echo "</div>";
            } else {
                echo "<div class='success'>";
                echo "<h3>✅ Connection Successful!</h3>";
                echo "<p><strong>Password that worked:</strong> " . ($pass === '' ? '<code>(empty)</code>' : '<code>' . htmlspecialchars($pass) . '</code>') . "</p>";
                echo "<br>";
                echo "<p>📝 <strong>Update your config.php file:</strong></p>";
                echo "<p>Open <code>includes/config.php</code> and change line 24 to:</p>";
                echo "<p><code>define('DB_PASS', '" . htmlspecialchars($pass) . "');</code></p>";
                echo "</div>";
                
                echo "<div class='info'>";
                echo "<h4>Database Information:</h4>";
                echo "<ul>";
                echo "<li><strong>Host:</strong> $host</li>";
                echo "<li><strong>User:</strong> $user</li>";
                echo "<li><strong>Database:</strong> $dbname</li>";
                echo "<li><strong>Character set:</strong> " . $conn->character_set_name() . "</li>";
                echo "</ul>";
                
                // Check if tables exist
                $result = $conn->query("SHOW TABLES");
                if ($result) {
                    echo "<h4>Tables in database:</h4><ul>";
                    $tableCount = 0;
                    while ($row = $result->fetch_array()) {
                        echo "<li>" . $row[0] . "</li>";
                        $tableCount++;
                    }
                    echo "</ul>";
                    echo "<p>✅ Found $tableCount tables</p>";
                } else {
                    echo "<p>⚠️ Could not list tables</p>";
                }
                
                // Check users table
                $usersCheck = $conn->query("SELECT COUNT(*) as count FROM users");
                if ($usersCheck) {
                    $userRow = $usersCheck->fetch_assoc();
                    echo "<p>✅ Users table exists with " . $userRow['count'] . " users</p>";
                }
                
                echo "</div>";
                
                $conn->close();
            }
        } catch (Exception $e) {
            echo "<div class='error'>";
            echo "<h3>❌ Error</h3>";
            echo "<p>" . $e->getMessage() . "</p>";
            echo "</div>";
        }
    }
    ?>
    
    <h2>Test Database Connection</h2>
    <form method="POST">
        <p><strong>Enter MySQL Root Password:</strong></p>
        <p style="color: #666; font-size: 14px;">Leave blank if you think the password is empty</p>
        <input type="password" name="password" placeholder="Enter password or leave blank" value="<?php echo htmlspecialchars($testPassword); ?>">
        <br><br>
        <button type="submit" name="test">🔍 Test Connection</button>
    </form>
    
    <div class="info">
        <h3>📖 What This Does</h3>
        <p>This tool tests if PHP can connect to your MySQL database with different passwords.</p>
        <p><strong>How to use:</strong></p>
        <ol>
            <li>First, try leaving the password blank and click "Test Connection"</li>
            <li>If that fails, try these common passwords: <code>root</code>, <code>password</code>, <code>mysql</code></li>
            <li>When you find the working password, update your <code>config.php</code> file with it</li>
            <li>Then try registering a parent account again!</li>
        </ol>
    </div>
    
    <div class="info">
        <h3>🔧 Current Config</h3>
        <p>Your <code>config.php</code> currently has:</p>
        <ul>
            <li><strong>DB_HOST:</strong> localhost</li>
            <li><strong>DB_USER:</strong> root</li>
            <li><strong>DB_PASS:</strong> (empty)</li>
            <li><strong>DB_NAME:</strong> bright_minds_db</li>
        </ul>
    </div>
</body>
</html>
