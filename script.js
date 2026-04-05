// ---------- ГЛОБАЛЬНЫЕ ДАННЫЕ ----------
window.products = [];
let currentUser = null;
let pendingPurchase = null;
let currentCatalogCategory = 'all';

// ---------- ИНИЦИАЛИЗАЦИЯ ТОВАРОВ ----------
function loadProducts() {
    const stored = localStorage.getItem('digitalmarket_products');
    if (stored) {
        window.products = JSON.parse(stored);
    } else {
        window.products = [
            { id: 1, name: "Dragon Slayer Скин", price: "1490 ₽", desc: "Эксклюзивный скин для меча.", icon: "🐉", priceNum: 1490, category: "Анимации" },
            { id: 2, name: "Cyberpunk 2077 Ключ", price: "2299 ₽", desc: "Лицензионный ключ GOG.", icon: "🔑", priceNum: 2299, category: "Игрушки" },
            { id: 3, name: "Premium Аккаунт", price: "899 ₽", desc: "30 дней премиум-статуса.", icon: "👑", priceNum: 899, category: "Комнаты" },
            { id: 4, name: "5000 монет", price: "499 ₽", desc: "Игровая валюта.", icon: "💰", priceNum: 499, category: "Игрушки" },
            { id: 5, name: "Гайд Мастер-класс", price: "750 ₽", desc: "Видео-гайд.", icon: "📘", priceNum: 750, category: "Анимации" },
            { id: 6, name: "Сезонный пропуск", price: "1199 ₽", desc: "Эксклюзивные награды.", icon: "🎫", priceNum: 1199, category: "Комнаты" }
        ];
        saveProducts();
    }
}
function saveProducts() { localStorage.setItem('digitalmarket_products', JSON.stringify(window.products)); }

// ---------- ПОЛЬЗОВАТЕЛИ ----------
function getUsers() { return JSON.parse(localStorage.getItem('digitalmarket_users') || '[]'); }
function saveUsers(users) { localStorage.setItem('digitalmarket_users', JSON.stringify(users)); }
function ensureAdmin() {
    let users = getUsers();
    if (!users.some(u => u.role === 'admin')) {
        users.push({ name: "Администратор", email: "admin@digitalmarket.ru", password: "admin123", role: "admin", balance: 0, purchases: [], blocked: false });
        saveUsers(users);
    }
}
function loadCurrentUser() {
    const saved = localStorage.getItem('digitalmarket_current_user');
    if (saved) {
        currentUser = JSON.parse(saved);
        const users = getUsers();
        const userData = users.find(u => u.email === currentUser.email);
        if (userData && userData.blocked) {
            localStorage.removeItem('digitalmarket_current_user');
            currentUser = null;
            alert('Ваш аккаунт заблокирован администратором. Обратитесь в поддержку.');
        } else {
            updateAuthUI();
            updateBalanceUI();
            updateAdminLink();
            return true;
        }
    }
    currentUser = null;
    updateAuthUI();
    updateAdminLink();
    return false;
}
function updateAdminLink() {
    const link = document.getElementById('adminLink');
    if (link) link.style.display = (currentUser && currentUser.role === 'admin') ? 'inline-block' : 'none';
}
function updateAuthUI() {
    const authBtn = document.getElementById('authBtn');
    const balanceArea = document.getElementById('balanceArea');
    if (authBtn) {
        if (currentUser) {
            authBtn.textContent = `👤 ${currentUser.name} (Выйти)`;
            if (balanceArea) balanceArea.style.display = 'flex';
        } else {
            authBtn.textContent = 'Войти';
            if (balanceArea) balanceArea.style.display = 'none';
        }
    }
    if (window.location.pathname.includes('purchases.html')) renderUserOrders();
    if (window.location.pathname.includes('my-tickets.html')) renderUserTickets();
    if (window.location.pathname.includes('catalog.html')) renderCatalog(currentCatalogCategory);
}
function updateBalanceUI() {
    const span = document.getElementById('userBalance');
    if (span && currentUser) {
        const user = getUsers().find(u => u.email === currentUser.email);
        span.textContent = `${user?.balance || 0} ₽`;
    }
}
function getUserBalance() {
    if (!currentUser) return 0;
    const user = getUsers().find(u => u.email === currentUser.email);
    return user?.balance || 0;
}
function setUserBalance(newBalance) {
    if (!currentUser) return false;
    let users = getUsers();
    const idx = users.findIndex(u => u.email === currentUser.email);
    if (idx !== -1) {
        users[idx].balance = newBalance;
        saveUsers(users);
        updateBalanceUI();
        return true;
    }
    return false;
}
function adminSetUserBalance(email, newBalance) {
    let users = getUsers();
    const idx = users.findIndex(u => u.email === email);
    if (idx !== -1) {
        users[idx].balance = newBalance;
        saveUsers(users);
        if (currentUser && currentUser.email === email) updateBalanceUI();
        return true;
    }
    return false;
}
function toggleUserBlock(email) {
    let users = getUsers();
    const idx = users.findIndex(u => u.email === email);
    if (idx !== -1 && users[idx].role !== 'admin') {
        users[idx].blocked = !users[idx].blocked;
        saveUsers(users);
        if (currentUser && currentUser.email === email && users[idx].blocked) {
            logout();
            alert('Ваш аккаунт был заблокирован администратором.');
        }
        return true;
    }
    return false;
}
function login(email, password) {
    const users = getUsers();
    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
        if (user.blocked) {
            alert('Ваш аккаунт заблокирован. Обратитесь в поддержку.');
            return false;
        }
        currentUser = { email: user.email, name: user.name, role: user.role };
        localStorage.setItem('digitalmarket_current_user', JSON.stringify(currentUser));
        updateAuthUI();
        updateBalanceUI();
        updateAdminLink();
        closeModal('authModal');
        if (pendingPurchase) {
            performPurchase(pendingPurchase);
            pendingPurchase = null;
        }
        return true;
    }
    return false;
}
function register(name, email, password) {
    const users = getUsers();
    if (users.find(u => u.email === email)) return false;
    users.push({ name, email, password, role: 'user', balance: 0, purchases: [], blocked: false });
    saveUsers(users);
    currentUser = { email, name, role: 'user' };
    localStorage.setItem('digitalmarket_current_user', JSON.stringify(currentUser));
    updateAuthUI();
    updateBalanceUI();
    updateAdminLink();
    closeModal('authModal');
    if (pendingPurchase) {
        performPurchase(pendingPurchase);
        pendingPurchase = null;
    }
    return true;
}
function logout() {
    currentUser = null;
    localStorage.removeItem('digitalmarket_current_user');
    updateAuthUI();
    updateAdminLink();
    if (window.location.pathname.includes('purchases.html') || window.location.pathname.includes('my-tickets.html') || window.location.pathname.includes('admin.html')) {
        window.location.href = 'index.html';
    }
}

