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
const db = firebase.firestore();

// Estado da aplicação
let currentUser = null;
let currentChat = null;
let friends = [];
let chats = [];
let groups = [];
let onlineUsers = [];
let usernameChanges = 7;
let lastUsernameChange = null;
let typingTimeout = null;
let unsubscribeFunctions = [];

// Elementos DOM
const messagesContainer = document.getElementById('messages-container');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const sidebarToggle = document.getElementById('sidebar-toggle');
const profilePanel = document.getElementById('profile-panel');
const closeProfilePanel = document.getElementById('close-profile-panel');
const editUsernameBtn = document.getElementById('edit-username-btn');
const usernameEdit = document.getElementById('username-edit');
const usernameInput = document.getElementById('username-input');
const saveUsernameBtn = document.getElementById('save-username-btn');
const cancelUsernameBtn = document.getElementById('cancel-username-btn');
const logoutBtn = document.getElementById('logout-btn');
const createGroupBtn = document.getElementById('create-group-btn');
const createGroupModal = document.getElementById('create-group-modal');
const closeGroupModal = document.getElementById('close-group-modal');
const cancelGroupBtn = document.getElementById('cancel-group-btn');
const createGroupConfirmBtn = document.getElementById('create-group-confirm-btn');
const friendsSelector = document.getElementById('friends-selector');
const addFriendBtn = document.getElementById('add-friend-btn');
const addFriendModal = document.getElementById('add-friend-modal');
const closeFriendModal = document.getElementById('close-friend-modal');
const cancelFriendBtn = document.getElementById('cancel-friend-btn');
const addFriendConfirmBtn = document.getElementById('add-friend-confirm-btn');
const friendVirtualNumberInput = document.getElementById('friend-virtual-number');
const userProfileBtn = document.getElementById('user-profile-btn');
const loadingOverlay = document.getElementById('loading-overlay');
const searchInput = document.getElementById('search-input');

// Função para gerar número virtual no formato +LUX seguido de 5 dígitos
function generateVirtualNumber() {
    const randomDigits = Math.floor(10000 + Math.random() * 90000); // Gera 5 dígitos
    return `+LUX${randomDigits}`;
}

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    initApp();
    setupEventListeners();
});

// Mostrar loading
function showLoading() {
    loadingOverlay.style.display = 'flex';
}

// Esconder loading
function hideLoading() {
    loadingOverlay.style.display = 'none';
}

// Inicializar aplicação
function initApp() {
    showLoading();
    
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            currentUser = user;
            await setupUserData(user);
            await loadUserFriends();
            await loadUserChats();
            await loadUserGroups();
            setupOnlineStatus();
            hideLoading();
        } else {
            window.location.href = 'login.html';
        }
    });
}

// Configurar dados do usuário (VERSÃO CORRIGIDA E SIMPLIFICADA)
async function setupUserData(user) {
    try {
        console.log("Iniciando setupUserData para:", user.uid);

        const userRef = db.collection('users').doc(user.uid);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            console.log("Usuário não existe no Firestore. Criando novo...");

            // Gerar número virtual fixo apenas na criação
            const virtualNumber = generateVirtualNumber();
            const username = user.displayName || user.email.split('@')[0];

            const userData = {
                uid: user.uid,
                email: user.email,
                username: username,
                virtualNumber: virtualNumber,
                friends: [],
                groups: [],
                usernameChanges: 7,
                lastUsernameChange: null,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                lastSeen: firebase.firestore.FieldValue.serverTimestamp(),
                isOnline: true
            };

            // Adicionar avatar se existir
            if (user.photoURL) {
                userData.avatarUrl = user.photoURL;
            }

            // Salvar usuário no Firestore
            await userRef.set(userData);

            // Atualizar UI
            updateUserUI({
                username: username,
                virtualNumber: virtualNumber,
                email: user.email,
                createdAt: new Date()
            });

        } else {
            console.log("Usuário encontrado no Firestore.");
            const userData = userDoc.data();

            // Atualizar último visto e status online
            await userRef.update({
                lastSeen: firebase.firestore.FieldValue.serverTimestamp(),
                isOnline: true
            });

            // Usar o número virtual existente no Firestore (fixo)
            updateUserUI(userData);

            // Configurar estatísticas de username
            usernameChanges = userData.usernameChanges || 7;
            lastUsernameChange = userData.lastUsernameChange ? userData.lastUsernameChange.toDate() : null;
            updateUsernameStats();
        }

    } catch (error) {
        console.error('Erro ao configurar dados do usuário:', error);
        // Fallback usando dados básicos do auth
        updateUserUI({
            username: user.displayName || user.email.split('@')[0],
            virtualNumber: generateVirtualNumber(),
            email: user.email,
            createdAt: new Date()
        });
    }
}

