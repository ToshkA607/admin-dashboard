/**
 * Панель администратора (Admin Dashboard)
 * Система контроля доступа (RBAC) и резервного копирования
 */

// ========== ИНИЦИАЛИЗАЦИЯ ==========

// Ключи для localStorage
const STORAGE_KEYS = {
    USERS: 'admin_users',
    ARTICLES: 'articles_data'
};

// Текущий пользователь
let currentUser = null;

// Текущая активная страница
let currentPage = 'dashboard';

// ID редактируемой статьи (для Update)
let editingArticleId = null;

// ID редактируемого пользователя
let editingUserId = null;

// ========== ИНИЦИАЛИЗАЦИЯ БАЗЫ ДАННЫХ ==========

function initDB() {
    if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
        const defaultUsers = [
            { id: 1, username: 'admin', password: '1234', role: 'admin' },
            { id: 2, username: 'editor', password: '0000', role: 'editor' }
        ];
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(defaultUsers));
        console.log('База пользователей создана');
    }
    
    if (!localStorage.getItem(STORAGE_KEYS.ARTICLES)) {
        const defaultArticles = [
            { id: 1, title: 'Добро пожаловать в CMS', content: 'Это ваша первая статья. Вы можете редактировать или удалять её.', author: 'admin', date: new Date().toLocaleDateString('ru-RU') },
            { id: 2, title: 'Как работает панель администратора', content: 'Используйте боковое меню для навигации между разделами.', author: 'admin', date: new Date().toLocaleDateString('ru-RU') }
        ];
        localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(defaultArticles));
        console.log('База статей создана');
    }
}

// ========== АВТОРИЗАЦИЯ (RBAC) ==========

function login(username, password) {
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS));
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        currentUser = { id: user.id, username: user.username, role: user.role };
        sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
        return true;
    }
    return false;
}

function logout() {
    sessionStorage.removeItem('currentUser');
    currentUser = null;
    showLoginScreen();
}

function checkAuth() {
    const savedUser = sessionStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showAdminPanel();
        applyRoleRestrictions();
        loadPage(currentPage);
        return true;
    } else {
        showLoginScreen();
        return false;
    }
}

function applyRoleRestrictions() {
    if (!currentUser) return;
    
    const usersMenuLink = document.getElementById('usersMenuLink');
    const allDeleteButtons = document.querySelectorAll('.btn-delete');
    
    if (currentUser.role === 'editor') {
        if (usersMenuLink) usersMenuLink.style.display = 'none';
        allDeleteButtons.forEach(btn => {
            btn.disabled = true;
            btn.title = 'У редактора нет прав на удаление';
        });
    } else {
        if (usersMenuLink) usersMenuLink.style.display = 'block';
        allDeleteButtons.forEach(btn => {
            btn.disabled = false;
        });
    }
}

// ========== ОТОБРАЖЕНИЕ ЭКРАНОВ ==========

function showLoginScreen() {
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('adminPanel').classList.add('hidden');
}

function showAdminPanel() {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('adminPanel').classList.remove('hidden');
    
    const welcomeMsg = document.getElementById('welcomeMessage');
    if (currentUser) {
        const roleIcon = currentUser.role === 'admin' ? '<i class="fas fa-crown" style="color: #f59e0b;"></i>' : '<i class="fas fa-edit" style="color: #3b82f6;"></i>';
        welcomeMsg.innerHTML = `${roleIcon} Добро пожаловать, ${currentUser.username} (${currentUser.role === 'admin' ? 'Администратор' : 'Редактор'})`;
    }
}

// ========== НАВИГАЦИЯ ==========

function loadPage(page) {
    currentPage = page;
    
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-page') === page) {
            link.classList.add('active');
        }
    });
    
    const contentArea = document.getElementById('mainContent');
    
    switch(page) {
        case 'dashboard':
            renderDashboard();
            break;
        case 'articles':
            renderArticlesPage();
            break;
        case 'users':
            if (currentUser.role === 'admin') {
                renderUsersPage();
            } else {
                renderDashboard();
            }
            break;
        case 'settings':
            renderSettingsPage();
            break;
        default:
            renderDashboard();
    }
}

// ========== DASHBOARD (Read) ==========

