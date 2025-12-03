/**
 * Child Dashboard JavaScript
 * Handles profile loading, parent linking, and activity display
 */

const API_BASE = 'api/dashboard.php';
let currentProfile = null;

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
    console.log('=== Dashboard.js loaded ===');

    // Skip dashboard initialization on quiz pages and other non-dashboard pages
    const currentPage = window.location.pathname.split('/').pop();
    const currentPath = window.location.pathname;
    console.log('Current page:', currentPage);

    // Pages that should NOT run dashboard auth checks
    const skipAuthPages = [
        'quiz-take.html',
        'quiz-take-backup.html',
        'games.html',
        'stories.html',
        'achievements.html',
        'story-read.html'
    ];
    
    // Also skip if in games folder
    if (currentPath.includes('/games/') || currentPage.includes('game')) {
        console.log('Skipping dashboard initialization on game page');
        return;
    }
    
    if (skipAuthPages.includes(currentPage)) {
        console.log('Skipping dashboard initialization on:', currentPage);
        return;
    }

    // Only run auth check on actual dashboard page
    if (currentPage !== 'dashboard.php' && currentPage !== 'dashboard.html') {
        console.log('Not on dashboard page, skipping auth check');
        return;
    }

    // Check if we have a session before initializing
    const sessionData = localStorage.getItem('brightMindsSession');
    console.log('Session data exists:', !!sessionData);

    if (!sessionData) {
        console.log('No session found, skipping dashboard initialization');
        return;
    }

    console.log('Initializing dashboard...');
    checkAuth();
    loadProfile();
    loadParentInfo();
    loadRecentActivities();
    loadGoals();
}); 

// Listen for profile update events (triggered when rewards are awarded)
window.addEventListener('profileUpdated', () => {
    // Only refresh if we have a valid session
    const sessionData = localStorage.getItem('brightMindsSession');
    if (!sessionData) return;

    console.log('Profile update event received, refreshing...');
    loadProfile();
    loadRecentActivities();
    loadGoals(); // Also refresh goals
});

// Refresh profile when page becomes visible (user returns from game)
document.addEventListener('visibilitychange', () => {
    // Only refresh if we have a valid session
    const sessionData = localStorage.getItem('brightMindsSession');
    if (!sessionData) return;

    if (!document.hidden && typeof loadProfile === 'function') {
        console.log('Page became visible, refreshing profile...');
        // User returned to page, refresh profile to show updated coins
        setTimeout(() => {
            loadProfile();
            loadRecentActivities();
            loadGoals(); // Reload goals when page becomes visible
        }, 100);
    }
});

// Also refresh when window gets focus (in case visibilitychange doesn't fire)
window.addEventListener('focus', () => {
    // Only refresh if we have a valid session
    const sessionData = localStorage.getItem('brightMindsSession');
    if (!sessionData) return;

    console.log('Window focused, refreshing profile...');
    if (typeof loadProfile === 'function') {
        setTimeout(() => {
            loadProfile();
            loadRecentActivities();
            loadGoals(); // Reload goals when window gets focus
        }, 100);
    }
});

// Refresh when page loads (in case user navigated back via browser back button)
window.addEventListener('pageshow', (event) => {
    // Only refresh if we have a valid session
    const sessionData = localStorage.getItem('brightMindsSession');
    if (!sessionData) return;

    if (event.persisted) {
        console.log('Page loaded from cache, refreshing profile...');
        loadProfile();
        loadRecentActivities();
        loadGoals(); // Reload goals
    }
});

/**
 * Check if user is authenticated
 * Only runs on dashboard.php page - doesn't redirect if already on valid child pages
 */
