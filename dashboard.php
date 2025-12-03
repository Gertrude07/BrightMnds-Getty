<?php
/**
 * Bright Minds - Child Dashboard
 * Protected page - requires authentication
 */

require_once 'includes/config.php';

// Check if user is logged in
if (!isLoggedIn()) {
    header('Location: index.html');
    exit;
}

// Verify user is a child - but be less aggressive about redirects
$db = getDB();

// Check if user is logged in first
if (!isLoggedIn()) {
    header('Location: index.html');
    exit;
}

$userId = getCurrentUserId();

if (!$userId) {
    // No user ID in session - redirect to login
    header('Location: index.html');
    exit;
}

$user = $db->selectOne("SELECT role FROM users WHERE userID = ?", [$userId]);

// Only redirect if we have a valid user record AND role is definitely wrong
// Don't redirect if user is null - let JavaScript handle it
if ($user && isset($user['role'])) {
    // Only redirect if role is explicitly parent - don't redirect for any other case
    if ($user['role'] === 'parent') {
        header('Location: parent-dashboard.php');
        exit;
    }
    // For any other role (including null or unexpected), allow page to load
    // JavaScript will handle the final auth check
}
// If user is null or role is not set, allow page to load - JavaScript will handle final auth check

// Get child data for initial page load
$childId = getCurrentChildId();
$childData = null;
if ($childId) {
    $childData = $db->selectOne(
        "SELECT c.*, u.username, u.email 
         FROM children c
         JOIN users u ON c.userID = u.userID 
         WHERE c.childID = ?",
        [$childId]
    );
}
 

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard - Bright Minds</title>
    <link rel="stylesheet" href="css/main.css">
    <link rel="stylesheet" href="css/dashboard.css">
    <link rel="stylesheet" href="css/celebrations.css">
    <style>
        /* Parent Link Section Styles */
        .parent-link-section {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            /* background: blueviolet; */
            padding: 20px;
            border-radius: 15px;
            margin: 20px 0;
            color: white;
            box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
        }
        
        .parent-link-section h3 {
            margin: 0 0 10px 0;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        
        .parent-link-section p {
            margin: 5px 0 15px 0;
            opacity: 0.95;
        }
        
        .parent-link-input {
            width: 100%;
            padding: 12px;
            border: 2px solid rgba(255,255,255,0.3);
            border-radius: 10px;
            font-size: 1rem;
            margin-bottom: 10px;
            background: rgba(255,255,255,0.1);
            color: white;
            text-transform: uppercase;
        }
        
        .parent-link-input::placeholder {
            color: rgba(255,255,255,0.6);
        }
        
        .parent-link-input:focus {
            outline: none;
            border-color: rgba(255,255,255,0.6);
            background: rgba(255,255,255,0.15);
        }
        
        .parent-info {
            background: rgba(255,255,255,0.1);
            padding: 15px;
            border-radius: 10px;
            margin: 10px 0;
        }
        
        .parent-info p {
            margin: 8px 0;
            display: flex;
            justify-content: space-between;
        }
        
        .btn-unlink {
            background: rgba(255,255,255,0.2);
            color: white;
            border: 2px solid rgba(255,255,255,0.3);
            padding: 10px 20px;
            border-radius: 10px;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .btn-unlink:hover {
            background: rgba(255,255,255,0.3);
            border-color: rgba(255,255,255,0.5);
        }
        
        .hidden {
            display: none !important;
        }
    </style>
</head>
<body>
    <div class="animated-bg"></div>
    
    <div class="dashboard">
        <!-- Header -->
        <div class="dashboard-header">
            <div class="user-profile">
                <div class="user-avatar" id="userAvatar"><?php 
                    // Convert avatar string to emoji
                    $avatarMap = ['owl' => '🦉', 'fox' => '🦊', 'rabbit' => '🐰', 'bear' => '🐻', 'cat' => '🐱', 'dog' => '🐶'];
                    $avatar = $childData['avatar'] ?? 'owl';
                    echo htmlspecialchars($avatarMap[$avatar] ?? '🦉'); 
                ?></div>
                <div>
                    <h1>Welcome back, <span id="userName"><?php echo htmlspecialchars($childData['display_name'] ?? 'Explorer'); ?></span>! 👋</h1>
                    <p>Ready for another adventure?</p>
                </div>
            </div>
            
            <div class="user-stats">
                <div class="stat-card">
                    <div class="stat-icon">⚡</div>
                    <div class="stat-value" id="xpValue"><?php echo $childData['total_xp'] ?? 0; ?></div>
                    <div class="stat-label">Total XP</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">🎯</div>
                    <div class="stat-value" id="levelValue"><?php echo $childData['current_level'] ?? 1; ?></div>
                    <div class="stat-label">Level</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">🪙</div>
                    <div class="stat-value" id="coinsValue"><?php echo $childData['coins'] ?? 0; ?></div>
                    <div class="stat-label">Coins</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">🔥</div>
                    <div class="stat-value" id="streakValue"><?php echo $childData['streak_days'] ?? 0; ?></div>
                    <div class="stat-label">Day Streak</div>
                </div>
            </div>
        </div>
        
        <!-- Parent Linking Section -->
        <div class="parent-link-section" id="parentLinkSection">
            <!-- Not Linked View -->
            <div id="notLinkedView" <?php echo isParentLinked($childId) ? 'class="hidden"' : ''; ?>>
                <h3>🔗 Link to Parent Account</h3>
                <p>Connect with your parent so they can track your amazing progress!</p>
                <input 
                    type="text" 
                    id="parentInviteCode"
                    class="parent-link-input"
                    placeholder="Enter parent code (e.g., PAR-A7B3K)" 
                    maxlength="12">
                <button onclick="linkToParent()" class="btn btn-primary" style="width: 100%;">
                    🚀 Link My Account
                </button>
            </div>
            
            <!-- Linked View -->
            <div id="linkedView" <?php echo !isParentLinked($childId) ? 'class="hidden"' : ''; ?>>
                <h3>✅ Connected to Parent</h3>
                <div class="parent-info">
                    <p>
                        <strong>Parent:</strong> 
                        <span id="parentUsername">Loading...</span>
                    </p>
                    <p>
                        <strong>Linked since:</strong> 
                        <span id="linkedDate">Loading...</span>
                    </p>
                </div>
                <p style="margin-top: 15px; opacity: 0.9; font-size: 0.9rem;">
                    Your parent can manage this connection from their dashboard.
                </p>
            </div>
        
        <!-- Goals Section -->
        <div id="goalsSection" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 15px; margin: 20px 0; color: white;">
            <h3 style="margin: 0 0 15px 0; display: flex; align-items: center; gap: 10px;">🎯 Your Goals</h3>
            <div id="goalsList">
                <div style="text-align: center; padding: 20px; opacity: 0.9;">Loading goals...</div>
            </div>
        </div>
        
        <!-- Activities -->
        <h2 style="color: var(--primary-blue); margin: 20px 0; font-size: 2rem;">Choose Your Activity</h2>
        <div class="activities-grid">
            <div class="activity-card" onclick="location.href='games.html'">
                <div class="activity-icon">🎮</div>
                <h3>Play Games</h3>
                <p>Fun and educational games</p>
            </div>
            
            <div class="activity-card" onclick="location.href='quiz.html'">
                <div class="activity-icon">📝</div>
                <h3>Take a Quiz</h3>
                <p>Test your knowledge</p>
            </div>
            
            <div class="activity-card" onclick="location.href='stories.html'">
                <div class="activity-icon">📖</div>
                <h3>Read Stories</h3>
                <p>Amazing tales and lessons</p>
            </div>
            
            <div class="activity-card" onclick="location.href='achievements.html'">
                <div class="activity-icon">🏆</div>
                <h3>Achievements</h3>
                <p>View your badges</p>
            </div>
        </div>
        
        <!-- Logout Button -->
        <button class="btn btn-secondary" onclick="logout()" style="margin-top: 30px;">
            <span class="btn-icon">🚪</span>
            Logout
        </button>
    </div>

    <!-- Toast Notification -->
    <div class="toast hidden" id="toast">
        <span class="toast-icon">✔</span>
        <span class="toast-message"></span>
    </div>

    <script src="js/celebrations.js"></script>
    <script src="js/dashboard.js"></script>
</body>
</html>