function renderDashboard() {
    const articles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ARTICLES)) || [];
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || [];
    
    const roleIcon = currentUser.role === 'admin' ? '<i class="fas fa-crown"></i>' : '<i class="fas fa-edit"></i>';
    const roleText = currentUser.role === 'admin' ? 'Администратор' : 'Редактор';
    
    const html = `
        <div class="dashboard-stats">
            <div class="stat-card">
                <i class="fas fa-newspaper" style="font-size: 32px; color: #3b82f6;"></i>
                <h3>Всего статей</h3>
                <div class="stat-number">${articles.length}</div>
            </div>
            <div class="stat-card">
                <i class="fas fa-users" style="font-size: 32px; color: #10b981;"></i>
                <h3>Пользователей</h3>
                <div class="stat-number">${users.length}</div>
            </div>
            <div class="stat-card">
                ${roleIcon}
                <h3>Ваша роль</h3>
                <div class="stat-number">${roleText}</div>
            </div>
        </div>
        <div class="table-container">
            <h3 style="padding: 20px 20px 0;"><i class="fas fa-history"></i> Последние статьи</h3>
            <table class="data-table">
                <thead>
                    <tr><th>ID</th><th>Заголовок</th><th>Автор</th><th>Дата</th></tr>
                </thead>
                <tbody>
                    ${articles.slice(0, 5).map(article => `
                        <tr>
                            <td>${article.id}</td>
                            <td><strong>${escapeHtml(article.title)}</strong></td>
                            <td><i class="fas fa-user"></i> ${article.author}</td>
                            <td><i class="far fa-calendar-alt"></i> ${article.date}</td>
                        </tr>
                    `).join('')}
                    ${articles.length === 0 ? '<tr><td colspan="4" style="text-align: center;"><i class="fas fa-inbox"></i> Нет статей</td></tr>' : ''}
                </tbody>
            </table>
        </div>
    `;
    
    document.getElementById('mainContent').innerHTML = html;
}

// ========== CRUD ДЛЯ СТАТЕЙ ==========

function renderArticlesPage() {
    const articles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ARTICLES)) || [];
    
    const html = `
        <div class="table-container">
            <button class="btn-add" id="addArticleBtn"><i class="fas fa-plus"></i> Добавить статью</button>
            <table class="data-table">
                <thead>
                    <tr><th>ID</th><th>Заголовок</th><th>Содержание</th><th>Автор</th><th>Дата</th><th>Действия</th></tr>
                </thead>
                <tbody>
                    ${articles.map(article => `
                        <tr>
                            <td>${article.id}</td>
                            <td><strong>${escapeHtml(article.title)}</strong></td>
                            <td>${escapeHtml(article.content.substring(0, 50))}${article.content.length > 50 ? '...' : ''}</td>
                            <td><i class="fas fa-user"></i> ${article.author}</td>
                            <td><i class="far fa-calendar-alt"></i> ${article.date}</td>
                            <td>
                                <button class="btn-edit" data-id="${article.id}"><i class="fas fa-edit"></i> Редактировать</button>
                                <button class="btn-delete" data-id="${article.id}" ${currentUser.role === 'editor' ? 'disabled' : ''}><i class="fas fa-trash-alt"></i> Удалить</button>
                            </td>
                        </tr>
                    `).join('')}
                    ${articles.length === 0 ? '<tr><td colspan="6" style="text-align: center;"><i class="fas fa-inbox"></i> Нет статей. Создайте первую!</td></tr>' : ''}
                </tbody>
            </table>
        </div>
    `;
    
    document.getElementById('mainContent').innerHTML = html;
    
    document.getElementById('addArticleBtn')?.addEventListener('click', () => openArticleModal());
    document.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', () => openArticleModal(parseInt(btn.dataset.id)));
    });
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', () => deleteArticle(parseInt(btn.dataset.id)));
    });
}

