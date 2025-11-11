// ===== ОСНОВНЫЕ ФУНКЦИИ АВТОРИЗАЦИИ =====

// Проверка статуса авторизации
async function checkAuthStatus() {
    console.log('Проверка авторизации...');

    try {
        const response = await fetch('/auth/me', {
            method: 'GET',
            credentials: 'include',
            headers: {
                'Cache-Control': 'no-cache'
            }
        });

        console.log('Статус ответа:', response.status);

        if (response.ok) {
            const user = await response.json();
            console.log('Пользователь авторизован:', user.email);
            showUserSection(user);
            return true;
        } else {
            console.log('Пользователь не авторизован');
            showAuthSection();
            return false;
        }
    } catch (error) {
        console.error('Ошибка проверки авторизации:', error);
        showAuthSection();
        return false;
    }
}

// Показать секцию для авторизованных пользователей
function showUserSection(user) {
    const authSection = document.getElementById('authSection');
    const userSection = document.getElementById('userSection');

    if (authSection) authSection.style.display = 'none';
    if (userSection) userSection.style.display = 'flex';

    // Обновляем информацию о пользователе
    const userNameElement = document.querySelector('#userSection .user-name');
    if (userNameElement && user.full_name) {
        userNameElement.textContent = user.full_name;
    }
}

// Показать секцию для неавторизованных пользователей
function showAuthSection() {
    const authSection = document.getElementById('authSection');
    const userSection = document.getElementById('userSection');

    if (authSection) authSection.style.display = 'flex';
    if (userSection) userSection.style.display = 'none';
}

// Выход из системы
async function logout() {
    console.log('Выход из системы...');

    try {
        const response = await fetch('/auth/logout', {
            method: 'POST',
            credentials: 'include'
        });

        console.log('Статус ответа logout:', response.status);

        if (response.ok) {
            showNotification('Вы успешно вышли из системы', 'success');
            setTimeout(() => {
                window.location.href = '/';
            }, 1000);
        } else {
            throw new Error(`Ошибка выхода: ${response.status}`);
        }
    } catch (error) {
        console.error('Logout error:', error);
        showNotification('Ошибка при выходе из системы', 'error');
    }
}

// ===== ФУНКЦИИ ПОИСКА ОТЕЛЕЙ =====

// Установка дат по умолчанию
function setDefaultDates() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    document.getElementById('date_from').value = today.toISOString().split('T')[0];
    document.getElementById('date_to').value = tomorrow.toISOString().split('T')[0];
}

// Функция для быстрого поиска по популярным городам
function searchCity(city) {
    console.log('Выбран город:', city);

    // Устанавливаем значение в поле ввода
    const cityInput = document.getElementById('city');
    if (cityInput) {
        cityInput.value = city;
    }

    // Автоматически запускаем поиск через 0.5 секунды
    setTimeout(() => {
        const searchForm = document.getElementById('searchForm');
        if (searchForm) {
            const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
            searchForm.dispatchEvent(submitEvent);
        }
    }, 500);
}

// Обработчик формы поиска
document.getElementById('searchForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const city = document.getElementById('city').value.trim();
    const date_from = document.getElementById('date_from').value;
    const date_to = document.getElementById('date_to').value;

    if (!city) {
        showNotification('Пожалуйста, введите город для поиска', 'error');
        return;
    }

    if (date_from >= date_to) {
        showNotification('Дата выезда должна быть позже даты заезда', 'error');
        return;
    }

    // Проверяем авторизацию перед поиском
    const isAuthenticated = await checkAuthStatus();

    if (!isAuthenticated) {
        showNotification('Для поиска отелей необходимо войти в систему', 'warning');
        setTimeout(() => {
            window.location.href = '/login?return_url=' + encodeURIComponent(window.location.href);
        }, 2000);
        return;
    }

    // Показываем индикатор загрузки
    const searchBtn = document.querySelector('.search-btn');
    const originalText = searchBtn.innerHTML;
    searchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Поиск...';
    searchBtn.disabled = true;

    try {
        await searchHotels(city, date_from, date_to);
    } catch (error) {
        console.error('Search error:', error);
        showNotification('Ошибка при поиске отелей', 'error');
    } finally {
        // Восстанавливаем кнопку
        searchBtn.innerHTML = originalText;
        searchBtn.disabled = false;
    }
});

// Функция поиска отелей
async function searchHotels(city, date_from, date_to) {
    const resultsSection = document.getElementById('searchResults');
    const hotelsList = document.getElementById('hotelsList');
    const noResults = document.getElementById('noResults');
    const resultsCount = document.getElementById('resultsCount');

    // Показать секцию результатов
    resultsSection.style.display = 'block';
    noResults.style.display = 'none';

    // Показать загрузку
    hotelsList.innerHTML = `
        <div class="loading">
            <i class="fas fa-spinner fa-spin fa-2x"></i>
            <p>Ищем отели в ${city}...</p>
        </div>
    `;

    try {
        const response = await fetch(`/hotels/search?city=${encodeURIComponent(city)}&date_from=${date_from}&date_to=${date_to}`);

        if (!response.ok) {
            throw new Error('Ошибка при поиске отелей');
        }

        const hotels = await response.json();

        // Обновить счетчик результатов
        const totalHotels = hotels.length;
        const totalRooms = hotels.reduce((sum, hotel) => sum + (hotel.available_rooms?.length || 0), 0);

        if (resultsCount) {
            resultsCount.textContent = `Найдено отелей: ${totalHotels}, доступных номеров: ${totalRooms}`;
        }

        if (hotels.length === 0) {
            hotelsList.innerHTML = '';
            noResults.style.display = 'block';
            return;
        }

        // Отобразить отели
        displayHotels(hotels);

    } catch (error) {
        console.error('Ошибка поиска:', error);
        hotelsList.innerHTML = '';
        showNotification('Ошибка при поиске отелей. Попробуйте еще раз.', 'error');
    }
}

