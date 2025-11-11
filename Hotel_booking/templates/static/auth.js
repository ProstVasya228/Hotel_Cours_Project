// Общие функции для аутентификации
document.addEventListener('DOMContentLoaded', function() {
    initializeAuthForms();
    setupPasswordStrength();
    setupRealTimeValidation();
});

// Инициализация форм
function initializeAuthForms() {
    // Форма входа
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Форма регистрации
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
}

// Валидация в реальном времени
function setupRealTimeValidation() {
    const emailInputs = document.querySelectorAll('input[type="email"]');
    emailInputs.forEach(input => {
        input.addEventListener('blur', validateEmail);
    });

    const passwordInput = document.getElementById('password');
    if (passwordInput) {
        passwordInput.addEventListener('input', validatePasswordMatch);
    }

    const confirmPasswordInput = document.getElementById('confirm_password');
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', validatePasswordMatch);
    }
}

// Валидация email
function validateEmail(e) {
    const input = e.target;
    const email = input.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (email && !emailRegex.test(email)) {
        showInputError(input, 'Введите корректный email адрес');
    } else {
        clearInputError(input);
    }
}

// Валидация совпадения паролей
function validatePasswordMatch() {
    const passwordInput = document.getElementById('password');
    const confirmInput = document.getElementById('confirm_password');

    if (!passwordInput || !confirmInput) return;

    if (confirmInput.value && passwordInput.value !== confirmInput.value) {
        showInputError(confirmInput, 'Пароли не совпадают');
    } else {
        clearInputError(confirmInput);
    }
}

// Показать ошибку поля
function showInputError(input, message) {
    clearInputError(input);
    input.style.borderColor = 'var(--error)';

    const errorDiv = document.createElement('div');
    errorDiv.className = 'input-error';
    errorDiv.style.color = 'var(--error)';
    errorDiv.style.fontSize = '0.8rem';
    errorDiv.style.marginTop = '0.25rem';
    errorDiv.textContent = message;

    input.parentNode.parentNode.appendChild(errorDiv);
}

// Очистить ошибку поля
function clearInputError(input) {
    input.style.borderColor = '';
    const errorDiv = input.parentNode.parentNode.querySelector('.input-error');
    if (errorDiv) {
        errorDiv.remove();
    }
}

// Обработка входа
async function handleLogin(e) {
    e.preventDefault();

    const form = e.target;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);

    // Валидация
    if (!data.email || !data.password) {
        showNotification('Заполните все обязательные поля', 'error');
        return;
    }

    const btn = form.querySelector('.auth-btn');
    setButtonLoading(btn, true);

    try {
        const response = await fetch('/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify(data)
        });

        if (response.ok) {
    showNotification('Вход выполнен успешно!', 'success');
    setTimeout(() => {
        const returnUrl = getReturnUrl();
        window.location.href = returnUrl;
    }, 1000);
}
    } catch (error) {
        console.error('Login error:', error);
        showNotification(error.message || 'Ошибка при входе в систему', 'error');
    } finally {
        setButtonLoading(btn, false);
    }
}

// Обработка регистрации
// Обработка регистрации
async function handleRegister(e) {
    e.preventDefault();

    const form = e.target;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);

    // Проверка паролей
    if (data.password !== data.confirm_password) {
        showNotification('Пароли не совпадают', 'error');
        return;
    }

    if (data.password.length < 6) {
        showNotification('Пароль должен содержать минимум 6 символов', 'error');
        return;
    }

    const btn = form.querySelector('.auth-btn');
    setButtonLoading(btn, true);

    try {
        const response = await fetch('/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });

        console.log('Статус ответа:', response.status);

        if (response.ok) {
            showNotification('Аккаунт успешно создан! Теперь вы можете войти.', 'success');
            setTimeout(() => {
                window.location.href = '/login';
            }, 2000);
        } else {
            const errorData = await response.json();
            throw new Error(errorData.detail || `Ошибка регистрации (статус: ${response.status})`);
        }
    } catch (error) {
        console.error('Register error:', error);
        showNotification(error.message || 'Ошибка при создании аккаунта', 'error');
    } finally {
        setButtonLoading(btn, false);
    }
}

// Управление состоянием кнопки
function setButtonLoading(btn, isLoading) {
    if (isLoading) {
        btn.disabled = true;
        btn.classList.add('loading');
    } else {
        btn.disabled = false;
        btn.classList.remove('loading');
    }
}

// Переключение видимости пароля
function togglePassword(fieldId) {
    const passwordInput = document.getElementById(fieldId);
    const icon = event.target.closest('.password-toggle').querySelector('i');

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        icon.className = 'fas fa-eye-slash';
    } else {
        passwordInput.type = 'password';
        icon.className = 'fas fa-eye';
    }
}

// Настройка индикатора силы пароля
function setupPasswordStrength() {
    const passwordInput = document.getElementById('password');
    if (!passwordInput) return;

    passwordInput.addEventListener('input', function() {
        const strengthFill = document.querySelector('.strength-fill');
        const strengthText = document.querySelector('.strength-text');

        if (!strengthFill || !strengthText) return;

        const password = this.value;
        let strength = 0;

        // Критерии силы пароля
        if (password.length >= 6) strength++;
        if (password.length >= 8) strength++;
        if (/[A-Z]/.test(password)) strength++;
        if (/[0-9]/.test(password)) strength++;
        if (/[^A-Za-z0-9]/.test(password)) strength++;

        // Ограничиваем максимальную силу
        strength = Math.min(strength, 4);

        const strengthMessages = [
            'Очень слабый',
            'Слабый',
            'Средний',
            'Хороший',
            'Отличный'
        ];

        const strengthColors = [
            'var(--error)',
            'var(--error)',
            'var(--warning)',
            'var(--accent)',
            'var(--success)'
        ];

        strengthFill.setAttribute('data-strength', strength);
        strengthText.textContent = strengthMessages[strength];
        strengthText.style.color = strengthColors[strength];
    });
}

// Показать уведомление
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    if (!notification) return;

    notification.textContent = message;
    notification.className = `notification ${type}`;
    notification.style.display = 'block';

    // Автоматическое скрытие
    setTimeout(() => {
        notification.style.display = 'none';
    }, 5000);

    // Возможность закрыть кликом
    notification.onclick = () => {
        notification.style.display = 'none';
    };
}
function getReturnUrl() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('return_url') || '/';
}