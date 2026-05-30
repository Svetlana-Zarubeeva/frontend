document.addEventListener('DOMContentLoaded', () => {
    console.log("=== APP STARTED - SERVER SIDE FILTERING ===");
    window.app = new CompanyApp();
});

class CompanyApp {
    constructor() {
        this.apiBaseUrl = 'http://localhost:8000';
        this.companiesContainer = document.getElementById('companies');
        this.loadingElement = document.getElementById('loading');
        this.errorElement = document.getElementById('error');
        this.noResultsElement = document.getElementById('noResults');
        this.refreshButton = document.getElementById('refreshLocation');
        this.cityFilter = document.getElementById('cityFilter');
        this.districtFilter = document.getElementById('districtFilter');
        this.statusFilter = document.getElementById('statusFilter');
        this.searchInput = document.getElementById('searchInput');
        
        this.currentLat = null;
        this.currentLng = null;
        this.companiesData = [];
        this.isDataLoaded = false;
        this.isLoading = false;
        this.searchTimeout = null;
        
        this.init();
    }
    
    init() {
        if (this.refreshButton) this.refreshButton.addEventListener('click', () => this.getLocation());
        if (this.cityFilter) this.cityFilter.addEventListener('change', () => this.loadCompanies()); // Изменено: перезагружаем данные с сервера
        if (this.districtFilter) this.districtFilter.addEventListener('change', () => this.loadCompanies()); // Изменено
        if (this.statusFilter) this.statusFilter.addEventListener('change', () => this.loadCompanies()); // Изменено
        
        if (this.searchInput) {
            this.searchInput.addEventListener('input', () => {
                clearTimeout(this.searchTimeout);
                this.searchTimeout = setTimeout(() => this.loadCompanies(), 300);
            });
        }
        
        this.loadCities();
        this.loadDistricts();
        this.loadStatuses();
        this.getLocation();
    }
    