// ---------- ЗАКАЗЫ ----------
function getOrders() { return JSON.parse(localStorage.getItem('digitalmarket_orders') || '[]'); }
function saveOrders(orders) { localStorage.setItem('digitalmarket_orders', JSON.stringify(orders)); }
function createOrder(product, userEmail) {
    const orders = getOrders();
    const newOrder = { id: Date.now(), productId: product.id, productName: product.name, productPrice: product.price, productPriceNum: product.priceNum, userEmail, status: 'pending', key: null, date: new Date().toLocaleString(), chat: [] };
    orders.push(newOrder);
    saveOrders(orders);
    return newOrder;
}
function getUserOrders(userEmail) { return getOrders().filter(o => o.userEmail === userEmail); }
function getAllOrders() { return getOrders(); }
function addChatMessage(orderId, sender, text) {
    const orders = getOrders();
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx !== -1) { orders[idx].chat.push({ sender, text, timestamp: new Date().toLocaleString() }); saveOrders(orders); }
}
function deliverOrder(orderId, keyText) {
    const orders = getOrders();
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx !== -1 && orders[idx].status === 'pending') { orders[idx].status = 'delivered'; orders[idx].key = keyText; saveOrders(orders); return true; }
    return false;
}

// ---------- ТИКЕТЫ ----------
function getTickets() { return JSON.parse(localStorage.getItem('digitalmarket_tickets') || '[]'); }
function saveTickets(tickets) { localStorage.setItem('digitalmarket_tickets', JSON.stringify(tickets)); }
function createTicket(userEmail, userName, userMessage) {
    const tickets = getTickets();
    tickets.push({ id: Date.now(), userEmail, userName, status: 'open', createdAt: new Date().toLocaleString(), closedAt: null, messages: [{ sender: 'user', text: userMessage, timestamp: new Date().toLocaleString() }] });
    saveTickets(tickets);
    return tickets[tickets.length-1];
}
function addTicketMessage(ticketId, sender, text) {
    const tickets = getTickets();
    const idx = tickets.findIndex(t => t.id === ticketId);
    if (idx !== -1 && tickets[idx].status === 'open') {
        tickets[idx].messages.push({ sender, text, timestamp: new Date().toLocaleString() });
        saveTickets(tickets);
        return true;
    }
    return false;
}
function closeTicket(ticketId) {
    const tickets = getTickets();
    const idx = tickets.findIndex(t => t.id === ticketId);
    if (idx !== -1 && tickets[idx].status === 'open') { tickets[idx].status = 'closed'; tickets[idx].closedAt = new Date().toLocaleString(); saveTickets(tickets); return true; }
    return false;
}
function getUserTickets(userEmail) { return getTickets().filter(t => t.userEmail === userEmail); }

// ---------- ЗАЯВКИ НА ПОПОЛНЕНИЕ ----------
function getTopupRequests() { return JSON.parse(localStorage.getItem('digitalmarket_topup_requests') || '[]'); }
function saveTopupRequests(requests) { localStorage.setItem('digitalmarket_topup_requests', JSON.stringify(requests)); }
function createTopupRequest(userEmail, amount) {
    const requests = getTopupRequests();
    const newRequest = { id: Date.now(), userEmail: userEmail, amount: amount, status: 'pending', createdAt: new Date().toLocaleString() };
    requests.push(newRequest);
    saveTopupRequests(requests);
    return newRequest;
}
function approveTopupRequest(requestId) {
    const requests = getTopupRequests();
    const idx = requests.findIndex(r => r.id === requestId);
    if (idx !== -1 && requests[idx].status === 'pending') {
        const amount = requests[idx].amount;
        const userEmail = requests[idx].userEmail;
        let users = getUsers();
        const userIdx = users.findIndex(u => u.email === userEmail);
        if (userIdx !== -1) {
            users[userIdx].balance = (users[userIdx].balance || 0) + amount;
            saveUsers(users);
            requests[idx].status = 'approved';
            saveTopupRequests(requests);
            if (currentUser && currentUser.email === userEmail) updateBalanceUI();
            return true;
        }
    }
    return false;
}
function getPendingTopupRequests() { return getTopupRequests().filter(r => r.status === 'pending'); }

// ---------- ПОКУПКА ----------
function attemptPurchase(product) {
    if (!currentUser) { pendingPurchase = product; showModal('authModal', 'login'); alert('Для покупки войдите или зарегистрируйтесь.'); return; }
    performPurchase(product);
}
function performPurchase(product) {
    const balance = getUserBalance();
    if (balance >= product.priceNum) {
        setUserBalance(balance - product.priceNum);
        createOrder(product, currentUser.email);
        alert(`✅ Заказ на "${product.name}" создан!`);
        if (window.location.pathname.includes('purchases.html')) renderUserOrders();
    } else { alert(`❌ Недостаточно средств! Не хватает ${product.priceNum - balance} ₽.`); showTopupModal(); }
}

// ---------- МОДАЛЬНЫЕ ОКНА ----------
let currentModalMode = 'login';
let selectedTopupAmount = 0;

