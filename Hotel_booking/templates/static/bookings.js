// ===== ОСНОВНЫЕ ФУНКЦИИ ДЛЯ СТРАНИЦЫ БРОНИРОВАНИЙ =====

// Загрузка бронирований пользователя
async function loadUserBookings() {
    const loading = document.getElementById('loadingBookings');
    const bookingsList = document.getElementById('bookingsList');
    const noBookings = document.getElementById('noBookings');

    try {
        console.log('Загрузка бронирований...');
        const response = await fetch('/api/bookings', {
            credentials: 'include'
        });

        console.log('Статус ответа:', response.status);

        if (!response.ok) {
            throw new Error('Ошибка загрузки бронирований: ' + response.status);
        }

        const bookings = await response.json();
        console.log('Полученные бронирования:', bookings);

        loading.style.display = 'none';

        if (!bookings || bookings.length === 0) {
            noBookings.style.display = 'block';
            updateBookingStats([]);
            return;
        }

        bookingsList.style.display = 'block';
        displayBookings(bookings);
        updateBookingStats(bookings);

    } catch (error) {
        console.error('Error loading bookings:', error);
        loading.style.display = 'none';
        noBookings.style.display = 'block';
        showNotification('Ошибка загрузки бронирований: ' + error.message, 'error');
    }
}

// Отображение бронирований
function displayBookings(bookings) {
    const bookingsList = document.getElementById('bookingsList');

    bookingsList.innerHTML = bookings.map(booking => `
        <div class="booking-card">
            <div class="booking-header">
                <div class="booking-title">
                    <h3>Бронирование #${booking.id}</h3>
                    <span class="booking-date">Создано: ${formatDate(booking.created_at)}</span>
                </div>
                <span class="booking-status status-${booking.status}">
                    ${getStatusText(booking.status)}
                </span>
            </div>

            <div class="booking-details">
                <div class="detail-row">
                    <div class="detail-item">
                        <i class="fas fa-hotel"></i>
                        <span>Номер: <strong>${booking.room_id}</strong></span>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-user"></i>
                        <span>ID пользователя: <strong>${booking.user_id}</strong></span>
                    </div>
                </div>

                <div class="detail-row">
                    <div class="detail-item">
                        <i class="fas fa-calendar-day"></i>
                        <span>Заезд: <strong>${formatDate(booking.start_date)}</strong></span>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-calendar-check"></i>
                        <span>Выезд: <strong>${formatDate(booking.end_date)}</strong></span>
                    </div>
                </div>

                <div class="detail-row">
                    <div class="detail-item">
                        <i class="fas fa-info-circle"></i>
                        <span>Статус: <strong>${getStatusText(booking.status)}</strong></span>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-moon"></i>
                        <span>Ночей: <strong>${calculateNights(booking.start_date, booking.end_date)}</strong></span>
                    </div>
                </div>
            </div>

            ${booking.status === 'active' ? `
            <div class="booking-actions">
                <button onclick="cancelBooking(${booking.id})" class="btn btn-danger">
                    <i class="fas fa-times"></i> Отменить бронирование
                </button>
                <button onclick="viewBookingDetails(${booking.id})" class="btn btn-secondary">
                    <i class="fas fa-eye"></i> Подробнее
                </button>
            </div>
            ` : ''}

            ${booking.status === 'completed' ? `
            <div class="booking-actions">
                <button onclick="viewBookingDetails(${booking.id})" class="btn btn-secondary">
                    <i class="fas fa-eye"></i> Подробнее
                </button>
                <button onclick="createReview(${booking.room_id})" class="btn">
                    <i class="fas fa-star"></i> Оставить отзыв
                </button>
            </div>
            ` : ''}

            ${booking.status === 'cancelled' ? `
            <div class="booking-actions">
                <button onclick="viewBookingDetails(${booking.id})" class="btn btn-secondary">
                    <i class="fas fa-eye"></i> Подробнее
                </button>
                <button onclick="rebook(${booking.room_id})" class="btn">
                    <i class="fas fa-redo"></i> Забронировать снова
                </button>
            </div>
            ` : ''}
        </div>
    `).join('');
}

// Обновление статистики бронирований
function updateBookingStats(bookings) {
    const total = bookings.length;
    const active = bookings.filter(b => b.status === 'active').length;
    const completed = bookings.filter(b => b.status === 'completed').length;

    document.getElementById('totalBookings').textContent = total;
    document.getElementById('activeBookings').textContent = active;
    document.getElementById('completedBookings').textContent = completed;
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

// Просмотр деталей бронирования
function viewBookingDetails(bookingId) {
    showNotification(`Детали бронирования #${bookingId} (функция в разработке)`, 'info');
}

// Создание отзыва
function createReview(roomId) {
    showNotification(`Создание отзыва для номера ${roomId} (функция в разработке)`, 'info');
}

// Повторное бронирование
function rebook(roomId) {
    showNotification(`Повторное бронирование номера ${roomId} (функция в разработке)`, 'info');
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

function calculateNights(startDate, endDate) {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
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

document.addEventListener('DOMContentLoaded', function() {
    console.log('Страница бронирований загружена');
    loadUserBookings();
});

// Экспортируем функции для глобального использования
window.loadUserBookings = loadUserBookings;
window.cancelBooking = cancelBooking;
window.viewBookingDetails = viewBookingDetails;
window.createReview = createReview;
window.rebook = rebook;
window.logout = logout;