    getLocation() {
        if (!navigator.geolocation) {
            this.showError('Геолокация не поддерживается.');
            return;
        }
        this.showLoading();
        this.hideError();
        this.hideNoResults();
        
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                this.currentLat = pos.coords.latitude;
                this.currentLng = pos.coords.longitude;
                this.loadCompanies();
            },
            (err) => {
                this.showError('Ошибка геолокации: ' + err.message);
                this.hideLoading();
            }
        );
    }
    
    async loadCompanies() {
        if (!this.currentLat || !this.currentLng) return;
        if (this.isLoading) return;
        
        this.isLoading = true;
        
        try {
            this.showLoading();
            this.hideError();
            this.hideNoResults();
            
            // Получаем текущие значения фильтров
            const city = this.cityFilter?.value || '';
            const district = this.districtFilter?.value || '';
            const status = this.statusFilter?.value || '';
            const search = this.searchInput?.value.trim() || '';

            // Формируем URL с параметрами для серверной фильтрации
            const params = new URLSearchParams({
                lat: this.currentLat,
                lng: this.currentLng,
                limit: 500, // Большой лимит, так как фильтр сузит выборку
                t: Date.now()
            });

            if (city) params.append('city', city);
            if (district) params.append('district', district);
            if (status) params.append('status', status);
            if (search) params.append('search', search);
            
            const url = `${this.apiBaseUrl}/companies?${params.toString()}`;
            console.log("Fetching with filters:", url);
            
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            
            const data = await response.json();
            
            if (data.success && Array.isArray(data.data)) {
                this.companiesData = data.data;
                this.isDataLoaded = true;
                
                // Отладка
                console.log(`Received ${this.companiesData.length} companies from server.`);
                if (this.companiesData.length > 0) {
                     console.log("First company city:", this.companiesData[0].address?.city);
                }

                // Рендерим сразу, так как сервер уже отфильтровал
                this.renderCompanies(this.companiesData);
            } else {
                this.showNoResults();
            }
        } catch (e) {
            console.error(e);
            this.showError('Ошибка загрузки: ' + e.message);
        } finally {
            this.isLoading = false;
            this.hideLoading();
        }
    }
    
    norm(s) {
        if (!s) return '';
        return String(s).replace(/\s+/g, ' ').trim().toLowerCase();
    }

    async loadDropdown(url, element) {
        if (!element) return;
        try {
            const res = await fetch(`${this.apiBaseUrl}${url}?t=${Date.now()}`);
            const data = await res.json();
            
            if (data?.success && Array.isArray(data.data)) {
                const defaultOpt = element.options[0];
                element.innerHTML = '';
                element.appendChild(defaultOpt);
                
                const seen = new Set();
                
                data.data.forEach(item => {
                    let val, text;
                    
                    if (item.id !== undefined && item.name !== undefined) {
                        val = item.id;
                        text = item.name;
                    } else if (typeof item === 'string') {
                        val = item;
                        text = item;
                    } else {
                        val = item.city || item.district || item.status || item.name || item.id;
                        text = item.city || item.district || item.status || item.name || item.id;
                    }
                    
                    if (val) {
                        const cleanVal = this.norm(val);
                        if (!seen.has(cleanVal)) {
                            seen.add(cleanVal);
                            const opt = document.createElement('option');
                            opt.value = cleanVal; 
                            opt.textContent = String(text).replace(/\s+/g, ' ').trim();
                            element.appendChild(opt);
                        }
                    }
                });
            }
        } catch (e) {
            console.error(`Error loading ${url}`, e);
        }
    }

    async loadCities() { await this.loadDropdown('/cities', this.cityFilter); }
    async loadDistricts() { await this.loadDropdown('/districts', this.districtFilter); }
    async loadStatuses() { await this.loadDropdown('/statuses', this.statusFilter); }

    // Фильтрация на клиенте теперь нужна только для поиска по тексту, если он не передан на сервер
    // Но так как мы передаем search на сервер, этот метод можно упростить или оставить для мгновенной реакции
    filterCompanies() {
        // В данном случае мы полагаемся на loadCompanies, который вызывается при изменении фильтров
        // Этот метод оставлен для совместимости, но основная логика переехала в loadCompanies
        if (this.isDataLoaded) {
             this.renderCompanies(this.companiesData);
        }
    }
    
    renderCompanies(list) {
        if (!this.companiesContainer) return;
        this.companiesContainer.innerHTML = '';
        
        if (list.length === 0) {
            this.showNoResults();
            return;
        }
        this.hideNoResults();
        
        list.forEach(c => {
            const div = document.createElement('div');
            div.className = 'company-card';
            div.onclick = () => window.location.href = `company.html?inn=${c.inn}`;
            
            const isAct = this.norm(c.status) === 'действует';
            const colorClass = isAct ? 'status-active' : 'status-liquidated';
            
            div.innerHTML = `
                <h3 class="company-name">${this.esc(c.short_name || c.full_name)}</h3>
                <div class="company-inn">ИНН: ${this.esc(c.inn)}</div>
                <div class="company-address">${this.esc(c.address?.address_full || 'Нет адреса')}</div>
                <div class="company-info">
                    <div><strong>Статус:</strong> <span class="company-status ${colorClass}">${this.esc(c.status)}</span></div>
                    <div><strong>Дата рег.:</strong> ${c.registration_date ? new Date(c.registration_date).toLocaleDateString() : '-'}</div>
                    ${c.distance_km ? `<div class="company-distance">📏 ${c.distance_km} км</div>` : ''}
                </div>
            `;
            this.companiesContainer.appendChild(div);
        });
        
        this.hideLoading();
    }
    
    esc(t) { return t ? String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') : ''; }
    showLoading() { this.loadingElement?.classList.remove('hidden'); }
    hideLoading() { this.loadingElement?.classList.add('hidden'); }
    showError(m) { if(this.errorElement) { this.errorElement.textContent = m; this.errorElement.classList.remove('hidden'); } }
    hideError() { this.errorElement?.classList.add('hidden'); }
    showNoResults() { this.noResultsElement?.classList.remove('hidden'); }
    hideNoResults() { this.noResultsElement?.classList.add('hidden'); }
}