// Função auxiliar para atualizar a UI
function updateUserUI(userData) {
    // Dados básicos
    document.getElementById('username-display').textContent = userData.username;
    document.getElementById('profile-username').textContent = userData.username;
    document.getElementById('virtual-number').textContent = userData.virtualNumber;
    document.getElementById('profile-virtual-number').textContent = userData.virtualNumber.replace('+LUX', '');
    document.getElementById('profile-email').textContent = userData.email;
    
    // Avatar
    const avatarText = userData.username.charAt(0).toUpperCase();
    document.getElementById('avatar-text').textContent = avatarText;
    document.getElementById('profile-avatar-text').textContent = avatarText;
    
    // Data de registro
    if (userData.createdAt && userData.createdAt.toDate) {
        document.getElementById('profile-join-date').textContent = 
            userData.createdAt.toDate().toLocaleDateString('pt-BR');
    } else if (userData.createdAt instanceof Date) {
        document.getElementById('profile-join-date').textContent = 
            userData.createdAt.toLocaleDateString('pt-BR');
    } else {
        document.getElementById('profile-join-date').textContent = 
            new Date().toLocaleDateString('pt-BR');
    }
}

// Atualizar estatísticas de username
function updateUsernameStats() {
    document.getElementById('username-changes').textContent = 
        `Alterações restantes: ${usernameChanges}/7`;
    
    if (lastUsernameChange) {
        const nextChangeDate = new Date(lastUsernameChange);
        nextChangeDate.setDate(nextChangeDate.getDate() + 10);
        const today = new Date();
        
        if (today < nextChangeDate) {
            const diffTime = Math.abs(nextChangeDate - today);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            document.getElementById('username-cooldown').textContent = 
                `Próxima alteração: em ${diffDays} dias`;
        } else {
            document.getElementById('username-cooldown').textContent = 
                `Próxima alteração: disponível`;
        }
    } else {
        document.getElementById('username-cooldown').textContent = 
            `Próxima alteração: disponível`;
    }
}

