// ===== ОСНОВНЫЕ ФУНКЦИИ ДЛЯ СТРАНИЦЫ ПРОФИЛЯ =====

// Загрузка данных профиля
async function loadUserProfile() {
    try {
        const response = await fetch('/auth/me', {
            credentials: 'include'
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки профиля');
        }

        const user = await response.json();
        displayUserProfile(user);

    } catch (error) {
        console.error('Ошибка загрузки профиля:', error);
        showNotification('Ошибка загрузки профиля', 'error');
    }
}

// Отображение профиля пользователя
function displayUserProfile(user) {
    console.log('Данные пользователя:', user);

    document.getElementById('userFullName').textContent = user.full_name || 'Не указано';
    document.getElementById('userEmail').textContent = user.email || 'Не указано';
    document.getElementById('userId').textContent = user.id || 'Не указано';
}

// Загрузка бронирований пользователя
async function loadUserBookings() {
    const loading = document.getElementById('loadingBookings');
    const bookingsList = document.getElementById('bookingsList');
    const noBookings = document.getElementById('noBookings');

    try {
        const response = await fetch('/api/bookings', {
            credentials: 'include'
        });

        if (!response.ok) {
            throw new Error('Ошибка загрузки бронирований');
        }

        const bookings = await response.json();
        console.log('Полученные бронирования:', bookings);

        loading.style.display = 'none';

        if (!bookings || bookings.length === 0) {
            noBookings.style.display = 'block';
            return;
        }

        bookingsList.style.display = 'block';
        displayBookings(bookings);

    } catch (error) {
        console.error('Error loading bookings:', error);
        loading.style.display = 'none';
        noBookings.style.display = 'block';
        showNotification('Ошибка загрузки бронирований', 'error');
    }
}

// Отображение бронирований в профиле
function displayBookings(bookings) {
    const bookingsList = document.getElementById('bookingsList');

    // Показываем только последние 3 бронирования
    const recentBookings = bookings.slice(0, 3);

    bookingsList.innerHTML = recentBookings.map(booking => `
        <div class="booking-item">
            <div class="booking-header">
                <h4>Бронирование #${booking.id}</h4>
                <span class="booking-status status-${booking.status}">
                    ${getStatusText(booking.status)}
                </span>
            </div>
            <div class="booking-info">
                <p><i class="fas fa-hotel"></i> Номер: ${booking.room_id}</p>
                <p><i class="fas fa-calendar"></i> ${formatDate(booking.start_date)} - ${formatDate(booking.end_date)}</p>
                <p><i class="fas fa-clock"></i> Создано: ${formatDateTime(booking.created_at)}</p>
            </div>
            ${booking.status === 'active' ? `
            <div class="booking-actions">
                <button onclick="cancelBooking(${booking.id})" class="btn btn-small btn-danger">
                    <i class="fas fa-times"></i> Отменить
                </button>
            </div>
            ` : ''}
        </div>
    `).join('');

    // Если бронирований больше 3, показываем ссылку на все
    if (bookings.length > 3) {
        bookingsList.innerHTML += `
            <div class="view-all-bookings">
                <a href="/bookings" class="btn btn-secondary">
                    <i class="fas fa-list"></i> Показать все бронирования (${bookings.length})
                </a>
            </div>
        `;
    }
}

// Отмена бронирования
async function cancelBooking(bookingId) {
    if (!confirm('Вы уверены, что хотите отменить это бронирование?')) {
        return;
    }

    try {
        const response = await fetch(`/api/bookings/${bookingId}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        if (response.ok) {
            showNotification('Бронирование успешно отменено', 'success');
            await loadUserBookings();
        } else {
            const error = await response.json();
            throw new Error(error.detail || 'Ошибка отмены бронирования');
        }
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

// ===== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =====

function getStatusText(status) {
    const statusMap = {
        'active': 'Активно',
        'cancelled': 'Отменено',
        'completed': 'Завершено'
    };
    return statusMap[status] || status;
}

function formatDate(dateString) {
    if (!dateString) return 'Не указано';
    return new Date(dateString).toLocaleDateString('ru-RU');
}

function formatDateTime(dateString) {
    if (!dateString) return 'Не указано';
    return new Date(dateString).toLocaleString('ru-RU');
}

function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    if (!notification) return;

    notification.textContent = message;
    notification.className = `notification ${type}`;
    notification.style.display = 'block';

    setTimeout(() => {
        notification.style.display = 'none';
    }, 5000);
}

// Выход из системы
async function logout() {
    try {
        const response = await fetch('/auth/logout', {
            method: 'POST',
            credentials: 'include'
        });

        if (response.ok) {
            showNotification('Вы успешно вышли из системы', 'success');
            setTimeout(() => {
                window.location.href = '/';
            }, 1500);
        } else {
            throw new Error('Ошибка при выходе');
        }
    } catch (error) {
        console.error('Logout error:', error);
        showNotification('Ошибка при выходе из системы', 'error');
    }
}

// ===== ИНИЦИАЛИЗАЦИЯ =====

document.addEventListener('DOMContentLoaded', async function() {
    console.log('Страница профиля загружена');
    await loadUserProfile();
    await loadUserBookings();
});

// Экспортируем функции для глобального использования
window.loadUserProfile = loadUserProfile;
window.loadUserBookings = loadUserBookings;
window.cancelBooking = cancelBooking;
window.logout = logout;