function openArticleModal(articleId = null) {
    editingArticleId = articleId;
    const modal = document.getElementById('articleModal');
    const title = document.getElementById('modalTitle');
    const idField = document.getElementById('articleId');
    const titleField = document.getElementById('articleTitle');
    const contentField = document.getElementById('articleContent');
    
    if (articleId) {
        const articles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ARTICLES));
        const article = articles.find(a => a.id === articleId);
        if (article) {
            title.innerHTML = '<i class="fas fa-edit"></i> Редактировать статью';
            idField.value = article.id;
            titleField.value = article.title;
            contentField.value = article.content;
        }
    } else {
        title.innerHTML = '<i class="fas fa-plus"></i> Добавить статью';
        idField.value = '';
        titleField.value = '';
        contentField.value = '';
    }
    
    modal.classList.remove('hidden');
}

function saveArticle(event) {
    event.preventDefault();
    
    const id = parseInt(document.getElementById('articleId').value);
    const title = document.getElementById('articleTitle').value.trim();
    const content = document.getElementById('articleContent').value.trim();
    
    if (!title || !content) {
        alert('<i class="fas fa-exclamation-triangle"></i> Заполните все поля');
        return;
    }
    
    let articles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ARTICLES));
    
    if (id) {
        const index = articles.findIndex(a => a.id === id);
        if (index !== -1) {
            articles[index] = { ...articles[index], title, content };
            alert('<i class="fas fa-check-circle"></i> Статья обновлена!');
        }
    } else {
        const newArticle = {
            id: Date.now(),
            title: title,
            content: content,
            author: currentUser.username,
            date: new Date().toLocaleDateString('ru-RU')
        };
        articles.push(newArticle);
        alert('<i class="fas fa-check-circle"></i> Статья добавлена!');
    }
    
    localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(articles));
    closeModal('articleModal');
    renderArticlesPage();
    applyRoleRestrictions();
}

function deleteArticle(id) {
    if (currentUser.role === 'editor') {
        alert('<i class="fas fa-ban"></i> У вас нет прав на удаление статей');
        return;
    }
    
    if (confirm('<i class="fas fa-trash-alt"></i> Вы уверены, что хотите удалить эту статью?')) {
        let articles = JSON.parse(localStorage.getItem(STORAGE_KEYS.ARTICLES));
        articles = articles.filter(a => a.id !== id);
        localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(articles));
        alert('<i class="fas fa-check-circle"></i> Статья удалена!');
        renderArticlesPage();
        applyRoleRestrictions();
    }
}

// ========== CRUD ДЛЯ ПОЛЬЗОВАТЕЛЕЙ ==========

function renderUsersPage() {
    if (currentUser.role !== 'admin') {
        renderDashboard();
        return;
    }
    
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || [];
    
    const html = `
        <div class="table-container">
            <button class="btn-add" id="addUserBtn"><i class="fas fa-user-plus"></i> Добавить пользователя</button>
            <table class="data-table">
                <thead>
                    <tr><th>ID</th><th>Логин</th><th>Роль</th><th>Действия</th></tr>
                </thead>
                <tbody>
                    ${users.map(user => `
                        <tr>
                            <td>${user.id}</td>
                            <td><i class="fas fa-user"></i> ${escapeHtml(user.username)}</td>
                            <td>${user.role === 'admin' ? '<i class="fas fa-crown" style="color: #f59e0b;"></i> Администратор' : '<i class="fas fa-edit" style="color: #3b82f6;"></i> Редактор'}</td>
                            <td>
                                <button class="btn-edit" data-id="${user.id}"><i class="fas fa-edit"></i> Редактировать</button>
                                <button class="btn-delete" data-id="${user.id}" ${user.id === currentUser.id ? 'disabled' : ''}><i class="fas fa-trash-alt"></i> Удалить</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    document.getElementById('mainContent').innerHTML = html;
    
    document.getElementById('addUserBtn')?.addEventListener('click', () => openUserModal());
    document.querySelectorAll('#mainContent .btn-edit').forEach(btn => {
        btn.addEventListener('click', () => openUserModal(parseInt(btn.dataset.id)));
    });
    document.querySelectorAll('#mainContent .btn-delete').forEach(btn => {
        btn.addEventListener('click', () => deleteUser(parseInt(btn.dataset.id)));
    });
}