// Configurar event listeners
function setupEventListeners() {
    // Envio de mensagens
    sendBtn.addEventListener('click', sendMessage);
    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    // Detectar digitação
    messageInput.addEventListener('input', handleTyping);
    
    // Toggle sidebar (mobile)
    sidebarToggle.addEventListener('click', () => {
        document.querySelector('.sidebar').classList.toggle('active');
    });
    
    // Painel de perfil
    userProfileBtn.addEventListener('click', () => {
        profilePanel.classList.add('active');
    });
    
    closeProfilePanel.addEventListener('click', () => {
        profilePanel.classList.remove('active');
    });
    
    // Edição de username
    editUsernameBtn.addEventListener('click', () => {
        document.querySelector('.username-display').style.display = 'none';
        usernameEdit.style.display = 'block';
        usernameInput.value = document.getElementById('profile-username').textContent;
        usernameInput.focus();
    });
    
    saveUsernameBtn.addEventListener('click', saveUsername);
    cancelUsernameBtn.addEventListener('click', cancelUsernameEdit);
    
    // Logout
    logoutBtn.addEventListener('click', () => {
        if (confirm('Tem certeza que deseja sair?')) {
            // Atualizar status como offline antes de sair
            db.collection('users').doc(currentUser.uid).update({
                isOnline: false,
                lastSeen: firebase.firestore.FieldValue.serverTimestamp()
            }).then(() => {
                auth.signOut().then(() => {
                    window.location.href = 'login.html';
                });
            });
        }
    });
    
    // Modal de criação de grupo
    createGroupBtn.addEventListener('click', () => {
        createGroupModal.classList.add('active');
        populateFriendsSelector();
    });
    
    closeGroupModal.addEventListener('click', () => {
        createGroupModal.classList.remove('active');
    });
    
    cancelGroupBtn.addEventListener('click', () => {
        createGroupModal.classList.remove('active');
    });
    
    createGroupConfirmBtn.addEventListener('click', createGroup);
    
    // Modal de adicionar amigo
    addFriendBtn.addEventListener('click', () => {
        addFriendModal.classList.add('active');
        friendVirtualNumberInput.value = '';
    });
    
    closeFriendModal.addEventListener('click', () => {
        addFriendModal.classList.remove('active');
    });
    
    cancelFriendBtn.addEventListener('click', () => {
        addFriendModal.classList.remove('active');
    });
    
    addFriendConfirmBtn.addEventListener('click', addFriendByVirtualNumber);
    
    // Fechar modais ao clicar fora
    createGroupModal.addEventListener('click', (e) => {
        if (e.target === createGroupModal) {
            createGroupModal.classList.remove('active');
        }
    });
    
    addFriendModal.addEventListener('click', (e) => {
        if (e.target === addFriendModal) {
            addFriendModal.classList.remove('active');
        }
    });
    
    // Pesquisa
    searchInput.addEventListener('input', handleSearch);
}