function showModal(modalId, mode = 'login') {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    if (modalId === 'authModal') {
        currentModalMode = mode;
        const title = document.getElementById('modalTitle');
        const submitBtn = document.getElementById('modalSubmitBtn');
        const toggleText = document.getElementById('toggleAuthMode');
        const nameField = document.getElementById('authName');
        if (mode === 'login') {
            title.innerText = 'Вход';
            submitBtn.innerText = 'Войти';
            toggleText.innerHTML = 'Нет аккаунта? <a href="#" id="switchToRegister">Зарегистрироваться</a>';
            nameField.style.display = 'none';
            nameField.required = false;
        } else {
            title.innerText = 'Регистрация';
            submitBtn.innerText = 'Зарегистрироваться';
            toggleText.innerHTML = 'Уже есть аккаунт? <a href="#" id="switchToLogin">Войти</a>';
            nameField.style.display = 'block';
            nameField.required = true;
        }
        document.getElementById('authForm').reset();
        const msgDiv = document.getElementById('authMessage');
        if (msgDiv) msgDiv.innerText = '';
        const switchLink = toggleText.querySelector('a');
        if (switchLink) switchLink.onclick = (e) => { e.preventDefault(); showModal('authModal', currentModalMode === 'login' ? 'register' : 'login'); };
    } else if (modalId === 'topupAmountModal') {
        document.getElementById('topupAmount').value = '';
    } else if (modalId === 'topupBankModal') {
        document.getElementById('bankAmount').innerText = selectedTopupAmount;
        const userEmailSpan = document.getElementById('userEmailForTopup');
        if (userEmailSpan && currentUser) userEmailSpan.innerText = currentUser.email;
    }
    modal.style.display = 'flex';
}
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.style.display = 'none';
}
function showTopupModal() { showModal('topupAmountModal'); }
function showProductDetail(product) {
    document.getElementById('productDetailIcon').innerText = product.icon;
    document.getElementById('productDetailName').innerText = product.name;
    document.getElementById('productDetailDesc').innerText = product.desc;
    document.getElementById('productDetailPrice').innerHTML = `${product.price}`;
    const buyBtn = document.getElementById('productDetailBuyBtn');
    const newBtn = buyBtn.cloneNode(true);
    buyBtn.parentNode.replaceChild(newBtn, buyBtn);
    newBtn.addEventListener('click', () => attemptPurchase(product));
    showModal('productModal');
}
function handleAuthSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPassword').value.trim();
    const name = document.getElementById('authName').value.trim();
    const msgDiv = document.getElementById('authMessage');
    if (!email || !password) { msgDiv.innerText = 'Заполните email и пароль'; return; }
    if (currentModalMode === 'login') {
        if (!login(email, password)) msgDiv.innerText = 'Неверный email или пароль';
    } else {
        if (!name) { msgDiv.innerText = 'Введите имя'; return; }
        if (!register(name, email, password)) msgDiv.innerText = 'Email уже существует';
    }
}
function setupTopupHandlers() {
    const chooseAmountBtn = document.getElementById('chooseTopupAmount');
    if (chooseAmountBtn) {
        chooseAmountBtn.addEventListener('click', () => {
            const amount = parseInt(document.getElementById('topupAmount').value);
            if (isNaN(amount) || amount <= 0) { alert('Введите корректную сумму'); return; }
            selectedTopupAmount = amount;
            closeModal('topupAmountModal');
            showModal('topupBankModal');
        });
    }
    const confirmPaymentBtn = document.getElementById('confirmPaymentBtn');
    if (confirmPaymentBtn) {
        confirmPaymentBtn.addEventListener('click', () => {
            if (!currentUser) { alert('Сначала войдите'); closeModal('topupBankModal'); showModal('authModal', 'login'); return; }
            createTopupRequest(currentUser.email, selectedTopupAmount);
            alert(`✅ Заявка на пополнение на ${selectedTopupAmount} ₽ создана! Ожидайте подтверждения администратора.`);
            closeModal('topupBankModal');
        });
    }
}

// ---------- ОТОБРАЖЕНИЕ КАТАЛОГА ----------
function renderCatalog(category) {
    const container = document.getElementById('catalogGrid');
    if (!container) return;
    let filtered = window.products;
    if (category !== 'all') filtered = window.products.filter(p => p.category === category);
    if (filtered.length === 0) { container.innerHTML = '<div class="empty-msg">Нет товаров в этой категории.</div>'; return; }
    container.innerHTML = filtered.map(prod => `
        <div class="catalog-item" data-id="${prod.id}">
            <div class="catalog-img">${prod.icon}</div>
            <h3>${prod.name}</h3>
            <div class="catalog-price">${prod.price}</div>
            <div class="catalog-category">${prod.category}</div>
            <p>${prod.desc.substring(0, 60)}...</p>
            <button class="buy-catalog-btn" data-id="${prod.id}">Купить</button>
        </div>
    `).join('');
    document.querySelectorAll('.catalog-item').forEach(item => {
        const id = parseInt(item.dataset.id);
        const product = window.products.find(p => p.id === id);
        if (product) item.addEventListener('click', (e) => { if (!e.target.classList.contains('buy-catalog-btn')) showProductDetail(product); });
    });
    document.querySelectorAll('.buy-catalog-btn').forEach(btn => {
        btn.addEventListener('click', (e) => { e.stopPropagation(); const id = parseInt(btn.dataset.id); const product = window.products.find(p => p.id === id); if (product) attemptPurchase(product); });
    });
}

// ---------- КАРУСЕЛЬ (главная) ----------
function rebuildCarousel() {
    const track = document.getElementById('carouselTrack');
    if (!track) return;
    track.innerHTML = '';
    window.products.forEach(prod => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `<div class="product-img">${prod.icon}</div><h4>${prod.name}</h4><div class="product-price">${prod.price}</div>`;
        card.addEventListener('click', () => showProductDetail(prod));
        track.appendChild(card);
    });
}