function openUserModal(userId = null) {
    editingUserId = userId;
    const modal = document.getElementById('userModal');
    const title = document.getElementById('userModalTitle');
    const idField = document.getElementById('userId');
    const loginField = document.getElementById('userLogin');
    const passwordField = document.getElementById('userPassword');
    const roleField = document.getElementById('userRole');
    
    if (userId) {
        const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS));
        const user = users.find(u => u.id === userId);
        if (user) {
            title.innerHTML = '<i class="fas fa-edit"></i> Редактировать пользователя';
            idField.value = user.id;
            loginField.value = user.username;
            passwordField.value = '';
            roleField.value = user.role;
        }
    } else {
        title.innerHTML = '<i class="fas fa-user-plus"></i> Добавить пользователя';
        idField.value = '';
        loginField.value = '';
        passwordField.value = '';
        roleField.value = 'editor';
    }
    
    modal.classList.remove('hidden');
}

function saveUser(event) {
    event.preventDefault();
    
    const id = parseInt(document.getElementById('userId').value);
    const username = document.getElementById('userLogin').value.trim();
    const password = document.getElementById('userPassword').value;
    const role = document.getElementById('userRole').value;
    
    if (!username) {
        alert('<i class="fas fa-exclamation-triangle"></i> Введите логин');
        return;
    }
    
    let users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS));
    
    if (id) {
        const index = users.findIndex(u => u.id === id);
        if (index !== -1) {
            if (password) {
                users[index] = { ...users[index], username, password, role };
            } else {
                users[index] = { ...users[index], username, role };
            }
            alert('<i class="fas fa-check-circle"></i> Пользователь обновлён!');
        }
    } else {
        if (!password) {
            alert('<i class="fas fa-exclamation-triangle"></i> Введите пароль');
            return;
        }
        const newUser = {
            id: Date.now(),
            username: username,
            password: password,
            role: role
        };
        users.push(newUser);
        alert('<i class="fas fa-check-circle"></i> Пользователь добавлен!');
    }
    
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    closeModal('userModal');
    renderUsersPage();
}

function deleteUser(id) {
    if (id === currentUser.id) {
        alert('<i class="fas fa-ban"></i> Нельзя удалить самого себя');
        return;
    }
    
    if (confirm('<i class="fas fa-trash-alt"></i> Вы уверены, что хотите удалить этого пользователя?')) {
        let users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS));
        users = users.filter(u => u.id !== id);
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
        alert('<i class="fas fa-check-circle"></i> Пользователь удалён!');
        renderUsersPage();
    }
}

// ========== НАСТРОЙКИ ==========