async function checkAuth() {
    // Only redirect if we're actually on the dashboard page and role is wrong
    const currentPage = window.location.pathname.split('/').pop();
    if (currentPage !== 'dashboard.php' && currentPage !== 'dashboard.html') {
        return; // Don't check/redirect on other pages
    }
    
    // Check localStorage first - if it says child, allow access immediately
    const sessionData = localStorage.getItem('brightMindsSession');
    if (sessionData) {
        try {
            const userData = JSON.parse(sessionData);
            if (userData.role === 'child') {
                // User is a child in localStorage - verify with server in background but don't redirect
                fetch('api/auth.php?action=verify')
                    .then(res => res.json())
                    .then(data => {
                        if (data.success && data.user) {
                            if (data.user.role === 'child') {
                                // Update localStorage silently
                                localStorage.setItem('brightMindsSession', JSON.stringify({
                                    userId: data.user.userId,
                                    username: data.user.username,
                                    displayName: data.user.displayName,
                                    email: data.user.email,
                                    role: data.user.role,
                                    avatar: data.user.avatar,
                                    childID: data.user.childID
                                }));
                            }
                            // Don't redirect even if role changed - let user stay on page
                            // PHP already handled the redirect if needed
                        }
                    })
                    .catch(err => console.log('Background auth check failed:', err));
                return; // Allow access, don't redirect
            }
        } catch (e) {
            // If parse fails, continue to server check
        }
    }
    
    // Only verify with server if localStorage doesn't have valid child session
    try {
        const response = await fetch('api/auth.php?action=verify');
        const data = await response.json();
        
        if (!data.success || !data.user) {
            localStorage.removeItem('brightMindsSession');
            // Only redirect if we're on dashboard
            if (currentPage === 'dashboard.php' || currentPage === 'dashboard.html') {
                window.location.href = 'index.html';
            }
            return;
        }
        
        // Store user data in localStorage regardless of role
        localStorage.setItem('brightMindsSession', JSON.stringify({
            userId: data.user.userId,
            username: data.user.username,
            displayName: data.user.displayName,
            email: data.user.email,
            role: data.user.role,
            avatar: data.user.avatar,
            childID: data.user.childID
        }));
        
        // Only redirect if role is explicitly parent AND we're on child dashboard
        // But don't redirect - let PHP handle it, or let user stay if they have localStorage
        if (data.user.role === 'parent') {
            // Don't redirect - let user stay, PHP already handled the redirect if needed
            return;
        }
        
        // If role is child, allow access
        // No redirect needed
    } catch (error) {
        console.error('Error checking auth:', error);
        // Don't redirect on error - let user continue if they have localStorage session
        // Only redirect if we're on dashboard and no session at all
        const sessionData = localStorage.getItem('brightMindsSession');
        if (!sessionData && (currentPage === 'dashboard.php' || currentPage === 'dashboard.html')) {
            window.location.href = 'index.html';
        }
    }
}

/**
 * Load child profile
 */
async function loadProfile() {
    try {
        // Add cache-busting timestamp to ensure fresh data
        const response = await fetch(`${API_BASE}?action=get-profile&_t=${Date.now()}`);
        const data = await response.json();
        
        console.log('Profile loaded from API:', data);
        
        if (data.success && data.profile) {
            currentProfile = data.profile;
            console.log('Displaying profile with coins:', data.profile.coins);
            displayProfile(data.profile);
        } else {
            console.error('Failed to load profile:', data.message);
        }
    } catch (error) {
        console.error('Error loading profile:', error);
        // Use session data as fallback
        const sessionData = localStorage.getItem('brightMindsSession');
        if (sessionData) {
            const userData = JSON.parse(sessionData);
            document.getElementById('userName').textContent = userData.displayName || 'Explorer';
        }
    }
}

/**
 * Convert avatar string to emoji
 */
function getAvatarEmoji(avatarString) {
    const avatarMap = {
        'owl': '🦉',
        'fox': '🦊',
        'rabbit': '🐰',
        'bear': '🐻',
        'cat': '🐱',
        'dog': '🐶'
    };
    return avatarMap[avatarString?.toLowerCase()] || '🦉';
}

/**
 * Display profile data
 */