// ---------- ЗАКАЗЫ ПОЛЬЗОВАТЕЛЯ ----------
function renderUserOrders() {
    const container = document.getElementById('purchasesContainer');
    if (!container) return;
    if (!currentUser) { container.innerHTML = '<div class="empty-msg">🔒 <a href="#" id="loginToSeePurchases">Войдите</a> чтобы увидеть заказы.</div>'; const link = document.getElementById('loginToSeePurchases'); if (link) link.addEventListener('click', (e) => { e.preventDefault(); showModal('authModal', 'login'); }); return; }
    const orders = getUserOrders(currentUser.email);
    if (!orders.length) { container.innerHTML = '<div class="empty-msg">У вас пока нет заказов. Перейдите в <a href="catalog.html">каталог</a>.</div>'; return; }
    container.innerHTML = orders.map(order => `
        <div class="order-item">
            <div><strong>${order.productName}</strong> — ${order.productPrice}<br><small>${order.date}</small><br>
            <span class="order-status ${order.status}">${order.status === 'pending' ? '⏳ Ожидает выдачи' : '✅ Выдан'}</span>
            ${order.status === 'delivered' ? `<br><strong>🔑 Ключ:</strong> ${order.key}` : ''}
            </div>
            ${order.status === 'pending' ? `<button class="chat-with-admin-btn" data-order-id="${order.id}">💬 Чат</button>` : ''}
        </div>
    `).join('');
    document.querySelectorAll('.chat-with-admin-btn').forEach(btn => btn.addEventListener('click', () => openUserChat(parseInt(btn.dataset.orderId))));
}
function openUserChat(orderId) {
    const order = getOrders().find(o => o.id === orderId);
    if (!order) return;
    let modal = document.getElementById('chatModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'chatModal';
        modal.className = 'modal';
        modal.innerHTML = `<div class="modal-content chat-modal-content"><span class="close-modal">&times;</span><h3>Чат по заказу: <span id="chatProductName"></span></h3><div id="chatMessages" class="chat-messages"></div><textarea id="chatMessageText" rows="2" placeholder="Сообщение..."></textarea><button id="sendChatMessageBtn">Отправить</button></div>`;
        document.body.appendChild(modal);
        modal.querySelector('.close-modal').onclick = () => closeModal('chatModal');
        window.onclick = (e) => { if (e.target === modal) closeModal('chatModal'); };
    }
    document.getElementById('chatProductName').innerText = order.productName;
    renderOrderChatMessages(order);
    const sendBtn = document.getElementById('sendChatMessageBtn');
    const newBtn = sendBtn.cloneNode(true);
    sendBtn.parentNode.replaceChild(newBtn, sendBtn);
    newBtn.onclick = () => {
        const text = document.getElementById('chatMessageText').value.trim();
        if (!text) return;
        addChatMessage(order.id, 'user', text);
        document.getElementById('chatMessageText').value = '';
        renderOrderChatMessages(getOrders().find(o => o.id === order.id));
    };
    showModal('chatModal');
}
function renderOrderChatMessages(order) {
    const container = document.getElementById('chatMessages');
    if (!container) return;
    container.innerHTML = '';
    order.chat.forEach(msg => { const div = document.createElement('div'); div.className = `chat-message ${msg.sender}`; div.innerHTML = `<strong>${msg.sender === 'user' ? 'Вы' : 'Админ'}:</strong> ${msg.text}<br><small>${msg.timestamp}</small>`; container.appendChild(div); });
    container.scrollTop = container.scrollHeight;
}

// ---------- ТИКЕТЫ ПОЛЬЗОВАТЕЛЯ ----------
function renderUserTickets() {
    const container = document.getElementById('userTicketsContainer');
    if (!container) return;
    if (!currentUser) { container.innerHTML = '<div class="empty-msg">🔒 <a href="#" id="loginToSeeTickets">Войдите</a> чтобы увидеть обращения.</div>'; const link = document.getElementById('loginToSeeTickets'); if (link) link.addEventListener('click', (e) => { e.preventDefault(); showModal('authModal', 'login'); }); return; }
    const tickets = getUserTickets(currentUser.email);
    if (!tickets.length) { container.innerHTML = '<div class="empty-msg">У вас пока нет обращений. <a href="support.html">Создать обращение</a></div>'; return; }
    container.innerHTML = tickets.map(ticket => `<div class="user-ticket-card"><div><strong>#${ticket.id}</strong> — ${ticket.status === 'open' ? '🟢 Открыт' : '🔴 Закрыт'}</div><div>Создан: ${ticket.createdAt}</div>${ticket.closedAt ? `<div>Закрыт: ${ticket.closedAt}</div>` : ''}<div class="ticket-actions"><button class="user-ticket-chat-btn" data-ticket-id="${ticket.id}">💬 Открыть чат</button></div></div>`).join('');
    document.querySelectorAll('.user-ticket-chat-btn').forEach(btn => btn.addEventListener('click', () => openUserTicketChat(parseInt(btn.dataset.ticketId))));
}
function openUserTicketChat(ticketId) {
    const ticket = getTickets().find(t => t.id === ticketId);
    if (!ticket) return;
    const modal = document.getElementById('userTicketChatModal');
    if (!modal) return;
    document.getElementById('userTicketId').innerText = ticket.id;
    renderUserTicketMessages(ticket);
    const sendBtn = document.getElementById('userTicketSendBtn');
    const newSendBtn = sendBtn.cloneNode(true);
    sendBtn.parentNode.replaceChild(newSendBtn, sendBtn);
    const warningDiv = document.getElementById('userTicketClosedWarning');
    if (ticket.status === 'closed') { newSendBtn.disabled = true; if (warningDiv) warningDiv.style.display = 'block'; } else { newSendBtn.disabled = false; if (warningDiv) warningDiv.style.display = 'none'; }
    newSendBtn.onclick = () => {
        const text = document.getElementById('userTicketMessageText').value.trim();
        if (!text) return;
        if (addTicketMessage(ticket.id, 'user', text)) { document.getElementById('userTicketMessageText').value = ''; renderUserTicketMessages(getTickets().find(t => t.id === ticket.id)); } else alert('Невозможно отправить сообщение: тикет закрыт.');
    };
    const closeSpan = modal.querySelector('.close-modal');
    if (closeSpan) { const newCloseSpan = closeSpan.cloneNode(true); closeSpan.parentNode.replaceChild(newCloseSpan, closeSpan); newCloseSpan.onclick = () => closeModal('userTicketChatModal'); }
    modal.onclick = (e) => { if (e.target === modal) closeModal('userTicketChatModal'); };
    showModal('userTicketChatModal');
}
function renderUserTicketMessages(ticket) {
    const container = document.getElementById('userTicketChatMessages');
    if (!container) return;
    container.innerHTML = '';
    ticket.messages.forEach(msg => { const div = document.createElement('div'); div.className = `chat-message ${msg.sender}`; div.innerHTML = `<strong>${msg.sender === 'user' ? 'Вы' : 'Администратор'}:</strong> ${msg.text}<br><small>${msg.timestamp}</small>`; container.appendChild(div); });
    container.scrollTop = container.scrollHeight;
}

