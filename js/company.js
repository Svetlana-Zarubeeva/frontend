class CompanyDetails {
    constructor() {
        this.apiBaseUrl = 'http://localhost:8000';
        this.loadingElement = document.getElementById('loading');
        this.errorElement = document.getElementById('error');
        this.companyDetailsElement = document.getElementById('company-details');
        
        // Получаем ИНН из URL параметров
        const urlParams = new URLSearchParams(window.location.search);
        this.inn = urlParams.get('inn');
        
        if (this.inn) {
            this.loadCompany();
        } else {
            this.showError('ИНН компании не указан');
        }
    }
    
    async loadCompany() {
        try {
            this.showLoading();
            this.hideError();
            
            const response = await fetch(`${this.apiBaseUrl}/companies/${this.inn}`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            // ОТЛАДКА: Выводим сырые данные в консоль
            console.log('--- RAW COMPANY DATA ---');
            console.log(data);
            if (data.data && data.data.contact_info) {
                console.log('Phones:', data.data.contact_info.phones);
                console.log('Emails:', data.data.contact_info.emails);
            }
            console.log('------------------------');

            if (data.success && data.data) {
                this.renderCompany(data.data);
                this.hideLoading();
            } else {
                this.hideLoading();
                this.showError('Компания не найдена');
            }
            
        } catch (error) {
            console.error('Error loading company:', error);
            this.hideLoading();
            this.showError(`Ошибка при загрузке данных: ${error.message}`);
        }
    }
    
    getStatusClass(status) {
        if (!status) return 'status-active';
        const statusLower = String(status).toLowerCase().trim();
        if (statusLower.includes('liquidat') || statusLower.includes('ликвид')) {
            return 'status-liquidated';
        }
        return 'status-active';
    }
    
    formatStatus(status) {
        if (!status) return 'Активна';
        const statusLower = String(status).toLowerCase().trim();
        if (statusLower.includes('liquidat') || statusLower.includes('ликвид')) {
            return 'Ликвидирована';
        }
        return 'Активна';
    }
    
    renderCompany(company) {
        const headerTitle = document.getElementById('company-title');
        if (headerTitle) {
            headerTitle.textContent = company.full_name || company.short_name || 'Информация о компании';
        }
        document.title = company.full_name || company.short_name || 'Компания';
        
        const registrationDate = company.registration_date 
            ? new Date(company.registration_date).toLocaleDateString('ru-RU')
            : 'Не указана';
        
        const managementStartDate = company.management?.start_date
            ? new Date(company.management.start_date).toLocaleDateString('ru-RU')
            : 'Не указана';
        
        const statusClass = this.getStatusClass(company.status);
        const formattedStatus = this.formatStatus(company.status);
        
        // Используем новый надежный метод форматирования контактов
        const phonesHtml = this.formatContactListSafe(company.contact_info?.phones, 'tel');
        const emailsHtml = this.formatContactListSafe(company.contact_info?.emails, 'mailto');
        const websitesHtml = this.formatContactListSafe(company.contact_info?.websites, 'link', true);

        this.companyDetailsElement.innerHTML = `
            <section class="detail-section">
                <h2 class="detail-section-title"><i class="fas fa-building"></i> Основная информация</h2>
                <div class="detail-grid">
                    <div class="detail-item"><div class="detail-label">ИНН</div><div class="detail-value">${this.escapeHtml(company.inn)}</div></div>
                    <div class="detail-item"><div class="detail-label">ОГРН</div><div class="detail-value">${this.escapeHtml(company.ogrn || '—')}</div></div>
                    <div class="detail-item"><div class="detail-label">КПП</div><div class="detail-value">${this.escapeHtml(company.kpp || '—')}</div></div>
                    <div class="detail-item"><div class="detail-label">Статус</div><div class="detail-value"><span class="company-status ${statusClass}">${statusClass === 'status-liquidated' ? '⚠️' : '✅'} ${formattedStatus}</span></div></div>
                    <div class="detail-item"><div class="detail-label">Дата регистрации</div><div class="detail-value">${registrationDate}</div></div>
                    <div class="detail-item"><div class="detail-label">ОКВЭД</div><div class="detail-value">${this.escapeHtml(company.okved_code || company.okved_id || '—')}</div></div>
                </div>
            </section>

            <section class="detail-section">
                <h2 class="detail-section-title"><i class="fas fa-signature"></i> Наименования</h2>
                <div class="detail-grid">
                    <div class="detail-item"><div class="detail-label">Полное наименование</div><div class="detail-value">${this.escapeHtml(company.full_name || '—')}</div></div>
                    <div class="detail-item"><div class="detail-label">Краткое наименование</div><div class="detail-value">${this.escapeHtml(company.short_name || '—')}</div></div>
                </div>
            </section>

            <section class="detail-section">
                <h2 class="detail-section-title"><i class="fas fa-map-location-dot"></i> Адрес</h2>
                <div class="detail-grid">
                    <div class="detail-item"><div class="detail-label">Полный адрес</div><div class="detail-value">${this.escapeHtml(company.address?.address_full || '—')}</div></div>
                    <div class="detail-item"><div class="detail-label">Индекс</div><div class="detail-value">${this.escapeHtml(company.address?.postal_code || '—')}</div></div>
                    <div class="detail-item"><div class="detail-label">Регион</div><div class="detail-value">${this.escapeHtml(company.address?.region || '—')}</div></div>
                    <div class="detail-item"><div class="detail-label">Город</div><div class="detail-value">${this.escapeHtml(company.address?.city || '—')}</div></div>
                    <div class="detail-item"><div class="detail-label">Координаты</div><div class="detail-value">${company.address?.latitude && company.address?.longitude ? `<a href="https://maps.google.com/?q=${company.address.latitude},${company.address.longitude}" target="_blank" style="color: var(--primary-600);">📍 ${company.address.latitude}, ${company.address.longitude}</a>` : '—'}</div></div>
                </div>
            </section>

            <section class="detail-section">
                <h2 class="detail-section-title"><i class="fas fa-address-book"></i> Контакты</h2>
                <div class="detail-grid">
                    <div class="detail-item"><div class="detail-label">Телефоны</div><div class="detail-value">${phonesHtml || '—'}</div></div>
                    <div class="detail-item"><div class="detail-label">Email</div><div class="detail-value">${emailsHtml || '—'}</div></div>
                    <div class="detail-item"><div class="detail-label">Сайты</div><div class="detail-value">${websitesHtml || '—'}</div></div>
                </div>
            </section>

            <section class="detail-section">
                <h2 class="detail-section-title"><i class="fas fa-chart-line"></i> Финансовые показатели</h2>
                <div class="detail-grid">
                    <div class="detail-item"><div class="detail-label">Сотрудники</div><div class="detail-value">${company.finance?.employee_count ? `${company.finance.employee_count} чел.` : '—'}</div></div>
                    <div class="detail-item"><div class="detail-label">Выручка</div><div class="detail-value">${this.formatMoney(company.finance?.revenue)}</div></div>
                    <div class="detail-item"><div class="detail-label">Доходы</div><div class="detail-value">${this.formatMoney(company.finance?.income)}</div></div>
                    <div class="detail-item"><div class="detail-label">Расходы</div><div class="detail-value">${this.formatMoney(company.finance?.expense)}</div></div>
                    <div class="detail-item"><div class="detail-label">Система налогообложения</div><div class="detail-value">${this.escapeHtml(company.finance?.tax_system || '—')}</div></div>
                </div>
            </section>

            <section class="detail-section">
                <h2 class="detail-section-title"><i class="fas fa-user-tie"></i> Руководство</h2>
                <div class="detail-grid">
                    ${company.management?.name ? `
                        <div class="detail-item"><div class="detail-label">ФИО</div><div class="detail-value">${this.escapeHtml(company.management.name)}</div></div>
                        <div class="detail-item"><div class="detail-label">Должность</div><div class="detail-value">${this.escapeHtml(company.management.post || '—')}</div></div>
                        <div class="detail-item"><div class="detail-label">С даты</div><div class="detail-value">${managementStartDate}</div></div>
                    ` : '<div class="detail-item"><div class="detail-value">Информация отсутствует</div></div>'}
                </div>
            </section>

            <section class="detail-section">
                <h2 class="detail-section-title"><i class="fas fa-users"></i> Учредители</h2>
                <div class="detail-grid">
                    ${company.founders && company.founders.length > 0 
                        ? company.founders.map(founder => `
                            <div class="detail-item">
                                <div class="detail-label">${this.escapeHtml(founder.full_name)}</div>
                                <div class="detail-value" style="font-size: 0.9rem; color: #6b7280;">
                                    ${founder.inn ? `ИНН: ${this.escapeHtml(founder.inn)}` : ''}
                                    ${founder.is_inaccurate ? '<br><span style="color: #dc2626;">⚠️ Данные могут быть неточными</span>' : ''}
                                </div>
                            </div>
                        `).join('')
                        : '<div class="detail-item"><div class="detail-value">Информация отсутствует</div></div>'
                    }
                </div>
            </section>
        `;
        
        this.companyDetailsElement.classList.remove('hidden');
    }
    
    // 🔥 НОВЫЙ НАДЕЖНЫЙ МЕТОД ИЗВЛЕЧЕНИЯ ЗНАЧЕНИЙ
    extractSafeValue(item) {
        if (!item) return null;
        
        // 1. Если это строка или число - возвращаем сразу
        if (typeof item === 'string' || typeof item === 'number') {
            return String(item).trim();
        }
        
        // 2. Если это объект
        if (typeof item === 'object') {
            // Пробуем стандартные ключи
            const priorityKeys = ['number', 'email', 'url', 'value', 'text', 'phone', 'website'];
            for (const key of priorityKeys) {
                if (item[key] !== undefined && item[key] !== null) {
                    return String(item[key]).trim();
                }
            }
            
            // Если стандартных ключей нет, берем ПЕРВОЕ попавшееся строковое/числовое значение
            for (const key in item) {
                if (Object.prototype.hasOwnProperty.call(item, key)) {
                    const val = item[key];
                    if ((typeof val === 'string' || typeof val === 'number') && val !== '') {
                        return String(val).trim();
                    }
                }
            }
        }
        
        return null;
    }

    // 🔥 НОВЫЙ МЕТОД ФОРМАТИРОВАНИЯ СПИСКА
    formatContactListSafe(items, type) {
        if (!items || !Array.isArray(items) || items.length === 0) return null;
        
        const links = items.map(item => {
            const value = this.extractSafeValue(item);
            if (!value) return '';
            
            let href = value;
            if (type === 'tel') href = `tel:${value}`;
            else if (type === 'mailto') href = `mailto:${value}`;
            else if (type === 'link') href = value.startsWith('http') ? value : `https://${value}`;
            
            return `<a href="${href}" target="_blank" style="color: var(--primary-600); text-decoration: none; display: block; margin-bottom: 4px;">${this.escapeHtml(value)}</a>`;
        }).filter(link => link !== '');
        
        return links.join('') || null;
    }
    
    formatMoney(amount) {
        if (amount === null || amount === undefined) return '—';
        return new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB',
            maximumFractionDigits: 0
        }).format(amount);
    }
    
    showLoading() { if(this.loadingElement) this.loadingElement.classList.remove('hidden'); }
    hideLoading() { if(this.loadingElement) this.loadingElement.classList.add('hidden'); }
    
    showError(message) {
        if(this.errorElement) {
            this.errorElement.innerHTML = `<i class="fas fa-exclamation-triangle"></i> ${message}`;
            this.errorElement.classList.remove('hidden');
        }
    }
    
    hideError() { if(this.errorElement) this.errorElement.classList.add('hidden'); }
    
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new CompanyDetails();
});