// Carregar amigos do usuário
async function loadUserFriends() {
    try {
        const userDoc = await db.collection('users').doc(currentUser.uid).get();
        const userData = userDoc.data();
        
        if (userData.friends && userData.friends.length > 0) {
            const friendsSnapshot = await db.collection('users')
                .where('uid', 'in', userData.friends)
                .get();
            
            friends = [];
            friendsSnapshot.forEach(doc => {
                friends.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            renderFriendsList();
        } else {
            friends = [];
            document.getElementById('friends-list').innerHTML = 
                '<div class="no-friends">Você ainda não tem amigos</div>';
        }
        
    } catch (error) {
        console.error('Erro ao carregar amigos:', error);
        friends = [];
    }
}

// Carregar conversas do usuário
async function loadUserChats() {
    try {
        const userDoc = await db.collection('users').doc(currentUser.uid).get();
        const userData = userDoc.data();
        
        if (userData.chats && userData.chats.length > 0) {
            const chatsSnapshot = await db.collection('chats')
                .where('__name__', 'in', userData.chats)
                .get();
            
            chats = [];
            chatsSnapshot.forEach(doc => {
                chats.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            renderChatsList();
        } else {
            chats = [];
            document.getElementById('chat-list').innerHTML = 
                '<div class="no-chats">Nenhuma conversa iniciada</div>';
        }
        
    } catch (error) {
        console.error('Erro ao carregar conversas:', error);
        chats = [];
    }
}

// Carregar grupos do usuário
async function loadUserGroups() {
    try {
        const userDoc = await db.collection('users').doc(currentUser.uid).get();
        const userData = userDoc.data();
        
        if (userData.groups && userData.groups.length > 0) {
            const groupsSnapshot = await db.collection('chats')
                .where('type', '==', 'group')
                .where('__name__', 'in', userData.groups)
                .get();
            
            groups = [];
            groupsSnapshot.forEach(doc => {
                groups.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            renderGroupsList();
        } else {
            groups = [];
            document.getElementById('groups-list').innerHTML = 
                '<div class="no-groups">Você não participa de grupos</div>';
        }
        
    } catch (error) {
        console.error('Erro ao carregar grupos:', error);
        groups = [];
    }
}

// Configurar status online
function setupOnlineStatus() {
    // Configurar detecção de usuários online
    const onlineUnsubscribe = db.collection('users')
        .where('isOnline', '==', true)
        .onSnapshot((snapshot) => {
            onlineUsers = [];
            snapshot.forEach((doc) => {
                if (doc.id !== currentUser.uid) {
                    onlineUsers.push({
                        id: doc.id,
                        ...doc.data()
                    });
                }
            });
            renderOnlineUsers();
        });
    
    unsubscribeFunctions.push(onlineUnsubscribe);
}

// Popular seletor de amigos para criar grupo
function populateFriendsSelector() {
    if (friends.length === 0) {
        friendsSelector.innerHTML = '<div class="no-friends-selector">Você não tem amigos para adicionar</div>';
        return;
    }
    
    friendsSelector.innerHTML = '';
    
    friends.forEach(friend => {
        const friendItem = document.createElement('div');
        friendItem.className = 'friend-select-item';
        friendItem.innerHTML = `
            <input type="checkbox" id="friend-${friend.id}" value="${friend.id}">
            <label for="friend-${friend.id}">
                ${friend.username} <span class="virtual-number">${friend.virtualNumber}</span>
            </label>
        `;
        friendsSelector.appendChild(friendItem);
    });
}

// Renderizar lista de amigos
function renderFriendsList() {
    const friendsList = document.getElementById('friends-list');
    
    if (friends.length === 0) {
        friendsList.innerHTML = '<div class="no-friends">Você ainda não tem amigos</div>';
        return;
    }
    
    friendsList.innerHTML = '';
    
    friends.forEach(friend => {
        const friendEl = document.createElement('div');
        friendEl.className = 'friend-item';
        friendEl.innerHTML = `
            <div class="friend-avatar">
                <span>${friend.username.charAt(0).toUpperCase()}</span>
            </div>
            <div class="friend-info">
                <h4>${friend.username} <span class="virtual-number">${friend.virtualNumber}</span></h4>
                <span class="friend-status ${friend.isOnline ? 'online' : 'offline'}">
                    ${friend.isOnline ? 'Online' : 'Offline'}
                </span>
            </div>
            <div class="friend-meta">
                <button class="action-btn start-chat-btn" data-friend-id="${friend.id}">
                    <i class="fas fa-comment"></i>
                </button>
            </div>
        `;
        
        friendsList.appendChild(friendEl);
    });
    
    // Adicionar event listeners aos botões de chat
    document.querySelectorAll('.start-chat-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const friendId = e.currentTarget.getAttribute('data-friend-id');
            startChatWithFriend(friendId);
        });
    });
}

// Renderizar lista de conversas
function renderChatsList() {
    const chatList = document.getElementById('chat-list');
    
    if (chats.length === 0) {
        chatList.innerHTML = '<div class="no-chats">Nenhuma conversa iniciada</div>';
        return;
    }
    
    chatList.innerHTML = '';
    
    chats.forEach(chat => {
        const chatName = chat.type === 'private' 
            ? getOtherParticipantName(chat) 
            : chat.groupName;
            
        const chatEl = document.createElement('div');
        chatEl.className = `chat-item ${currentChat && currentChat.id === chat.id ? 'active' : ''}`;
        chatEl.innerHTML = `
            <div class="chat-avatar">
                <span>${chatName.charAt(0).toUpperCase()}</span>
            </div>
            <div class="chat-info">
                <h4>${chatName}</h4>
                <p>${chat.lastMessage || 'Nenhuma mensagem'}</p>
            </div>
            <div class="chat-meta">
                <div class="chat-time">${formatMessageTime(chat.lastMessageTime)}</div>
            </div>
        `;
        
        chatEl.addEventListener('click', () => {
            startChat(chat.id, chatName, chat.type === 'group');
        });
        
        chatList.appendChild(chatEl);
    });
}

// Helper para obter nome do outro participante em chat privado
function getOtherParticipantName(chat) {
    if (chat.type !== 'private' || !chat.participants) return 'Unknown';
    
    const otherParticipantId = chat.participants.find(id => id !== currentUser.uid);
    const otherParticipant = friends.find(f => f.id === otherParticipantId);
    
    return otherParticipant ? otherParticipant.username : 'Unknown';
}

// Helper para formatar tempo da mensagem
function formatMessageTime(timestamp) {
    if (!timestamp) return '';
    
    const date = timestamp.toDate();
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
        return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
        return 'Ontem';
    } else if (diffDays < 7) {
        return date.toLocaleDateString('pt-BR', { weekday: 'short' });
    } else {
        return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    }
}

// Renderizar lista de grupos
function renderGroupsList() {
    const groupsList = document.getElementById('groups-list');
    
    if (groups.length === 0) {
        groupsList.innerHTML = '<div class="no-groups">Você não participa de grupos</div>';
        return;
    }
    
    groupsList.innerHTML = '';
    
    groups.forEach(group => {
        const groupEl = document.createElement('div');
        groupEl.className = 'group-item';
        groupEl.innerHTML = `
            <div class="group-avatar">
                <span>${group.groupName.charAt(0).toUpperCase()}</span>
            </div>
            <div class="group-info">
                <h4>${group.groupName}</h4>
                <p>${group.participants ? group.participants.length : 0} membros</p>
            </div>
        `;
        
        groupEl.addEventListener('click', () => {
            startChat(group.id, group.groupName, true);
        });
        
        groupsList.appendChild(groupEl);
    });
}

// Renderizar usuários online
function renderOnlineUsers() {
    const onlineList = document.getElementById('online-list');
    const onlineCount = document.querySelector('.online-count');
    
    onlineCount.textContent = `(${onlineUsers.length})`;
    
    if (onlineUsers.length === 0) {
        onlineList.innerHTML = '<div class="no-online">Nenhum usuário online</div>';
        return;
    }
    
    onlineList.innerHTML = '';
    
    onlineUsers.forEach(user => {
        const userEl = document.createElement('div');
        userEl.className = 'online-user';
        userEl.innerHTML = `
            <div class="online-avatar">
                <span>${user.username.charAt(0).toUpperCase()}</span>
                <div class="online-indicator"></div>
            </div>
            <span>${user.username}</span>
        `;
        
        userEl.addEventListener('click', () => {
            startChatWithFriend(user.id);
        });
        
        onlineList.appendChild(userEl);
    });
}

// Iniciar conversa com amigo
async function startChatWithFriend(friendId) {
    try {
        showLoading();
        
        // Verificar se já existe uma conversa com este amigo
        const existingChatQuery = await db.collection('chats')
            .where('type', '==', 'private')
            .where('participants', 'array-contains', currentUser.uid)
            .get();
        
        let chatId = null;
        let chatData = null;
        
        existingChatQuery.forEach(doc => {
            const chat = doc.data();
            if (chat.participants.includes(friendId)) {
                chatId = doc.id;
                chatData = chat;
            }
        });
        
        if (!chatId) {
            // Criar nova conversa
            const friendDoc = await db.collection('users').doc(friendId).get();
            const friendData = friendDoc.data();
            
            const newChatRef = await db.collection('chats').add({
                type: 'private',
                participants: [currentUser.uid, friendId],
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                lastMessage: null,
                lastMessageTime: null
            });
            
            chatId = newChatRef.id;
            
            // Adicionar chat à lista de chats do usuário
            await db.collection('users').doc(currentUser.uid).update({
                chats: firebase.firestore.FieldValue.arrayUnion(chatId)
            });
            
            await db.collection('users').doc(friendId).update({
                chats: firebase.firestore.FieldValue.arrayUnion(chatId)
            });
            
            chatData = {
                type: 'private',
                participants: [currentUser.uid, friendId]
            };
        }
        
        // Iniciar a conversa
        const friendDoc = await db.collection('users').doc(friendId).get();
        const friendData = friendDoc.data();
        startChat(chatId, friendData.username, false);
        
        hideLoading();
        
    } catch (error) {
        console.error('Erro ao iniciar conversa com amigo:', error);
        hideLoading();
        alert('Erro ao iniciar conversa. Tente novamente.');
    }
}

// Iniciar conversa
async function startChat(chatId, chatName, isGroup) {
    try {
        currentChat = { id: chatId, name: chatName, isGroup };
        
        // Atualizar header do chat
        document.getElementById('chat-partner-name').textContent = chatName;
        document.getElementById('typing-indicator').textContent = '';
        document.getElementById('partner-avatar-text').textContent = chatName.charAt(0).toUpperCase();
        
        // Limpar mensagens anteriores
        messagesContainer.innerHTML = '';
        
        // Esconder mensagem de boas-vindas
        document.querySelector('.welcome-message').style.display = 'none';
        
        // Buscar mensagens
        const messagesSnapshot = await db.collection('chats')
            .doc(chatId)
            .collection('messages')
            .orderBy('timestamp', 'asc')
            .get();
        
        messagesSnapshot.forEach(doc => {
            const message = doc.data();
            addMessage(
                message.senderId === currentUser.uid ? 'sent' : 'received',
                message.content,
                message.timestamp.toDate().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                message.senderName
            );
        });
        
        // Scroll para o final
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        
        // Atualizar lista de chats ativo
        document.querySelectorAll('.chat-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const activeChat = Array.from(document.querySelectorAll('.chat-item')).find(item => {
            return item.querySelector('h4').textContent.includes(chatName);
        });
        
        if (activeChat) {
            activeChat.classList.add('active');
        }
        
    } catch (error) {
        console.error('Erro ao iniciar chat:', error);
        alert('Erro ao carregar conversa. Tente novamente.');
    }
}

// Adicionar mensagem ao chat
function addMessage(type, content, time, sender = null) {
    const messageEl = document.createElement('div');
    messageEl.className = `message ${type}`;
    
    if (type === 'received' && sender) {
        messageEl.innerHTML = `
            <div class="message-sender">${sender}</div>
            <div class="message-content">${content}</div>
            <div class="message-time">${time}</div>
        `;
    } else {
        messageEl.innerHTML = `
            <div class="message-content">${content}</div>
            <div class="message-time">${time}</div>
        `;
    }
    
    messagesContainer.appendChild(messageEl);
}

// Manipular evento de digitação
function handleTyping() {
    if (!currentChat) return;
    
    // Limpar timeout anterior
    if (typingTimeout) clearTimeout(typingTimeout);
    
    // Configurar timeout para parar de indicar digitação
    typingTimeout = setTimeout(() => {
        // Lógica para parar de indicar digitação
    }, 3000);
}

// Enviar mensagem
async function sendMessage() {
    const message = messageInput.value.trim();
    if (!message || !currentChat) return;
    
    try {
        const now = new Date();
        const time = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        
        // Adicionar mensagem ao Firestore
        await db.collection('chats').doc(currentChat.id).collection('messages').add({
            senderId: currentUser.uid,
            senderName: document.getElementById('username-display').textContent,
            content: message,
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            type: 'text'
        });
        
        // Atualizar última mensagem no chat
        await db.collection('chats').doc(currentChat.id).update({
            lastMessage: message,
            lastMessageTime: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        // Adicionar mensagem localmente
        addMessage('sent', message, time);
        
        // Scroll para o final
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        
        // Limpar input
        messageInput.value = '';
        
    } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
        alert('Erro ao enviar mensagem. Tente novamente.');
    }
}

// Salvar username
async function saveUsername() {
    const newUsername = usernameInput.value.trim();
    if (!newUsername) return;
    
    try {
        // Verificar se pode alterar
        if (usernameChanges <= 0) {
            alert('Você não tem mais alterações de nome disponíveis.');
            return;
        }
        
        const today = new Date();
        if (lastUsernameChange) {
            const nextChangeDate = new Date(lastUsernameChange);
            nextChangeDate.setDate(nextChangeDate.getDate() + 10);
            
            if (today < nextChangeDate) {
                const diffTime = Math.abs(nextChangeDate - today);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                alert(`Você só pode alterar seu nome a cada 10 dias. Volte em ${diffDays} dias.`);
                return;
            }
        }
        
        // Verificar se o username já existe
        const usernameSnapshot = await db.collection('users')
            .where('username', '==', newUsername)
            .get();
        
        if (!usernameSnapshot.empty) {
            alert('Este nome de usuário já está em uso. Escolha outro.');
            return;
        }
        
        // Atualizar no Firebase
        await db.collection('users').doc(currentUser.uid).update({
            username: newUsername,
            usernameChanges: usernameChanges - 1,
            lastUsernameChange: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        // Atualizar localmente
        document.getElementById('username-display').textContent = newUsername;
        document.getElementById('profile-username').textContent = newUsername;
        document.getElementById('avatar-text').textContent = newUsername.charAt(0).toUpperCase();
        document.getElementById('profile-avatar-text').textContent = newUsername.charAt(0).toUpperCase();
        
        // Atualizar contadores
        usernameChanges--;
        lastUsernameChange = today;
        
        // Atualizar UI
        updateUsernameStats();
        cancelUsernameEdit();
        
        alert('Nome de usuário atualizado com sucesso!');
        
    } catch (error) {
        console.error('Erro ao salvar username:', error);
        alert('Erro ao atualizar nome de usuário. Tente novamente.');
    }
}

// Cancelar edição de username
function cancelUsernameEdit() {
    usernameEdit.style.display = 'none';
    document.querySelector('.username-display').style.display = 'flex';
}

// Adicionar amigo por número virtual
async function addFriendByVirtualNumber() {
    const virtualNumber = friendVirtualNumberInput.value.trim();
    if (!virtualNumber) {
        alert('Digite o número virtual do amigo');
        return;
    }
    
    if (!virtualNumber.startsWith('+LUX') || virtualNumber.length !== 9) {
        alert('Número virtual inválido. Deve estar no formato +LUX seguido de 5 dígitos.');
        return;
    }
    
    try {
        showLoading();
        
        // Buscar usuário pelo número virtual
        const userSnapshot = await db.collection('users')
            .where('virtualNumber', '==', virtualNumber)
            .get();
        
        if (userSnapshot.empty) {
            alert('Nenhum usuário encontrado com este número virtual.');
            hideLoading();
            return;
        }
        
        let friendId = null;
        let friendData = null;
        
        userSnapshot.forEach(doc => {
            friendId = doc.id;
            friendData = doc.data();
        });
        
        if (friendId === currentUser.uid) {
            alert('Você não pode adicionar a si mesmo como amigo.');
            hideLoading();
            return;
        }
        
        // Verificar se já são amigos
        const userDoc = await db.collection('users').doc(currentUser.uid).get();
        const userData = userDoc.data();
        
        if (userData.friends && userData.friends.includes(friendId)) {
            alert('Este usuário já é seu amigo.');
            hideLoading();
            return;
        }
        
        // Adicionar amigo
        await db.collection('users').doc(currentUser.uid).update({
            friends: firebase.firestore.FieldValue.arrayUnion(friendId)
        });
        
        // Adicionar amigo recíproco
        await db.collection('users').doc(friendId).update({
            friends: firebase.firestore.FieldValue.arrayUnion(currentUser.uid)
        });
        
        // Fechar modal
        addFriendModal.classList.remove('active');
        
        // Recarregar amigos
        await loadUserFriends();
        
        hideLoading();
        alert(`Amigo ${friendData.username} adicionado com sucesso!`);
        
    } catch (error) {
        console.error('Erro ao adicionar amigo:', error);
        hideLoading();
        alert('Erro ao adicionar amigo. Tente novamente.');
    }
}

// Criar grupo
async function createGroup() {
    const groupName = document.getElementById('group-name').value.trim();
    if (!groupName) {
        alert('Digite um nome para o grupo');
        return;
    }
    
    try {
        // Obter amigos selecionados
        const selectedFriends = [];
        document.querySelectorAll('#friends-selector input:checked').forEach(checkbox => {
            selectedFriends.push(checkbox.value);
        });
        
        if (selectedFriends.length === 0) {
            alert('Selecione pelo menos um amigo para o grupo');
            return;
        }
        
        // Criar grupo no Firestore
        const participants = [currentUser.uid, ...selectedFriends];
        
        const groupRef = await db.collection('chats').add({
            type: 'group',
            groupName: groupName,
            participants: participants,
            groupAdmin: currentUser.uid,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            lastMessage: null,
            lastMessageTime: null
        });
        
        // Adicionar grupo à lista de grupos de cada participante
        const batch = db.batch();
        
        participants.forEach(participant => {
            const userRef = db.collection('users').doc(participant);
            batch.update(userRef, {
                groups: firebase.firestore.FieldValue.arrayUnion(groupRef.id)
            });
        });
        
        await batch.commit();
        
        // Fechar modal
        createGroupModal.classList.remove('active');
        document.getElementById('group-name').value = '';
        
        // Desmarcar checkboxes
        document.querySelectorAll('#friends-selector input:checked').forEach(checkbox => {
            checkbox.checked = false;
        });
        
        // Recarregar grupos
        await loadUserGroups();
        
        alert(`Grupo "${groupName}" criado com sucesso!`);
        
    } catch (error) {
        console.error('Erro ao criar grupo:', error);
        alert('Erro ao criar grupo. Tente novamente.');
    }
}

// Manipular pesquisa
function handleSearch() {
    const searchTerm = searchInput.value.toLowerCase();
    
    // Filtrar conversas
    const chatItems = document.querySelectorAll('.chat-item');
    chatItems.forEach(item => {
        const chatName = item.querySelector('h4').textContent.toLowerCase();
        if (chatName.includes(searchTerm)) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
    
    // Filtrar amigos
    const friendItems = document.querySelectorAll('.friend-item');
    friendItems.forEach(item => {
        const friendName = item.querySelector('h4').textContent.toLowerCase();
        if (friendName.includes(searchTerm)) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
    
    // Filtrar grupos
    const groupItems = document.querySelectorAll('.group-item');
    groupItems.forEach(item => {
        const groupName = item.querySelector('h4').textContent.toLowerCase();
        if (groupName.includes(searchTerm)) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
}

// Configurar desconexão
window.addEventListener('beforeunload', () => {
    if (currentUser) {
        db.collection('users').doc(currentUser.uid).update({
            isOnline: false,
            lastSeen: firebase.firestore.FieldValue.serverTimestamp()
        });
    }
});

// Controle das abas - COLE ISSO NO chat.js
function setupTabNavigation() {
    const tabs = document.querySelectorAll('.tab-btn');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Remove classe active de todas as abas
            document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
            
            // Ativa a aba clicada
            tab.classList.add('active');
            const tabName = tab.getAttribute('data-tab');
            document.getElementById(`${tabName}-pane`).classList.add('active');
        });
    });
}

// Chame esta função no initApp (adiciona esta linha)
setupTabNavigation();