// ---------- АДМИН-ПАНЕЛЬ ----------
function renderAdminUsers() {
    const tbody = document.getElementById('adminUsersTableBody');
    if (!tbody) return;
    const users = getUsers();
    tbody.innerHTML = '';
    users.forEach(user => {
        if (user.role === 'admin') return;
        const row = tbody.insertRow();
        row.insertCell(0).textContent = user.name;
        row.insertCell(1).textContent = user.email;
        row.insertCell(2).textContent = `${user.balance} ₽`;
        row.insertCell(3).textContent = user.blocked ? '🔴 Заблокирован' : '🟢 Активен';
        const actionsCell = row.insertCell(4);
        const blockBtn = document.createElement('button');
        blockBtn.textContent = user.blocked ? 'Разблокировать' : 'Заблокировать';
        blockBtn.className = 'admin-user-block-btn';
        blockBtn.style.background = user.blocked ? '#10b981' : '#ef4444';
        blockBtn.addEventListener('click', () => { toggleUserBlock(user.email); renderAdminUsers(); alert(`Пользователь ${user.email} ${user.blocked ? 'разблокирован' : 'заблокирован'}`); });
        actionsCell.appendChild(blockBtn);
        const editBalanceBtn = document.createElement('button');
        editBalanceBtn.textContent = '💰 Изменить баланс';
        editBalanceBtn.className = 'admin-user-edit-balance-btn';
        editBalanceBtn.addEventListener('click', () => showAdminEditBalanceModal(user));
        actionsCell.appendChild(editBalanceBtn);
    });
}
function showAdminEditBalanceModal(user) {
    const modal = document.getElementById('adminEditBalanceModal');
    if (!modal) return;
    document.getElementById('editBalanceUserName').innerText = user.name;
    document.getElementById('editBalanceCurrent').innerText = user.balance;
    document.getElementById('editBalanceAmount').value = 0;
    document.getElementById('balanceChangeMessage').innerText = '';
    const applyBtn = document.getElementById('applyBalanceChangeBtn');
    const newApplyBtn = applyBtn.cloneNode(true);
    applyBtn.parentNode.replaceChild(newApplyBtn, applyBtn);
    newApplyBtn.onclick = () => {
        const amountChange = parseInt(document.getElementById('editBalanceAmount').value);
        if (isNaN(amountChange)) { document.getElementById('balanceChangeMessage').innerText = 'Введите число'; return; }
        const newBalance = user.balance + amountChange;
        if (newBalance < 0) { document.getElementById('balanceChangeMessage').innerText = 'Баланс не может быть отрицательным'; return; }
        adminSetUserBalance(user.email, newBalance);
        alert(`Баланс пользователя ${user.email} изменён на ${newBalance} ₽`);
        closeModal('adminEditBalanceModal');
        renderAdminUsers();
        if (currentUser && currentUser.email === user.email) updateBalanceUI();
    };
    showModal('adminEditBalanceModal');
}
function renderAdminProducts() {
    const container = document.getElementById('adminProductsList');
    if (!container) return;
    if (window.products.length === 0) {
        container.innerHTML = '<div class="empty-msg">Товары отсутствуют. Добавьте первый товар.</div>';
        return;
    }
    container.innerHTML = window.products.map(p => `
        <div class="admin-product-item" data-id="${p.id}">
            <span>${p.icon} ${p.name} — ${p.price} (${p.category})</span>
            <button class="delete-product-btn" data-id="${p.id}">🗑️ Удалить</button>
        </div>
    `).join('');
    document.querySelectorAll('.delete-product-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            deleteProduct(id);
        });
    });
}
function deleteProduct(productId) {
    if (!confirm('Вы уверены, что хотите удалить этот товар? Это действие необратимо.')) return;
    const index = window.products.findIndex(p => p.id === productId);
    if (index !== -1) {
        window.products.splice(index, 1);
        saveProducts();
        if (document.getElementById('adminProductsList')) renderAdminProducts();
        if (document.getElementById('carouselTrack')) rebuildCarousel();
        if (window.location.pathname.includes('catalog.html')) renderCatalog(currentCatalogCategory);
        alert('Товар удалён');
    }
}
function renderAdminOrders() {
    const container = document.getElementById('adminOrdersContainer');
    if (!container) return;
    const orders = getAllOrders().filter(o => o.status === 'pending');
    if (!orders.length) { container.innerHTML = '<div class="empty-msg">Нет ожидающих заказов</div>'; return; }
    container.innerHTML = orders.map(order => `<div class="admin-order-card"><div><strong>${order.productName}</strong> — ${order.productPrice}</div><div>Пользователь: ${order.userEmail}</div><div>Дата: ${order.date}</div><button class="admin-chat-btn" data-order-id="${order.id}">💬 Чат и выдача</button></div>`).join('');
    document.querySelectorAll('.admin-chat-btn').forEach(btn => btn.addEventListener('click', () => openAdminChat(parseInt(btn.dataset.orderId))));
}
function openAdminChat(orderId) {
    const order = getOrders().find(o => o.id === orderId);
    if (!order) return;
    let modal = document.getElementById('adminChatModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'adminChatModal';
        modal.className = 'modal';
        modal.innerHTML = `<div class="modal-content chat-modal-content"><span class="close-modal">&times;</span><h3>Чат с <span id="adminChatUser"></span> по заказу <span id="adminChatProduct"></span></h3><div id="adminChatMessages" class="chat-messages"></div><input type="text" id="adminKeyInput" placeholder="Ключ/ссылка для выдачи"><textarea id="adminChatMessageText" rows="2" placeholder="Сообщение..."></textarea><button id="adminSendMessageBtn">Отправить сообщение</button><button id="adminDeliverBtn" class="deliver-btn">✅ Выдать товар</button></div>`;
        document.body.appendChild(modal);
        modal.querySelector('.close-modal').onclick = () => closeModal('adminChatModal');
        window.onclick = (e) => { if (e.target === modal) closeModal('adminChatModal'); };
    }
    document.getElementById('adminChatUser').innerText = order.userEmail;
    document.getElementById('adminChatProduct').innerText = order.productName;
    renderAdminChatMessages(order);
    const sendBtn = document.getElementById('adminSendMessageBtn');
    const newSend = sendBtn.cloneNode(true);
    sendBtn.parentNode.replaceChild(newSend, sendBtn);
    newSend.onclick = () => {
        const text = document.getElementById('adminChatMessageText').value.trim();
        if (!text) return;
        addChatMessage(order.id, 'admin', text);
        document.getElementById('adminChatMessageText').value = '';
        renderAdminChatMessages(getOrders().find(o => o.id === order.id));
    };
    const deliverBtn = document.getElementById('adminDeliverBtn');
    const newDeliver = deliverBtn.cloneNode(true);
    deliverBtn.parentNode.replaceChild(newDeliver, deliverBtn);
    newDeliver.onclick = () => {
        const key = document.getElementById('adminKeyInput').value.trim();
        if (!key) { alert('Введите ключ'); return; }
        deliverOrder(order.id, key);
        alert('Товар выдан!');
        closeModal('adminChatModal');
        renderAdminOrders();
        if (window.location.pathname.includes('purchases.html')) renderUserOrders();
    };
    showModal('adminChatModal');
}
function renderAdminChatMessages(order) {
    const container = document.getElementById('adminChatMessages');
    if (!container) return;
    container.innerHTML = '';
    order.chat.forEach(msg => { const div = document.createElement('div'); div.className = `chat-message ${msg.sender}`; div.innerHTML = `<strong>${msg.sender === 'user' ? 'Пользователь' : 'Вы'}:</strong> ${msg.text}<br><small>${msg.timestamp}</small>`; container.appendChild(div); });
    container.scrollTop = container.scrollHeight;
}
function renderAdminTickets() {
    const container = document.getElementById('adminTicketsContainer');
    if (!container) return;
    const tickets = getTickets().sort((a,b) => b.id - a.id);
    if (!tickets.length) { container.innerHTML = '<div class="empty-msg">Нет обращений в поддержку.</div>'; return; }
    container.innerHTML = tickets.map(ticket => `<div class="admin-ticket-card"><div><strong>#${ticket.id}</strong> от ${ticket.userName} (${ticket.userEmail})</div><div>Статус: ${ticket.status === 'open' ? '🟢 Открыт' : '🔴 Закрыт'}</div><div>Создан: ${ticket.createdAt}</div>${ticket.closedAt ? `<div>Закрыт: ${ticket.closedAt}</div>` : ''}<div class="ticket-actions"><button class="admin-ticket-chat-btn" data-ticket-id="${ticket.id}">💬 Открыть чат</button>${ticket.status === 'open' ? `<button class="admin-ticket-close-btn" data-ticket-id="${ticket.id}">🔒 Закрыть тикет</button>` : ''}</div></div>`).join('');
    document.querySelectorAll('.admin-ticket-chat-btn').forEach(btn => btn.addEventListener('click', () => openAdminTicketChat(parseInt(btn.dataset.ticketId))));
    document.querySelectorAll('.admin-ticket-close-btn').forEach(btn => btn.addEventListener('click', () => { if (confirm('Закрыть тикет?')) { closeTicket(parseInt(btn.dataset.ticketId)); renderAdminTickets(); if (window.location.pathname.includes('my-tickets.html')) renderUserTickets(); } }));
}
function openAdminTicketChat(ticketId) {
    const ticket = getTickets().find(t => t.id === ticketId);
    if (!ticket) return;
    let modal = document.getElementById('adminTicketChatModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'adminTicketChatModal';
        modal.className = 'modal';
        modal.innerHTML = `<div class="modal-content chat-modal-content"><span class="close-modal">&times;</span><h3>Тикет #<span id="ticketIdSpan"></span> от <span id="ticketUserSpan"></span></h3><div id="ticketChatMessages" class="chat-messages"></div><textarea id="ticketChatMessageText" rows="2" placeholder="Ответ пользователю..."></textarea><button id="ticketSendMessageBtn">Отправить</button></div>`;
        document.body.appendChild(modal);
        modal.querySelector('.close-modal').onclick = () => closeModal('adminTicketChatModal');
        window.onclick = (e) => { if (e.target === modal) closeModal('adminTicketChatModal'); };
    }
    document.getElementById('ticketIdSpan').innerText = ticket.id;
    document.getElementById('ticketUserSpan').innerText = `${ticket.userName} (${ticket.userEmail})`;
    renderTicketMessages(ticket);
    const sendBtn = document.getElementById('ticketSendMessageBtn');
    const newSend = sendBtn.cloneNode(true);
    sendBtn.parentNode.replaceChild(newSend, sendBtn);
    newSend.onclick = () => {
        const text = document.getElementById('ticketChatMessageText').value.trim();
        if (!text) return;
        if (addTicketMessage(ticket.id, 'admin', text)) { document.getElementById('ticketChatMessageText').value = ''; renderTicketMessages(getTickets().find(t => t.id === ticket.id)); if (window.location.pathname.includes('my-tickets.html')) renderUserTickets(); } else alert('Тикет закрыт, сообщение не отправлено.');
    };
    showModal('adminTicketChatModal');
}
function renderTicketMessages(ticket) {
    const container = document.getElementById('ticketChatMessages');
    if (!container) return;
    container.innerHTML = '';
    ticket.messages.forEach(msg => { const div = document.createElement('div'); div.className = `chat-message ${msg.sender}`; div.innerHTML = `<strong>${msg.sender === 'user' ? 'Пользователь' : 'Администратор'}:</strong> ${msg.text}<br><small>${msg.timestamp}</small>`; container.appendChild(div); });
    container.scrollTop = container.scrollHeight;
}
function renderAdminTopupRequests() {
    const container = document.getElementById('adminTopupRequestsContainer');
    if (!container) return;
    const requests = getPendingTopupRequests();
    if (!requests.length) { container.innerHTML = '<div class="empty-msg">Нет заявок на пополнение.</div>'; return; }
    container.innerHTML = requests.map(req => `<div class="admin-topup-request"><div><strong>${req.amount} ₽</strong> от ${req.userEmail}</div><div>Создана: ${req.createdAt}</div><button class="approve-topup-btn" data-request-id="${req.id}">✅ Подтвердить пополнение</button></div>`).join('');
    document.querySelectorAll('.approve-topup-btn').forEach(btn => btn.addEventListener('click', () => { const id = parseInt(btn.dataset.requestId); if (confirm('Подтвердить пополнение?')) { approveTopupRequest(id); renderAdminTopupRequests(); if (window.location.pathname.includes('purchases.html')) renderUserOrders(); alert('Заявка подтверждена'); } }));
}

