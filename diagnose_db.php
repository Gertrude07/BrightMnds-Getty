<?php
/**
 * Database Connection Diagnostic Tool
 * This script helps identify database connection issues
 */

error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h1>Bright Minds Database Diagnostics</h1>";
echo "<hr>";

// Step 1: Check if mysqli extension is loaded
echo "<h2>1. Checking PHP MySQL Extension</h2>";
if (extension_loaded('mysqli')) {
    echo "✅ <strong style='color: green;'>mysqli extension is loaded</strong><br>";
} else {
    echo "❌ <strong style='color: red;'>mysqli extension is NOT loaded</strong><br>";
    echo "You need to enable the mysqli extension in php.ini<br>";
    exit;
}
echo "<br>";

// Step 2: Database Configuration
echo "<h2>2. Current Database Configuration</h2>";
$config = [
    'DB_HOST' => 'localhost',
    'DB_PORT' => 3306,
    'DB_USER' => 'logan.anabi',
    'DB_PASS' => 'Minushbest#0',
    'DB_NAME' => 'webtech_2025A_logan_anabi'
];

echo "<table border='1' cellpadding='10'>";
echo "<tr><th>Setting</th><th>Value</th></tr>";
foreach ($config as $key => $value) {
    $displayValue = ($key === 'DB_PASS') ? str_repeat('*', strlen($value)) : $value;
    echo "<tr><td>$key</td><td>$displayValue</td></tr>";
}
echo "</table><br>";

// Step 3: Test connection with detailed error reporting
echo "<h2>3. Testing Database Connection</h2>";

// Try connection
$conn = @new mysqli(
    $config['DB_HOST'],
    $config['DB_USER'],
    $config['DB_PASS'],
    $config['DB_NAME'],
    $config['DB_PORT']
);

if ($conn->connect_error) {
    echo "❌ <strong style='color: red;'>Connection Failed!</strong><br><br>";
    echo "<strong>Error Code:</strong> " . $conn->connect_errno . "<br>";
    echo "<strong>Error Message:</strong> " . $conn->connect_error . "<br><br>";
    
    echo "<h3>Common Issues & Solutions:</h3>";
    echo "<ul>";
    
    // Provide specific solutions based on error
    if ($conn->connect_errno == 1045) {
        echo "<li><strong>Error 1045 (Access Denied):</strong> Username or password is incorrect<br>";
        echo "Solutions:<br>";
        echo "- Verify your database username and password<br>";
        echo "- Check if the user has proper privileges<br>";
        echo "- Try connecting with command: <code>mysql -u {$config['DB_USER']} -p</code></li>";
    } elseif ($conn->connect_errno == 2002) {
        echo "<li><strong>Error 2002 (Connection refused):</strong> MySQL server is not running<br>";
        echo "Solutions:<br>";
        echo "- Start your MySQL/XAMPP/MAMP server<br>";
        echo "- Check if MySQL service is running<br>";
        echo "- Verify the port number (default is 3306)</li>";
    } elseif ($conn->connect_errno == 1049) {
        echo "<li><strong>Error 1049 (Unknown database):</strong> Database doesn't exist<br>";
        echo "Solutions:<br>";
        echo "- Create the database first<br>";
        echo "- Check database name spelling<br>";
        echo "- Import the SQL file to create tables</li>";
    } elseif ($conn->connect_errno == 2054) {
        echo "<li><strong>Error 2054 (Authentication method):</strong> Password authentication issue<br>";
        echo "Solutions:<br>";
        echo "- Run: <code>ALTER USER '{$config['DB_USER']}'@'localhost' IDENTIFIED WITH mysql_native_password BY 'your_password';</code></li>";
    } else {
        echo "<li><strong>Error {$conn->connect_errno}:</strong> {$conn->connect_error}</li>";
    }
    
    echo "</ul>";
    
    // Additional checks
    echo "<h3>Additional Checks:</h3>";
    echo "<ol>";
    echo "<li>Is your MySQL/MariaDB server running?</li>";
    echo "<li>Are you using the correct port? (XAMPP default: 3306, MAMP default: 8889)</li>";
    echo "<li>Does the database '{$config['DB_NAME']}' exist?</li>";
    echo "<li>Does the user '{$config['DB_USER']}' have access to this database?</li>";
    echo "</ol>";
    
} else {
    echo "✅ <strong style='color: green;'>Connection Successful!</strong><br><br>";
    
    // Step 4: Check database and tables
    echo "<h2>4. Checking Database Structure</h2>";
    
    $result = $conn->query("SHOW TABLES");
    if ($result) {
        $tables = [];
        while ($row = $result->fetch_array()) {
            $tables[] = $row[0];
        }
        
        echo "Found " . count($tables) . " tables:<br>";
        echo "<ul>";
        
        $requiredTables = [
            'users', 'children', 'user_sessions', 'games', 'quizzes', 
            'quiz_questions', 'quiz_options', 'stories', 'achievements', 'user_achievements'
        ];
        
        foreach ($requiredTables as $table) {
            if (in_array($table, $tables)) {
                echo "<li style='color: green;'>✅ $table</li>";
            } else {
                echo "<li style='color: red;'>❌ $table (MISSING!)</li>";
            }
        }
        echo "</ul><br>";
        
        // Check if all tables exist
        $missingTables = array_diff($requiredTables, $tables);
        if (empty($missingTables)) {
            echo "✅ <strong style='color: green;'>All required tables are present!</strong><br>";
        } else {
            echo "❌ <strong style='color: red;'>Missing tables: " . implode(', ', $missingTables) . "</strong><br>";
            echo "You need to import the database schema: database/bright_minds_enhanced.sql<br>";
        }
        
        // Step 5: Check users table structure
        echo "<br><h2>5. Checking 'users' Table Structure</h2>";
        $result = $conn->query("DESCRIBE users");
        if ($result) {
            echo "<table border='1' cellpadding='5'>";
            echo "<tr><th>Field</th><th>Type</th><th>Null</th><th>Key</th></tr>";
            while ($row = $result->fetch_assoc()) {
                echo "<tr>";
                echo "<td>{$row['Field']}</td>";
                echo "<td>{$row['Type']}</td>";
                echo "<td>{$row['Null']}</td>";
                echo "<td>{$row['Key']}</td>";
                echo "</tr>";
            }
            echo "</table>";
        }
        
        // Step 6: Test a simple query
        echo "<br><h2>6. Testing Database Queries</h2>";
        $result = $conn->query("SELECT COUNT(*) as count FROM users");
        if ($result) {
            $row = $result->fetch_assoc();
            echo "✅ Query successful! Found {$row['count']} users in database.<br>";
        } else {
            echo "❌ Query failed: " . $conn->error . "<br>";
        }
        
    } else {
        echo "❌ Could not retrieve table list: " . $conn->error . "<br>";
    }
    
    $conn->close();
}

echo "<br><hr>";
echo "<h2>Next Steps:</h2>";
echo "<ol>";
echo "<li>If connection failed, fix the issue based on the error message above</li>";
echo "<li>If tables are missing, import the SQL file: <code>mysql -u {$config['DB_USER']} -p {$config['DB_NAME']} < database/bright_minds_enhanced.sql</code></li>";
echo "<li>Once everything is green, try signing up/logging in again</li>";
echo "</ol>";

echo "<br><hr>";
echo "<p><strong>Tip:</strong> Save this file as 'diagnose_db.php' in your BrightMinds root directory and access it via your browser.</p>";
?>