function displayProfile(profile) {
    const userNameEl = document.getElementById('userName');
    const userAvatarEl = document.getElementById('userAvatar');
    const xpEl = document.getElementById('xpValue');
    const levelEl = document.getElementById('levelValue');
    const coinsEl = document.getElementById('coinsValue');
    const streakEl = document.getElementById('streakValue');
    
    console.log('Updating dashboard display. Coins:', profile.coins, 'XP:', profile.total_xp);
    
    if (userNameEl) userNameEl.textContent = profile.display_name || 'Explorer';
    if (userAvatarEl) {
        // Convert avatar string to emoji
        const avatarEmoji = getAvatarEmoji(profile.avatar);
        userAvatarEl.textContent = avatarEmoji;
    }
    if (xpEl) {
        xpEl.textContent = profile.total_xp || 0;
        console.log('XP element updated to:', xpEl.textContent);
    }
    if (levelEl) {
        levelEl.textContent = profile.current_level || 1;
        console.log('Level element updated to:', levelEl.textContent);
    }
    if (coinsEl) {
        const coinsValue = parseInt(profile.coins) || 0;
        coinsEl.textContent = coinsValue;
        console.log('Coins element updated to:', coinsEl.textContent, 'from profile.coins:', profile.coins);
    } else {
        console.error('coinsValue element not found in DOM!');
    }
    if (streakEl) streakEl.textContent = profile.streak_days || 0;
}

/**
 * Load parent information
 */
async function loadParentInfo() {
    try {
        const response = await fetch(`${API_BASE}?action=get-parent-info`);
        const data = await response.json();
        
        if (data.success) {
            if (data.hasParent && data.parent) {
                showLinkedView(data.parent);
            } else {
                showNotLinkedView();
            }
        }
    } catch (error) {
        console.error('Error loading parent info:', error);
        showNotLinkedView();
    }
}

/**
 * Show "not linked" view
 */
function showNotLinkedView() {
    const notLinkedView = document.getElementById('notLinkedView');
    const linkedView = document.getElementById('linkedView');
    
    if (notLinkedView) {
        notLinkedView.classList.remove('hidden');
    }
    if (linkedView) {
        linkedView.classList.add('hidden');
    }
}

/**
 * Show "linked" view with parent info
 */
function showLinkedView(parent) {
    const notLinkedView = document.getElementById('notLinkedView');
    const linkedView = document.getElementById('linkedView');
    const parentUsernameEl = document.getElementById('parentUsername');
    const linkedDateEl = document.getElementById('linkedDate');
    
    if (notLinkedView) {
        notLinkedView.classList.add('hidden');
    }
    if (linkedView) {
        linkedView.classList.remove('hidden');
    }
    
    if (parentUsernameEl) {
        parentUsernameEl.textContent = parent.username || parent.email || 'Parent';
    }
    
    if (linkedDateEl && parent.linkedDate) {
        const date = new Date(parent.linkedDate);
        linkedDateEl.textContent = date.toLocaleDateString();
    }
}

/**
 * Link to parent account
 */
