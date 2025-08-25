// Configuração do Firebase (substitua com suas próprias configurações)
const firebaseConfig = {
  apiKey: "AIzaSyAHX27a3TMcRFUcFux5sKZRF6z46xqKiTI",
  authDomain: "lumina-7a310.firebaseapp.com",
  databaseURL: "https://lumina-7a310-default-rtdb.firebaseio.com",
  projectId: "lumina-7a310",
  storageBucket: "lumina-7a310.firebasestorage.app",
  messagingSenderId: "410558436005",
  appId: "1:410558436005:web:fd3cc807162655b8b8734c"
};

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();

// Elementos DOM
const loginForm = document.getElementById('login-form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const googleLoginBtn = document.getElementById('google-login');
const notification = document.getElementById('notification');
const notificationText = document.getElementById('notification-text');

// Mostrar notificação
function showNotification(message, isError = false) {
    notificationText.textContent = message;
    
    if (isError) {
        notification.style.borderLeftColor = '#ff4757';
    } else {
        notification.style.borderLeftColor = '#a100ff';
    }
    
    notification.classList.add('show');
    
    setTimeout(() => {
        notification.classList.remove('show');
    }, 5000);
}

// Login com email e senha
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const email = emailInput.value;
    const password = passwordInput.value;
    
    auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            // Login bem-sucedido
            const user = userCredential.user;
            showNotification(`Bem-vindo(a) de volta, ${user.email}!`);
            
            // Redirecionar para chat.html após login bem-sucedido
            setTimeout(() => {
                window.location.href = 'chat.html';
            }, 1500);
        })
        .catch((error) => {
            // Tratar erros de login
            const errorCode = error.code;
            let errorMessage = 'Erro ao fazer login. Tente novamente.';
            
            if (errorCode === 'auth/user-not-found') {
                errorMessage = 'Usuário não encontrado.';
            } else if (errorCode === 'auth/wrong-password') {
                errorMessage = 'Senha incorreta.';
            } else if (errorCode === 'auth/invalid-email') {
                errorMessage = 'E-mail inválido.';
            }
            
            showNotification(errorMessage, true);
        });
});

// Login com Google
googleLoginBtn.addEventListener('click', () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    
    auth.signInWithPopup(provider)
        .then((result) => {
            // Login com Google bem-sucedido
            const user = result.user;
            showNotification(`Bem-vindo(a), ${user.displayName}!`);
            
            // Redirecionar para chat.html após login bem-sucedido
            setTimeout(() => {
                window.location.href = 'chat.html';
            }, 1500);
        })
        .catch((error) => {
            // Tratar erros de login com Google
            console.error('Erro no login com Google:', error);
            showNotification('Erro ao fazer login com Google. Tente novamente.', true);
        });
});

// Verificar estado de autenticação
auth.onAuthStateChanged((user) => {
    if (user) {
        // Usuário já está logado, redirecionar para chat.html
        window.location.href = 'chat.html';
    }
});

// Efeitos visuais para os inputs
const inputs = document.querySelectorAll('input');
inputs.forEach(input => {
    input.addEventListener('focus', () => {
        input.parentElement.classList.add('focused');
    });
    
    input.addEventListener('blur', () => {
        input.parentElement.classList.remove('focused');
    });
});
