const firebaseConfig = {
    apiKey: "AIzaSyCC9K5BoP2b8F2DhLmyeOq9Kv0uLpjTlAA",
    authDomain: "bakers-companion-79623.firebaseapp.com",
    projectId: "bakers-companion-79623",
    storageBucket: "bakers-companion-79623.firebasestorage.app",
    messagingSenderId: "349774605911",
    appId: "1:349774605911:web:236a32ece1457c008b3d12",
    measurementId: "G-RRDYJN2M35"
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

// Export to global window so our Vanilla JS app can use it easily
window.firebaseAuth = auth;
window.firebaseDb = db;

// --- Auth UI Logic ---
document.addEventListener('DOMContentLoaded', () => {
    const authScreen = document.getElementById('auth-screen');
    const appContainer = document.getElementById('app');
    const loginBtn = document.getElementById('auth-login-btn');
    const signupBtn = document.getElementById('auth-signup-btn');
    const emailInput = document.getElementById('auth-email');
    const passInput = document.getElementById('auth-password');
    const errorDiv = document.getElementById('auth-error');

    function showError(msg) {
        errorDiv.textContent = msg;
        errorDiv.style.display = 'block';
    }

    loginBtn.addEventListener('click', async () => {
        errorDiv.style.display = 'none';
        try {
            await auth.signInWithEmailAndPassword(emailInput.value, passInput.value);
        } catch (error) {
            showError("Login failed: " + error.message);
        }
    });

    signupBtn.addEventListener('click', async () => {
        errorDiv.style.display = 'none';
        try {
            await auth.createUserWithEmailAndPassword(emailInput.value, passInput.value);
        } catch (error) {
            showError("Signup failed: " + error.message);
        }
    });

    // Listen to login state
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            // User is signed in
            window.currentUser = user;
            authScreen.style.display = 'none';
            appContainer.style.display = 'block';
            
            // Update settings UI email
            const emailDisplay = document.getElementById('settings-account-email');
            if (emailDisplay) emailDisplay.textContent = `Logged in as: ${user.email}`;
            
            // Trigger storage sync
            if (window.AppStorage && window.AppStorage.syncFromCloud) {
                await window.AppStorage.syncFromCloud();
                
                // Re-render app
                if (window.appRouter) {
                    document.getElementById('main-content').innerHTML = '';
                    window.appRouter(document.querySelector('.nav-btn.active')?.dataset.view || 'pantry');
                }
            }
        } else {
            // User is signed out
            window.currentUser = null;
            authScreen.style.display = 'flex';
            appContainer.style.display = 'none';
            document.getElementById('settings-modal').style.display = 'none'; // hide settings if open
        }
    });

    // Handle Logout
    const logoutBtn = document.getElementById('auth-logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                await auth.signOut();
            } catch (error) {
                console.error("Sign out error", error);
            }
        });
    }
});