async function linkToParent() {
    const inviteCodeInput = document.getElementById('parentInviteCode');
    const inviteCode = inviteCodeInput.value.trim().toUpperCase();
    
    if (!inviteCode) {
        showToast('Please enter a parent code', 'error');
        return;
    }
    
    // Validate format (PAR-XXXXX - 5 alphanumeric characters)
    if (!inviteCode.match(/^PAR-[A-Z0-9]{5}$/)) {
        showToast('Invalid code format. Use PAR-XXXXX (e.g., PAR-A7B3K)', 'error');
        return;
    }
    
    try {
        // First verify the code
        const verifyResponse = await fetch(`${API_BASE}?action=verify-invite-code&code=${inviteCode}`);
        const verifyData = await verifyResponse.json();
        
        if (!verifyData.success) {
            showToast(verifyData.message || 'Invalid or expired code', 'error');
            return;
        }
        
        // Ask for confirmation
        const parentInfo = verifyData.parentInfo;
        const confirmMsg = `Link your account to ${parentInfo.username}?\n\nThey will be able to see your progress and activities.`;
        
        if (!confirm(confirmMsg)) {
            return;
        }
        
        // Link to parent - send code in URL parameter
        const linkResponse = await fetch(`${API_BASE}?action=link-to-parent&code=${encodeURIComponent(inviteCode)}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const linkData = await linkResponse.json();
        console.log('Link to parent response:', linkData);
        
        if (linkData.success) {
            showToast('Successfully linked to parent account! 🎉', 'success');
            inviteCodeInput.value = '';

            // Reload the page to show updated parent link status
            setTimeout(() => {
                window.location.reload();
            }, 1500);
        } else {
            showToast(linkData.message || 'Failed to link account', 'error');
        }
    } catch (error) {
        console.error('Error linking to parent:', error);
        showToast('An error occurred. Please try again.', 'error');
    }
}

// Unlink functionality removed - only parent can unlink children

/**
 * Load recent activities
 */
async function loadRecentActivities() {
    const container = document.querySelector('.activity-items');
    if (!container) return;
    
    try {
        const response = await fetch(`${API_BASE}?action=get-recent-activities&limit=5`);
        const data = await response.json();
        
        if (data.success && data.activities && data.activities.length > 0) {
            displayActivities(data.activities);
        } else {
            container.innerHTML = `
                <div class="empty-state">
                    <p>No activities yet. Start your learning journey!</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading activities:', error);
        container.innerHTML = `
            <div class="empty-state">
                <p>Unable to load activities</p>
            </div>
        `;
    }
}

/**
 * Display activities
 */
function displayActivities(activities) {
    const container = document.querySelector('.activity-items');
    if (!container) return;
    
    container.innerHTML = activities.map(activity => {
        const activityIcon = getActivityIcon(activity.activity_type);
        const date = new Date(activity.start_time);
        const timeAgo = formatTimeAgo(date);
        
        return `
            <div class="activity-item">
                <div class="activity-icon">${activityIcon}</div>
                <div class="activity-info">
                    <div class="activity-title">${activity.activity_title || activity.activity_type}</div>
                    <div class="activity-meta">
                        <span>⚡ ${activity.xp_earned || 0} XP</span>
                        <span>🪙 ${activity.coins_earned || 0} coins</span>
                        <span>${timeAgo}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Get activity icon based on type
 */
function getActivityIcon(type) {
    const icons = {
        'game': '🎮',
        'quiz': '📝',
        'story': '📖',
        'achievement': '🏆'
    };
    return icons[type] || '📚';
}

/**
 * Format time ago
 */
function formatTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    const intervals = {
        year: 31536000,
        month: 2592000,
        week: 604800,
        day: 86400,
        hour: 3600,
        minute: 60
    };
    
    for (const [unit, secondsInUnit] of Object.entries(intervals)) {
        const interval = Math.floor(seconds / secondsInUnit);
        if (interval >= 1) {
            return `${interval} ${unit}${interval === 1 ? '' : 's'} ago`;
        }
    }
    
    return 'just now';
}

/**
 * Logout
 */
async function logout() {
    const confirmed = confirm('Are you sure you want to logout?');
    if (confirmed) {
        try {
            // Call logout API to destroy server session
            await fetch('api/auth.php?action=logout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
        } catch (error) {
            console.error('Logout API error:', error);
        }

        // Remove local session data
        localStorage.removeItem('brightMindsSession');

        showToast('Logged out successfully', 'success');

        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    }
}

/**
 * Show toast notification
 */
function showToast(message, type = 'success') {
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        toast.className = 'toast hidden';
        toast.innerHTML = `
            <span class="toast-icon">✔</span>
            <span class="toast-message"></span>
        `;
        document.body.appendChild(toast);
    }
    
    const toastMessage = toast.querySelector('.toast-message');
    if (toastMessage) {
        toastMessage.textContent = message;
    }
    
    toast.className = 'toast';
    if (type === 'error') {
        toast.classList.add('toast-error');
    } else if (type === 'warning') {
        toast.classList.add('toast-warning');
    }
    
    toast.classList.remove('hidden');
    
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// Allow Enter key to submit parent code
document.addEventListener('DOMContentLoaded', () => {
    const parentCodeInput = document.getElementById('parentInviteCode');
    if (parentCodeInput) {
        parentCodeInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                linkToParent();
            }
        });
    }
});

/**
 * Start a game session (called when game begins)
 * @param {number} gameId - The game ID (1-5)
 * @returns {Promise<number>} - Session ID
 */
async function startGameSession(gameId) {
    try {
        const response = await fetch('api/games.php?action=start', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ gameId: gameId })
        });
        
        const data = await response.json();
        if (data.success) {
            return data.sessionId;
        }
        console.error('Failed to start game session:', data.message);
        return null;
    } catch (error) {
        console.error('Error starting game session:', error);
        return null;
    }
}

/**
 * Award XP and coins for game completion
 * This function saves the game session and awards rewards properly
 * @param {number} xpAmount - XP to award
 * @param {number} coinAmount - Coins to award
 * @param {number} gameId - Game ID (1-5) - Required
 * @param {number} sessionId - Session ID (if game session was started)
 * @param {number} score - Final score (0-100)
 * @param {boolean} completed - Whether game was completed
 */


// async function awardXP(xpAmount, coinAmount, gameId = null, sessionId = null, score = 0, completed = true) {
//     try {
//         // Parse gameId if it's provided
//         if (gameId !== null && gameId !== undefined) {
//             gameId = parseInt(gameId);
//         }
        
//         console.log('awardXP called with:', { xpAmount, coinAmount, gameId, sessionId, score });
//         console.log('gameId type:', typeof gameId, 'value:', gameId);
        
//         // Determine game ID from URL if not provided or invalid
//         if (!gameId || isNaN(gameId)) {
//             // Try multiple URL patterns
//             const pathname = window.location.pathname;
//             const href = window.location.href;
//             console.log('Trying to detect game ID from pathname:', pathname);
//             console.log('Trying to detect game ID from href:', href);
            
//             // Pattern 1: /games/game1.html or games/game1.html
//             // let gameMatch = pathname.match(/(?:games\/|games\\/)game(\d+)\.html/i);
//             let gameMatch = pathname.match(/(?:games\/|games\\)game(\d+)\.html/i);

//             if (!gameMatch) {
//                 // Pattern 2: /game1.html
//                 gameMatch = pathname.match(/game(\d+)\.html/i);
//             }
//             if (!gameMatch) {
//                 // Pattern 3: From href
//                 gameMatch = href.match(/game(\d+)\.html/i);
//             }
            
//             if (gameMatch) {
//                 gameId = parseInt(gameMatch[1]);
//                 console.log('Auto-detected game ID from URL:', gameId);
//             }
//         }
        
//         // Validate game ID
//         if (!gameId || isNaN(gameId) || gameId < 1 || gameId > 10) {
//             console.error('Invalid or missing game ID:', gameId);
//             console.error('Current URL:', window.location.href);
//             console.error('Current pathname:', window.location.pathname);
//             alert('Error: Game ID not found. Please contact support if this continues. URL: ' + window.location.href);
//             return;
//         }
        
//         if (!xpAmount && !coinAmount) {
//             console.warn('No rewards to award');
//             return;
//         }
        
//         // If we have a session ID, use the proper API endpoint with custom rewards
//         if (sessionId) {
//             console.log('Using session endpoint with sessionId:', sessionId);
//             const response = await fetch('api/games.php?action=end', {
//                 method: 'POST',
//                 headers: {
//                     'Content-Type': 'application/json'
//                 },
//                 body: JSON.stringify({
//                     sessionId: sessionId,
//                     score: score,
//                     completed: completed,
//                     xpEarned: xpAmount,
//                     coinsEarned: coinAmount
//                 })
//             });
            
//             const data = await response.json();
//             console.log('Session endpoint response:', data);
            
//             if (data.success) {
//                 // Update local storage with new stats
//                 updateLocalStats(data.stats);
//                 console.log('Updated stats:', data.stats);
                
//                 // Refresh dashboard if on dashboard page
//                 if (typeof loadProfile === 'function') {
//                     loadProfile();
//                 }
                
//                 return data;
//             } else {
//                 console.error('Session endpoint failed:', data.message);
//             }
//         }
        
//         // Use the simpler award endpoint for games without sessions
//         const requestBody = {
//             gameId: parseInt(gameId), // Ensure it's an integer
//             xpEarned: parseInt(xpAmount) || 0,
//             coinsEarned: parseInt(coinAmount) || 0,
//             score: parseFloat(score) || (xpAmount > 0 ? 100 : 0),
//             completed: completed !== false
//         };
        
//         console.log('Using award endpoint with gameId:', gameId);
//         console.log('Request body being sent:', requestBody);
        
//         const response = await fetch('api/games.php?action=award', {
//             method: 'POST',
//             headers: {
//                 'Content-Type': 'application/json'
//             },
//             body: JSON.stringify(requestBody)
//         });
        
//         const data = await response.json();
//         console.log('Award endpoint response:', data);
        
//         if (data.success) {
//             // Update local storage with new stats
//             updateLocalStats(data.stats);
//             console.log('Successfully awarded rewards. Updated stats:', data.stats);
            
//             // Refresh dashboard if on dashboard page
//             if (typeof loadProfile === 'function') {
//                 loadProfile();
//             }
            
//             return data;
//         } else {
//             console.error('Failed to award XP:', data.message);
//             alert('Failed to save rewards: ' + (data.message || 'Unknown error'));
//         }
//     } catch (error) {
//         console.error('Error awarding XP:', error);
//         alert('Error saving rewards. Please check console for details.');
//     }
// }


async function awardXP(xp, coins = 0) {
    console.log('=== awardXP called ===');
    console.log('XP:', xp, 'Coins:', coins);

    const sessionData = localStorage.getItem('brightMindsSession');
    if (!sessionData) {
        console.error('No session data found!');
        showToast('Session expired. Please log in again.', 'error');
        return;
    }

    let userData;
    try {
        userData = JSON.parse(sessionData);
        console.log('Current user data:', userData);
    } catch (e) {
        console.error('Failed to parse session data:', e);
        showToast('Invalid session. Please log in again.', 'error');
        return;
    }

    const oldLevel = userData.level || 1;

    try {
        // Detect game ID from URL
        let gameId = null;
        const pathname = window.location.pathname;
        console.log('Current pathname:', pathname);
        const gameMatch = pathname.match(/game(\d+)\.html/i);
        if (gameMatch) {
            gameId = parseInt(gameMatch[1]);
            console.log('Detected game ID:', gameId);
        }

        if (!gameId) {
            console.error('Could not detect game ID from URL:', pathname);
            showToast('Error: Could not save rewards. Please try again.', 'error');
            return;
        }

        // Determine API path based on current location
        // If we're in /games/ folder, use ../api/, otherwise use api/
        const apiPath = window.location.pathname.includes('/games/') ? '../api/games.php' : 'api/games.php';
        console.log('Using API path:', apiPath);

        // Send rewards to backend API
        const response = await fetch(`${apiPath}?action=award`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                gameId: gameId,
                xpEarned: parseInt(xp) || 0,
                coinsEarned: parseInt(coins) || 0,
                score: 100,
                completed: true
            })
        });

        // Check if response is ok
        if (!response.ok) {
            const errorText = await response.text();
            console.error('HTTP Error:', response.status, errorText);
            showToast(`Server error: ${response.status}`, 'error');
            return;
        }

        const data = await response.json();
        console.log('=== Award API response ===');
        console.log('Full response:', data);
        console.log('Success:', data.success);
        console.log('Stats:', data.stats);

        if (!data.success) {
            console.error('Failed to award rewards:', data.message);
            showToast('Failed to save rewards: ' + (data.message || 'Unknown error'), 'error');
            return;
        }

        console.log('API call successful!');

        // Update localStorage with server response
        if (data.stats) {
            console.log('Updating localStorage with server stats...');
            console.log('Before - coins:', userData.coins, 'xp:', userData.xp);
            userData.xp = data.stats.total_xp;
            userData.level = data.stats.current_level;
            userData.coins = data.stats.coins;
            userData.streak = data.stats.streak_days;
            localStorage.setItem('brightMindsSession', JSON.stringify(userData));
            console.log('After - coins:', userData.coins, 'xp:', userData.xp);
        } else {
            console.warn('No stats in response, using fallback...');
            // Fallback: update locally
            userData.xp = (userData.xp || 0) + xp;
            userData.coins = (userData.coins || 0) + coins;
            const newLevel = Math.floor(userData.xp / 100) + 1;
            userData.level = newLevel;
            localStorage.setItem('brightMindsSession', JSON.stringify(userData));
        }

        const newLevel = userData.level;
        const leveledUp = newLevel > oldLevel;

        // Update UI immediately
        if (typeof updateStats === 'function') {
            updateStats(userData);
        }

        // Dispatch custom event to notify dashboard to refresh
        window.dispatchEvent(new CustomEvent('profileUpdated', {
            detail: { stats: data.stats }
        }));

        // Show celebration animations
        if (window.Celebrations) {
            // Show confetti and success effects
            Celebrations.showSuccess('Great Job!', xp, coins);

            // Show level up modal if leveled up
            if (leveledUp) {
                setTimeout(() => {
                    Celebrations.showLevelUp(newLevel);
                }, 1500);
            }
        } else {
            // Fallback to toast notifications
            if (leveledUp) {
                showToast(`Level Up! You're now Level ${newLevel}!`, 'success');
                setTimeout(() => {
                    showToast(`+${xp} XP, +${coins} Coins earned!`, 'success');
                }, 2000);
            } else {
                showToast(`+${xp} XP, +${coins} Coins earned!`, 'success');
            }
        }

        // Dispatch custom event to notify dashboard to refresh
        window.dispatchEvent(new CustomEvent('profileUpdated', {
            detail: { stats: data.stats }
        }));

        // Refresh profile to show updated stats
        setTimeout(() => {
            if (typeof loadProfile === 'function') {
                loadProfile();
            }
        }, 500);

        return data;

    } catch (error) {
        console.error('Error awarding XP:', error);
        showToast('Error saving rewards. Please check console for details.', 'error');
    }
}