// Отображение найденных отелей
function displayHotels(hotels) {
    const hotelsList = document.getElementById('hotelsList');

    hotelsList.innerHTML = hotels.map(hotel => {
        const availableRooms = hotel.available_rooms || [];
        const minPrice = availableRooms.length > 0
            ? Math.min(...availableRooms.map(room => room.price))
            : 0;

        return `
            <div class="hotel-card">
                <div class="hotel-image">
                    <i class="fas fa-hotel"></i>
                </div>
                <div class="hotel-content">
                    <div class="hotel-header">
                        <h4>${hotel.name}</h4>
                        <div class="stars">${'⭐'.repeat(hotel.stars || 1)}</div>
                    </div>
                    <div class="hotel-location">
                        <i class="fas fa-map-marker-alt"></i>
                        ${hotel.city}, ${hotel.address}
                    </div>
                    <p class="hotel-description">${hotel.description || 'Комфортабельный отель с отличным сервисом'}</p>

                    ${availableRooms.length > 0 ? `
                        <div class="rooms-preview">
                            ${availableRooms.slice(0, 3).map(room => `
                                <span class="room-badge">
                                    ${room.room_type || 'Стандарт'} - ${room.price}₽
                                </span>
                            `).join('')}
                            ${availableRooms.length > 3 ? `<span class="room-badge">+${availableRooms.length - 3} еще</span>` : ''}
                        </div>
                    ` : ''}

                    <div class="hotel-actions">
                        <div class="hotel-price">
                            ${minPrice > 0 ? `
                                <span class="price-from">от </span>${minPrice}₽
                            ` : 'Нет доступных номеров'}
                        </div>
                        ${availableRooms.length > 0 ? `
                            <button class="view-hotel-btn" onclick="viewHotel(${hotel.id})">
                                Выбрать номер
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Просмотр деталей отеля
function viewHotel(hotelId) {
    window.location.href = `/hotel?id=${hotelId}`;
}

// ===== УВЕДОМЛЕНИЯ И ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =====

// Показать уведомление
function showNotification(message, type = 'info') {
    // Сначала удаляем существующие уведомления
    const existingNotifications = document.querySelectorAll('.custom-notification');
    existingNotifications.forEach(notification => notification.remove());

    const notification = document.createElement('div');
    notification.className = `notification ${type} custom-notification`;
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <i class="fas fa-${getNotificationIcon(type)}"></i>
            <div>${message}</div>
            <button onclick="this.parentElement.parentElement.remove()"
                    style="background: none; border: none; color: white; cursor: pointer; margin-left: auto;">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;

    notification.style.position = 'fixed';
    notification.style.top = '20px';
    notification.style.left = '50%';
    notification.style.transform = 'translateX(-50%)';
    notification.style.zIndex = '10000';
    notification.style.minWidth = '400px';
    notification.style.textAlign = 'center';

    document.body.appendChild(notification);

    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Получить иконку для уведомления
function getNotificationIcon(type) {
    const icons = {
        'success': 'check-circle',
        'error': 'exclamation-circle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle'
    };
    return icons[type] || 'info-circle';
}

// Показать уведомление о необходимости авторизации
function showAuthRequiredNotification() {
    showNotification('Для бронирования отелей необходимо войти в систему', 'warning');
}

// ===== ИНИЦИАЛИЗАЦИЯ ПРИ ЗАГРУЗКЕ СТРАНИЦЫ =====

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM загружен - инициализация главной страницы');

    // Проверяем авторизацию
    checkAuthStatus();

    // Устанавливаем даты по умолчанию
    setDefaultDates();

    // Обновляем интерфейс каждые 30 секунд (на случай изменения статуса)
    setInterval(checkAuthStatus, 30000);

    console.log('Главная страница инициализирована');
});

// ===== ОБРАБОТКА ОШИБОК =====

// Глобальный обработчик ошибок
window.addEventListener('error', function(e) {
    console.error('Global error:', e.error);
});

// Обработчик обещаний без catch
window.addEventListener('unhandledrejection', function(e) {
    console.error('Unhandled promise rejection:', e.reason);
});

// Функция для очистки просроченных кук (для отладки)
function clearExpiredCookies() {
    document.cookie = "booking_access_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    console.log('Куки очищены');
    showNotification('Куки очищены', 'info');
    setTimeout(() => {
        window.location.reload();
    }, 1000);
}

// ===== УТИЛИТЫ ДЛЯ ОТЛАДКИ =====

// Функция для проверки состояния API
async function checkAPIHealth() {
    try {
        const response = await fetch('/api/health');
        const data = await response.json();
        console.log('API Health:', data);
        return data;
    } catch (error) {
        console.error('API Health check failed:', error);
        return null;
    }
}

// Функция для проверки сессии
async function checkSession() {
    try {
        const response = await fetch('/api/session-check');
        const data = await response.json();
        console.log('Session check:', data);
        return data;
    } catch (error) {
        console.error('Session check failed:', error);
        return null;
    }
}

// Экспортируем функции для глобального использования
window.checkAuthStatus = checkAuthStatus;
window.logout = logout;
window.searchCity = searchCity;
window.viewHotel = viewHotel;
window.clearExpiredCookies = clearExpiredCookies;
window.checkAPIHealth = checkAPIHealth;
window.checkSession = checkSession;