function renderSettingsPage() {
    const html = `
        <div class="table-container">
            <div style="padding: 24px;">
                <h3><i class="fas fa-sliders-h"></i> Настройки системы</h3>
                <p style="margin: 16px 0; color: #64748b;"><i class="fas fa-info-circle"></i> Импорт/экспорт данных и управление бэкапами</p>
                
                <div style="display: flex; gap: 16px; flex-wrap: wrap;">
                    <button id="exportBackupBtn" class="btn-save" style="background: #3b82f6;"><i class="fas fa-download"></i> Экспорт бэкапа</button>
                    <button id="importBackupBtn" class="btn-save" style="background: #f59e0b;"><i class="fas fa-upload"></i> Импорт бэкапа</button>
                    <button id="clearDataBtn" class="btn-delete" style="background: #ef4444;"><i class="fas fa-trash-alt"></i> Очистить все данные</button>
                </div>
                
                <div style="margin-top: 24px; padding: 16px; background: #f8fafc; border-radius: 12px;">
                    <h4><i class="fas fa-info-circle"></i> Информация о системе</h4>
                    <p><i class="fas fa-code-branch"></i> <strong>Версия:</strong> 1.0.0</p>
                    <p>${currentUser.role === 'admin' ? '<i class="fas fa-crown"></i>' : '<i class="fas fa-edit"></i>'} <strong>Роль:</strong> ${currentUser.role === 'admin' ? 'Администратор' : 'Редактор'}</p>
                    <p><i class="fas fa-newspaper"></i> <strong>Всего статей:</strong> ${JSON.parse(localStorage.getItem(STORAGE_KEYS.ARTICLES) || '[]').length}</p>
                    <p><i class="fas fa-users"></i> <strong>Всего пользователей:</strong> ${JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]').length}</p>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('mainContent').innerHTML = html;
    
    document.getElementById('exportBackupBtn')?.addEventListener('click', exportBackup);
    document.getElementById('importBackupBtn')?.addEventListener('click', openImportModal);
    document.getElementById('clearDataBtn')?.addEventListener('click', clearAllData);
}

// ========== РЕЗЕРВНОЕ КОПИРОВАНИЕ ==========

function exportBackup() {
    const dump = {
        users: localStorage.getItem(STORAGE_KEYS.USERS),
        articles: localStorage.getItem(STORAGE_KEYS.ARTICLES),
        exportDate: new Date().toLocaleString('ru-RU'),
        exportedBy: currentUser.username
    };
    
    const jsonString = JSON.stringify(dump, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    alert('<i class="fas fa-check-circle"></i> Бэкап успешно создан!');
}

function openImportModal() {
    document.getElementById('importModal').classList.remove('hidden');
    document.getElementById('backupFile').value = '';
    document.getElementById('importError').classList.add('hidden');
}

function importBackup(file) {
    const reader = new FileReader();
    
    reader.onload = function(e) {
        try {
            const dump = JSON.parse(e.target.result);
            
            if (dump.users) {
                localStorage.setItem(STORAGE_KEYS.USERS, dump.users);
            }
            if (dump.articles) {
                localStorage.setItem(STORAGE_KEYS.ARTICLES, dump.articles);
            }
            
            alert('<i class="fas fa-check-circle"></i> Данные успешно восстановлены!');
            closeModal('importModal');
            location.reload();
            
        } catch (error) {
            document.getElementById('importError').innerHTML = '<i class="fas fa-exclamation-triangle"></i> Ошибка: неверный формат файла';
            document.getElementById('importError').classList.remove('hidden');
        }
    };
    
    reader.onerror = function() {
        document.getElementById('importError').innerHTML = '<i class="fas fa-exclamation-triangle"></i> Ошибка при чтении файла';
        document.getElementById('importError').classList.remove('hidden');
    };
    
    reader.readAsText(file);
}

function clearAllData() {
    if (confirm('<i class="fas fa-exclamation-triangle"></i> ВНИМАНИЕ! Это действие удалит ВСЕ данные. Продолжить?')) {
        if (confirm('<i class="fas fa-trash-alt"></i> Вы уверены? Данные будут удалены без возможности восстановления!')) {
            localStorage.removeItem(STORAGE_KEYS.USERS);
            localStorage.removeItem(STORAGE_KEYS.ARTICLES);
            initDB();
            alert('<i class="fas fa-check-circle"></i> Все данные очищены. Страница будет перезагружена.');
            location.reload();
        }
    }
}

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========

function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

function setupEventListeners() {
    document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        
        if (login(username, password)) {
            document.getElementById('loginError').classList.add('hidden');
            checkAuth();
        } else {
            document.getElementById('loginError').innerHTML = '<i class="fas fa-ban"></i> Неверный логин или пароль';
            document.getElementById('loginError').classList.remove('hidden');
        }
    });
    
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        logout();
    });
    
    document.querySelectorAll('.nav-link[data-page]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.getAttribute('data-page');
            if (page) loadPage(page);
        });
    });
    
    document.getElementById('backupBtn').addEventListener('click', exportBackup);
    
    document.querySelectorAll('.close-modal, .btn-cancel').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.modal').forEach(modal => {
                modal.classList.add('hidden');
            });
        });
    });
    
    document.getElementById('articleForm').addEventListener('submit', saveArticle);
    document.getElementById('userForm').addEventListener('submit', saveUser);
    
    document.getElementById('importConfirmBtn').addEventListener('click', () => {
        const fileInput = document.getElementById('backupFile');
        if (fileInput.files && fileInput.files[0]) {
            importBackup(fileInput.files[0]);
        } else {
            document.getElementById('importError').innerHTML = '<i class="fas fa-exclamation-triangle"></i> Выберите файл для восстановления';
            document.getElementById('importError').classList.remove('hidden');
        }
    });
    
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.add('hidden');
            }
        });
    });
}

// ========== ЗАПУСК ==========

initDB();
setupEventListeners();
checkAuth();