/**
 * Update stats display in UI
 */
function updateStats(userData) {
    console.log('updateStats called with:', userData);
    if (document.getElementById('xpValue')) {
        const xpValue = userData.total_xp || userData.xp || 0;
        document.getElementById('xpValue').textContent = xpValue;
        console.log('Updated XP display to:', xpValue);
    }
    if (document.getElementById('levelValue')) {
        const levelValue = userData.current_level || userData.level || 1;
        document.getElementById('levelValue').textContent = levelValue;
        console.log('Updated level display to:', levelValue);
    }
    if (document.getElementById('coinsValue')) {
        const coinsValue = userData.coins || 0;
        document.getElementById('coinsValue').textContent = coinsValue;
        console.log('Updated coins display to:', coinsValue);
    }
    if (document.getElementById('streakValue')) {
        const streakValue = userData.streak_days || userData.streak || 0;
        document.getElementById('streakValue').textContent = streakValue;
        console.log('Updated streak display to:', streakValue);
    }
}

/**
 * Update local storage stats
 */
function updateLocalStats(stats) {
    try {
        const sessionData = localStorage.getItem('brightMindsSession');
        if (sessionData) {
            const userData = JSON.parse(sessionData);
            if (stats) {
                userData.xp = stats.total_xp || userData.xp || 0;
                userData.level = stats.current_level || userData.level || 1;
                userData.coins = stats.coins || userData.coins || 0;
                userData.streak = stats.streak_days || userData.streak || 0;
                localStorage.setItem('brightMindsSession', JSON.stringify(userData));
            }
        }
    } catch (error) {
        console.error('Error updating local stats:', error);
    }
}

