class CompanyApp {
    constructor() {
        this.apiBaseUrl = 'http://localhost:8000';
        this.companiesContainer = document.getElementById('companies');
        this.loadingElement = document.getElementById('loading');
        this.errorElement = document.getElementById('error');
        this.noResultsElement = document.getElementById('noResults');
        this.refreshButton = document.getElementById('refreshLocation');
        this.cityFilter = document.getElementById('cityFilter');
        this.statusFilter = document.getElementById('statusFilter');
        
        this.currentLat = null;
        this.currentLng = null;
        
        this.init();
    }
    
    init() {
        // Добавляем обработчики событий
        this.refreshButton.addEventListener('click', () => this.getLocation());
        this.cityFilter.addEventListener('change', () => this.loadCompanies());
        this.statusFilter.addEventListener('change', () => this.loadCompanies());
        
        // Загружаем список городов и статусов
        this.loadCities();
        this.loadStatuses();
        
        // Получаем геолокацию при загрузке страницы
        this.getLocation();
    }
    
    getLocation() {
        if (!navigator.geolocation) {
            this.showError('Ваш браузер не поддерживает геолокацию.');
            return;
        }
        
        this.showLoading();
        this.hideError();
        this.hideNoResults();
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                this.currentLat = position.coords.latitude;
                this.currentLng = position.coords.longitude;
                this.loadCompanies();
            },
            (error) => {
                let errorMessage = 'Не удалось определить ваше местоположение.';
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        errorMessage = 'Доступ к геолокации запрещен. Разрешите доступ в настройках браузера.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMessage = 'Информация о местоположении недоступна.';
                        break;
                    case error.TIMEOUT:
                        errorMessage = 'Превышено время ожидания ответа.';
                        break;
                }
                this.showError(errorMessage);
            },
            { 
                enableHighAccuracy: true, 
                timeout: 10000, 
                maximumAge: 0 
            }
        );
    }
    
    async loadCompanies() {
        if (!this.currentLat || !this.currentLng) {
            return;
        }
        
        try {
            this.showLoading();
            this.hideError();
            this.hideNoResults();
            
            // Собираем параметры запроса
            const params = new URLSearchParams({
                lat: this.currentLat,
                lng: this.currentLng,
                limit: 50
            });
            
            // Добавляем фильтры, если они выбраны
            if (this.cityFilter.value) {
                params.append('city', this.cityFilter.value);
            }
            
            if (this.statusFilter.value) {
                params.append('status', this.statusFilter.value);
            }
            
            const url = `${this.apiBaseUrl}/companies?${params.toString()}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success && data.data && data.data.length > 0) {
                this.renderCompanies(data.data);
                this.hideLoading();
            } else {
                this.hideLoading();
                this.showNoResults();
            }
            
        } catch (error) {
            console.error('Error loading companies:', error);
            this.hideLoading();
            this.showError(`Ошибка при загрузке данных: ${error.message}`);
        }
    }
    
    async loadCities() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/cities`);
            const data = await response.json();
            
            if (data.success && data.data) {
                this.cityFilter.innerHTML = '<option value="">Все города</option>';
                data.data.forEach(city => {
                    const option = document.createElement('option');
                    option.value = city;
                    option.textContent = city;
                    this.cityFilter.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error loading cities:', error);
        }
    }
    
    async loadStatuses() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/statuses`);
            const data = await response.json();
            
            if (data.success && data.data) {
                this.statusFilter.innerHTML = '<option value="">Все статусы</option>';
                data.data.forEach(status => {
                    const option = document.createElement('option');
                    option.value = status;
                    option.textContent = status;
                    this.statusFilter.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error loading statuses:', error);
        }
    }
    
    renderCompanies(companies) {
        this.companiesContainer.innerHTML = '';
        
        companies.forEach(company => {
            const companyCard = document.createElement('div');
            companyCard.className = 'company-card';
            
            // Форматируем дату регистрации
            const registrationDate = company.registration_date 
                ? new Date(company.registration_date).toLocaleDateString('ru-RU')
                : 'Не указана';
            
            companyCard.innerHTML = `
                <h3 class="company-name">${this.escapeHtml(company.short_name)}</h3>
                <div class="company-inn">ИНН: ${this.escapeHtml(company.inn)}</div>
                <div class="company-address">
                    <strong>Адрес:</strong><br>
                    ${this.escapeHtml(company.address.address_full || 'Адрес не указан')}
                </div>
                <div class="company-info">
                    <div><strong>Статус:</strong> ${this.escapeHtml(company.status)}</div>
                    <div><strong>Дата регистрации:</strong> ${registrationDate}</div>
                    ${company.distance_km ? `<div class="company-distance">Расстояние: ${company.distance_km} км</div>` : ''}
                </div>
            `;
            
            this.companiesContainer.appendChild(companyCard);
        });
    }
    
    showLoading() {
        this.loadingElement.classList.remove('hidden');
    }
    
    hideLoading() {
        this.loadingElement.classList.add('hidden');
    }
    
    showError(message) {
        this.errorElement.textContent = message;
        this.errorElement.classList.remove('hidden');
    }
    
    hideError() {
        this.errorElement.classList.add('hidden');
    }
    
    showNoResults() {
        this.noResultsElement.classList.remove('hidden');
    }
    
    hideNoResults() {
        this.noResultsElement.classList.add('hidden');
    }
    
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Запускаем приложение после загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    new CompanyApp();
});