// ---------- ОБРАБОТЧИК ФОРМЫ ПОДДЕРЖКИ ----------
function setupSupportForm() {
    const sendBtn = document.getElementById('sendSupportBtn');
    if (!sendBtn) return;
    sendBtn.addEventListener('click', () => {
        const name = document.getElementById('supportName').value.trim();
        const email = document.getElementById('supportEmail').value.trim();
        const msg = document.getElementById('supportMsg').value.trim();
        if (!name || !email || !msg) { alert('Заполните все поля'); return; }
        let userEmail = currentUser ? currentUser.email : email;
        let userName = currentUser ? currentUser.name : name;
        createTicket(userEmail, userName, msg);
        alert(`✅ Обращение #${Date.now()} принято!`);
        document.getElementById('supportName').value = '';
        document.getElementById('supportEmail').value = '';
        document.getElementById('supportMsg').value = '';
        if (window.location.pathname.includes('my-tickets.html')) renderUserTickets();
    });
}

// ---------- ВИДЕОПЛЕЕР ----------
class SimulatedMediaPlayer {
    constructor(tracks, storagePrefix, elements) {
        this.tracks = tracks;
        this.currentIndex = 0;
        this.currentTime = 0;
        this.isPlaying = false;
        this.timer = null;
        this.storageIndex = storagePrefix + '_idx';
        this.storageTime = storagePrefix + '_time';
        this.elements = elements;
        this.loadFromStorage();
        this.renderPlaylist();
        this.updateUI();
        this.attachEvents();
    }
    loadFromStorage() {
        let idx = localStorage.getItem(this.storageIndex);
        if (idx && idx >= 0 && idx < this.tracks.length) this.currentIndex = parseInt(idx);
        let tm = localStorage.getItem(this.storageTime);
        if (tm) this.currentTime = Math.min(parseFloat(tm), this.tracks[this.currentIndex].durationSec);
    }
    save() { localStorage.setItem(this.storageIndex, this.currentIndex); localStorage.setItem(this.storageTime, this.currentTime); }
    updateUI() {
        let t = this.tracks[this.currentIndex];
        if (this.elements.nameEl) this.elements.nameEl.innerText = t.name;
        if (this.elements.artistEl && t.artist) this.elements.artistEl.innerText = t.artist;
        if (this.elements.durationEl) this.elements.durationEl.innerText = t.displayDur;
        if (this.elements.timeEl) this.elements.timeEl.innerText = this._formatTime(this.currentTime);
        if (this.elements.progressEl) { this.elements.progressEl.max = t.durationSec; this.elements.progressEl.value = this.currentTime; }
        if (this.elements.playPauseBtn) this.elements.playPauseBtn.innerText = this.isPlaying ? "⏸" : "▶";
        this._highlightPlaylist();
    }
    _formatTime(sec) { let m = Math.floor(sec/60), s = Math.floor(sec%60); return `${m}:${s<10?'0'+s:s}`; }
    _highlightPlaylist() { if (!this.elements.playlist) return; const items = this.elements.playlist.querySelectorAll('.playlist-item'); items.forEach((item, i) => i === this.currentIndex ? item.classList.add('active') : item.classList.remove('active')); }
    renderPlaylist() {
        if (!this.elements.playlist) return;
        this.elements.playlist.innerHTML = '';
        this.tracks.forEach((t, idx) => { const div = document.createElement('div'); div.className = 'playlist-item'; div.innerHTML = `<span>🎬 ${t.name}</span><span>${t.displayDur}</span>`; div.addEventListener('click', () => this.switchTo(idx)); this.elements.playlist.appendChild(div); });
        this._highlightPlaylist();
    }
    switchTo(idx) { if (this.isPlaying) this.stopPlayback(); this.currentIndex = idx; this.currentTime = 0; this.isPlaying = false; this.save(); this.updateUI(); }
    startPlayback() { if (this.timer) clearInterval(this.timer); this.timer = setInterval(() => { if (this.isPlaying) { const maxDur = this.tracks[this.currentIndex].durationSec; if (this.currentTime < maxDur) { this.currentTime++; this.updateUI(); this.save(); if (this.currentTime >= maxDur) this.next(); } else this.next(); } }, 1000); }
    stopPlayback() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
    togglePlay() { this.isPlaying ? (this.isPlaying=false, this.stopPlayback()) : (this.isPlaying=true, this.startPlayback()); this.updateUI(); this.save(); }
    next() { this.switchTo((this.currentIndex+1) % this.tracks.length); }
    prev() { this.switchTo((this.currentIndex-1+this.tracks.length) % this.tracks.length); }
    setTime(sec) { this.currentTime = Math.min(sec, this.tracks[this.currentIndex].durationSec); this.updateUI(); this.save(); }
    attachEvents() { if (this.elements.prevBtn) this.elements.prevBtn.addEventListener('click', () => this.prev()); if (this.elements.nextBtn) this.elements.nextBtn.addEventListener('click', () => this.next()); if (this.elements.playPauseBtn) this.elements.playPauseBtn.addEventListener('click', () => this.togglePlay()); if (this.elements.progressEl) this.elements.progressEl.addEventListener('input', (e) => this.setTime(parseFloat(e.target.value))); }
}