/**
 * Load goals for child dashboard
 */
async function loadGoals() {
    const goalsSection = document.getElementById('goalsSection');
    const goalsList = document.getElementById('goalsList');
    
    if (!goalsSection || !goalsList) {
        return; // Goals section doesn't exist on this page
    }
    
    try {
        const response = await fetch(`${API_BASE}?action=get-goals&_t=${Date.now()}`);
        const data = await response.json();
        
        console.log('Goals API response:', data);
        
        if (!data.success) {
            console.error('Goals API error:', data.message);
            goalsList.innerHTML = `
                <div style="text-align: center; padding: 20px; opacity: 0.9;">
                    <p>Error loading goals. Please try again.</p>
                </div>
            `;
            return;
        }
        
        if (!data.goals || data.goals.length === 0) {
            goalsList.innerHTML = `
                <div style="text-align: center; padding: 20px; opacity: 0.9;">
                    <p>No goals set for today. Keep learning! 🌟</p>
                </div>
            `;
            return;
        }
        
        // Filter to show only active goals
        const activeGoals = data.goals.filter(goal => {
            const endDate = new Date(goal.end_date);
            return !goal.is_completed && endDate >= new Date();
        });
        
        if (activeGoals.length === 0) {
            goalsList.innerHTML = `
                <div style="text-align: center; padding: 20px; opacity: 0.9;">
                    <p>No active goals. Great job! 🎉</p>
                </div>
            `;
            return;
        }
        
        goalsList.innerHTML = activeGoals.map(goal => {
            const progress = goal.current_progress || 0;
            const target = goal.target_value;
            const percent = Math.min(100, Math.round((progress / target) * 100));
            const endDate = new Date(goal.end_date);
            const daysLeft = Math.ceil((endDate - new Date()) / (1000 * 60 * 60 * 24));
            
            return `
                <div style="background: rgba(255,255,255,0.15); padding: 15px; margin: 10px 0; border-radius: 10px; backdrop-filter: blur(10px);">
                    <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
                        <div style="flex: 1;">
                            <div style="font-weight: bold; font-size: 1.1rem; margin-bottom: 5px;">
                                ${goal.goal_description}
                            </div>
                            <div style="opacity: 0.9; font-size: 0.9rem;">
                                ${goal.goal_type.replace('_', ' ')} • Target: ${target}
                            </div>
                        </div>
                    </div>
                    <div style="margin-top: 10px;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 5px; opacity: 0.9;">
                            <span style="font-size: 0.9rem;">Progress: ${progress} / ${target}</span>
                            <span style="font-size: 0.9rem; font-weight: bold;">${percent}%</span>
                        </div>
                        <div style="background: rgba(255,255,255,0.3); border-radius: 10px; height: 20px; overflow: hidden;">
                            <div style="background: white; height: 100%; width: ${percent}%; transition: width 0.3s; border-radius: 10px;"></div>
                        </div>
                        <div style="opacity: 0.8; font-size: 0.8rem; margin-top: 5px;">
                            ${daysLeft > 0 ? `${daysLeft} days left` : daysLeft === 0 ? 'Ends today!' : 'Expired'}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading goals:', error);
        goalsList.innerHTML = `
            <div style="text-align: center; padding: 20px; opacity: 0.9;">
                <p>Unable to load goals</p>
            </div>
        `;
    }
}