// ---------- ИНИЦИАЛИЗАЦИЯ СТРАНИЦ ----------
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    ensureAdmin();
    loadCurrentUser();
    setupSupportForm();
    setupTopupHandlers();

    const authBtn = document.getElementById('authBtn');
    if (authBtn) authBtn.addEventListener('click', () => currentUser ? logout() : showModal('authModal', 'login'));
    const topUpBtn = document.getElementById('topUpBtn');
    if (topUpBtn) topUpBtn.addEventListener('click', () => currentUser ? showTopupModal() : (alert('Сначала войдите'), showModal('authModal', 'login')));
    
    const closeAuth = document.querySelector('#authModal .close-modal');
    if (closeAuth) closeAuth.addEventListener('click', () => closeModal('authModal'));
    const authForm = document.getElementById('authForm');
    if (authForm) authForm.addEventListener('submit', handleAuthSubmit);
    const closeTopupAmount = document.getElementById('closeTopupAmountModal');
    if (closeTopupAmount) closeTopupAmount.addEventListener('click', () => closeModal('topupAmountModal'));
    const closeTopupBank = document.getElementById('closeTopupBankModal');
    if (closeTopupBank) closeTopupBank.addEventListener('click', () => closeModal('topupBankModal'));
    const closeProduct = document.getElementById('closeProductModal');
    if (closeProduct) closeProduct.addEventListener('click', () => closeModal('productModal'));
    const closeAdminBalance = document.getElementById('closeAdminBalanceModal');
    if (closeAdminBalance) closeAdminBalance.addEventListener('click', () => closeModal('adminEditBalanceModal'));
    window.addEventListener('click', (e) => { if (e.target.classList.contains('modal')) closeModal(e.target.id); });
    
    // Карусель
    if (document.getElementById('carouselTrack')) {
        rebuildCarousel();
        document.getElementById('carouselPrevBtn')?.addEventListener('click', () => document.getElementById('carouselTrack').scrollBy({ left: -260, behavior: 'smooth' }));
        document.getElementById('carouselNextBtn')?.addEventListener('click', () => document.getElementById('carouselTrack').scrollBy({ left: 260, behavior: 'smooth' }));
    }
    const buyBtn = document.getElementById('buyProductBtn');
    if (buyBtn) buyBtn.addEventListener('click', () => { const title = document.getElementById('selectedProductTitle')?.innerText; const product = window.products.find(p => p.name === title); if (product) attemptPurchase(product); });
    
    // Каталог
    if (document.getElementById('catalogGrid')) {
        const categoryBtns = document.querySelectorAll('.category-btn');
        categoryBtns.forEach(btn => btn.addEventListener('click', () => { categoryBtns.forEach(b => b.classList.remove('active')); btn.classList.add('active'); currentCatalogCategory = btn.dataset.category; renderCatalog(currentCatalogCategory); }));
        renderCatalog(currentCatalogCategory);
    }
    
    // Страницы
    if (window.location.pathname.includes('purchases.html')) renderUserOrders();
    if (window.location.pathname.includes('my-tickets.html')) renderUserTickets();
    if (window.location.pathname.includes('admin.html')) {
        if (currentUser && currentUser.role === 'admin') {
            renderAdminUsers();
            renderAdminOrders();
            renderAdminTickets();
            renderAdminTopupRequests();
            renderAdminProducts();
            const addForm = document.getElementById('addProductForm');
            if (addForm) {
                addForm.addEventListener('submit', (e) => {
                    e.preventDefault();
                    const name = document.getElementById('prodName').value.trim();
                    const priceNum = parseInt(document.getElementById('prodPrice').value);
                    const desc = document.getElementById('prodDesc').value.trim();
                    const icon = document.getElementById('prodIcon').value.trim();
                    const category = document.getElementById('prodCategory').value;
                    if (!name || isNaN(priceNum) || !desc || !icon || !category) { alert('Заполните все поля'); return; }
                    const newId = Math.max(...window.products.map(p => p.id), 0) + 1;
                    window.products.push({ id: newId, name, price: `${priceNum} ₽`, priceNum, desc, icon, category });
                    saveProducts();
                    alert(`Товар "${name}" добавлен в категорию "${category}"!`);
                    addForm.reset();
                    renderAdminProducts();
                    rebuildCarousel();
                    if (window.location.pathname.includes('catalog.html')) renderCatalog(currentCatalogCategory);
                });
            }
        } else if (currentUser) { document.body.innerHTML = '<div class="app-container"><h2>Доступ запрещён</h2><a href="index.html">На главную</a></div>'; }
    }
    
    // Видеоплеер
    if (document.getElementById('videoPlaylist')) {
        const videoTracks = [
            { name: "Обзор: Скин-легенда", durationSec: 150, displayDur: "2:30" },
            { name: "Геймплейный трейлер", durationSec: 200, displayDur: "3:20" },
            { name: "Секретный контент", durationSec: 180, displayDur: "3:00" }
        ];
        new SimulatedMediaPlayer(videoTracks, 'video_demo', {
            nameEl: document.getElementById('currentVideoName'), timeEl: document.getElementById('videoCurrentTime'),
            durationEl: document.getElementById('videoDuration'), progressEl: document.getElementById('videoProgress'),
            playPauseBtn: document.getElementById('videoPlayPauseBtn'), prevBtn: document.getElementById('videoPrevBtn'),
            nextBtn: document.getElementById('videoNextBtn'), playlist: document.getElementById('videoPlaylist')
        });
    }
});