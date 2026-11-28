/**
 * Main application controller for GlobalCalendar.
 */
(function () {
    const I18N = {
        en: {
            selectCountry: 'Select Country',
            chooseCountry: 'Choose a country',
            year: 'Year',
            month: 'Month',
            allMonths: 'All Months',
            search: 'Search',
            upcomingHolidays: 'Upcoming Holidays',
            selectPrompt: 'Select a country to view holidays',
            exportCsv: 'Export CSV',
            addTo: 'Add to'
        },
        es: {
            selectCountry: 'Seleccionar País',
            chooseCountry: 'Elige un país',
            year: 'Año',
            month: 'Mes',
            allMonths: 'Todos los meses',
            search: 'Buscar',
            upcomingHolidays: 'Próximos Feriados',
            selectPrompt: 'Selecciona un país para ver los feriados',
            exportCsv: 'Exportar CSV',
            addTo: 'Añadir a'
        },
        fr: {
            selectCountry: 'Choisir un Pays',
            chooseCountry: 'Sélectionnez un pays',
            year: 'Année',
            month: 'Mois',
            allMonths: 'Tous les mois',
            search: 'Rechercher',
            upcomingHolidays: 'Jours Fériés',
            selectPrompt: 'Sélectionnez un pays pour voir les jours fériés',
            exportCsv: 'Exporter CSV',
            addTo: 'Ajouter à'
        },
        de: {
            selectCountry: 'Land wählen',
            chooseCountry: 'Bitte Land wählen',
            year: 'Jahr',
            month: 'Monat',
            allMonths: 'Alle Monate',
            search: 'Suchen',
            upcomingHolidays: 'Kommende Feiertage',
            selectPrompt: 'Land wählen, um Feiertage anzuzeigen',
            exportCsv: 'CSV Export',
            addTo: 'Hinzufügen'
        }
    };

    const state = {
        countries: [],
        allHolidays: [],
        filteredHolidays: [],
        favorites: JSON.parse(localStorage.getItem('gc_favorites') || '["US","GB","LK"]'),
        selectedCountry: localStorage.getItem('gc_last_country') || 'US'
    };

    const dom = {
        themeToggle: document.getElementById('themeToggle'),
        languageSelect: document.getElementById('languageSelect'),
        countrySelect: document.getElementById('countrySelect'),
        countryFlag: document.getElementById('countryFlag'),
        yearSelect: document.getElementById('yearSelect'),
        monthSelect: document.getElementById('monthSelect'),
        searchBtn: document.getElementById('searchBtn'),
        favoriteCountryBtn: document.getElementById('favoriteCountryBtn'),
        favoritesBar: document.getElementById('favoritesBar'),
        statusBanner: document.getElementById('statusBanner'),
        holidaySearch: document.getElementById('holidaySearch'),
        typeFilter: document.getElementById('typeFilter'),
        holidayList: document.getElementById('holidayList'),
        holidayCountBadge: document.getElementById('holidayCountBadge'),
        nextHolidayCountdown: document.getElementById('nextHolidayCountdown'),
        exportBtn: document.getElementById('exportBtn'),
        exportJsonBtn: document.getElementById('exportJsonBtn'),
        addToCalendarDropdown: document.getElementById('addToCalendarDropdown'),
        addToGoogle: document.getElementById('addToGoogle'),
        addToICal: document.getElementById('addToICal'),
        currentYear: document.getElementById('currentYear'),
        modalTitle: document.getElementById('holidayModalTitle'),
        modalBody: document.getElementById('holidayModalBody'),
        modalGoogleLink: document.getElementById('modalGoogleLink')
    };

    let holidayModal = null;

    function initTheme() {
        const saved = localStorage.getItem('gc_theme') || 'light';
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.classList.add(saved);

        dom.themeToggle.addEventListener('click', () => {
            const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
            document.documentElement.classList.remove('light', 'dark');
            document.documentElement.classList.add(next);
            localStorage.setItem('gc_theme', next);
        });
    }

    function applyTranslations(lang) {
        const dict = I18N[lang] || I18N.en;
        document.querySelectorAll('[data-i18n]').forEach((el) => {
            const key = el.getAttribute('data-i18n');
            if (dict[key]) el.textContent = dict[key];
        });
    }

    function populateYears() {
        const current = new Date().getFullYear();
        dom.yearSelect.innerHTML = '';
        for (let y = current - 3; y <= current + 5; y += 1) {
            const opt = document.createElement('option');
            opt.value = String(y);
            opt.textContent = String(y);
            if (y === current) opt.selected = true;
            dom.yearSelect.appendChild(opt);
        }
    }

    function updateFlag(countryCode) {
        dom.countryFlag.onerror = () => {
            dom.countryFlag.src = 'assets/flags/global.svg';
        };
        dom.countryFlag.src = window.HolidayAPI.getFlagUrl(countryCode);
        dom.countryFlag.alt = countryCode ? `${countryCode} Flag` : 'Global Flag';
    }

    function updateFavoriteButton() {
        const code = dom.countrySelect.value;
        const isFav = state.favorites.includes(code);
        dom.favoriteCountryBtn.innerHTML = isFav
            ? '<i class="fas fa-star text-warning"></i>'
            : '<i class="far fa-star"></i>';
    }

    function renderFavoritesBar() {
        if (!state.favorites.length) {
            dom.favoritesBar.classList.add('d-none');
            return;
        }
        dom.favoritesBar.classList.remove('d-none');
        dom.favoritesBar.innerHTML = '<span class="text-muted small me-1">Pinned:</span>';

        state.favorites.forEach((code) => {
            const country = state.countries.find((c) => c.countryCode === code);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `favorite-chip ${dom.countrySelect.value === code ? 'active' : ''}`;
            btn.textContent = country ? `${country.name} (${code})` : code;
            btn.addEventListener('click', () => {
                dom.countrySelect.value = code;
                loadSelectedHolidays();
            });
            dom.favoritesBar.appendChild(btn);
        });
    }

    function showStatus(message) {
        if (!message) {
            dom.statusBanner.classList.add('d-none');
            return;
        }
        dom.statusBanner.textContent = message;
        dom.statusBanner.classList.remove('d-none');
    }

    function buildGoogleCalendarUrl(holiday) {
        const start = holiday.date.replace(/-/g, '');
        const nextDay = dayjs(holiday.date).add(1, 'day').format('YYYYMMDD');
        const params = new URLSearchParams({
            action: 'TEMPLATE',
            text: holiday.name,
            dates: `${start}/${nextDay}`,
            details: `${holiday.localName} (${holiday.countryCode}) - ${(holiday.types || []).join(', ')}`
        });
        return `https://calendar.google.com/calendar/render?${params.toString()}`;
    }

    function openHolidayModal(holiday) {
        if (!holiday || !holidayModal) return;
        dom.modalTitle.textContent = holiday.name;
        const types = (holiday.types || ['Public']).join(', ');
        dom.modalBody.innerHTML = `
            <p class="mb-2"><strong>Date:</strong> ${dayjs(holiday.date).format('dddd, MMMM D, YYYY')}</p>
            <p class="mb-2"><strong>Local Name:</strong> ${escapeHtml(holiday.localName || holiday.name)}</p>
            <p class="mb-2"><strong>Type:</strong> <span class="badge bg-info text-dark">${escapeHtml(types)}</span></p>
            <p class="mb-0"><strong>Scope:</strong> ${holiday.global ? 'Nationwide' : 'Regional'}</p>
        `;
        dom.modalGoogleLink.href = buildGoogleCalendarUrl(holiday);
        holidayModal.show();
    }

    function escapeHtml(value) {
        const div = document.createElement('div');
        div.textContent = value;
        return div.innerHTML;
    }

    function updateCountdown(holidays) {
        const today = dayjs().startOf('day');
        const next = holidays.find((h) => !dayjs(h.date).isBefore(today));
        if (!next) {
            dom.nextHolidayCountdown.textContent = 'No upcoming holidays left in this selection.';
            return;
        }
        const diff = dayjs(next.date).diff(today, 'day');
        const when = diff === 0 ? 'Today!' : diff === 1 ? 'Tomorrow' : `In ${diff} days`;
        dom.nextHolidayCountdown.textContent = `Next: ${next.name} (${when})`;
    }

    function applyFilters() {
        const month = dom.monthSelect.value;
        const query = dom.holidaySearch.value.trim().toLowerCase();
        const type = dom.typeFilter.value;

        state.filteredHolidays = state.allHolidays.filter((h) => {
            if (month !== 'all' && dayjs(h.date).month() !== Number(month)) return false;
            if (type !== 'all' && !(h.types || []).includes(type)) return false;
            if (query) {
                const hay = `${h.name} ${h.localName || ''} ${h.date}`.toLowerCase();
                if (!hay.includes(query)) return false;
            }
            return true;
        });

        renderHolidayList();
        window.CalendarController.setEvents(state.filteredHolidays);
        updateCountdown(state.filteredHolidays);
    }

    function renderHolidayList() {
        const items = state.filteredHolidays;
        dom.holidayCountBadge.textContent = String(items.length);

        const hasItems = items.length > 0;
        dom.exportBtn.disabled = !hasItems;
        dom.exportJsonBtn.disabled = !hasItems;
        dom.addToCalendarDropdown.disabled = !hasItems;

        if (!hasItems) {
            dom.holidayList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-times"></i>
                    <p>No holidays matched the selected filters.</p>
                </div>
            `;
            return;
        }

        dom.holidayList.innerHTML = '';
        items.forEach((holiday) => {
            const card = document.createElement('div');
            card.className = 'holiday-item';
            card.innerHTML = `
                <div class="d-flex justify-content-between align-items-center">
                    <span class="holiday-item-date">${dayjs(holiday.date).format('MMM D, YYYY (ddd)')}</span>
                    <span class="badge bg-secondary">${escapeHtml((holiday.types || ['Public'])[0])}</span>
                </div>
                <div class="holiday-item-title">${escapeHtml(holiday.name)}</div>
                <div class="holiday-item-local">${escapeHtml(holiday.localName || '')}</div>
            `;
            card.addEventListener('click', () => openHolidayModal(holiday));
            dom.holidayList.appendChild(card);
        });
    }

    function downloadFile(filename, content, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    }

    function exportCsv() {
        const rows = [['Date', 'Name', 'Local Name', 'Country', 'Types']];
        state.filteredHolidays.forEach((h) => {
            rows.push([
                h.date,
                `"${(h.name || '').replace(/"/g, '""')}"`,
                `"${(h.localName || '').replace(/"/g, '""')}"`,
                h.countryCode || '',
                `"${(h.types || []).join('; ')}"`
            ]);
        });
        downloadFile(
            `holidays-${dom.countrySelect.value}-${dom.yearSelect.value}.csv`,
            rows.map((r) => r.join(',')).join('\n'),
            'text/csv;charset=utf-8;'
        );
    }

    function exportJson() {
        downloadFile(
            `holidays-${dom.countrySelect.value}-${dom.yearSelect.value}.json`,
            JSON.stringify(state.filteredHolidays, null, 2),
            'application/json'
        );
    }

    function exportICal() {
        const lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//GlobalCalendar//Holiday Planner//EN'
        ];
        state.filteredHolidays.forEach((h, idx) => {
            const dt = h.date.replace(/-/g, '');
            const dtEnd = dayjs(h.date).add(1, 'day').format('YYYYMMDD');
            lines.push(
                'BEGIN:VEVENT',
                `UID:${dt}-${h.countryCode}-${idx}@globalcalendar`,
                `DTSTART;VALUE=DATE:${dt}`,
                `DTEND;VALUE=DATE:${dtEnd}`,
                `SUMMARY:${h.name}`,
                `DESCRIPTION:${h.localName || h.name}`,
                'END:VEVENT'
            );
        });
        lines.push('END:VCALENDAR');
        downloadFile(
            `holidays-${dom.countrySelect.value}-${dom.yearSelect.value}.ics`,
            lines.join('\r\n'),
            'text/calendar;charset=utf-8;'
        );
    }

    async function loadSelectedHolidays() {
        const countryCode = dom.countrySelect.value;
        const year = dom.yearSelect.value;
        if (!countryCode) return;

        localStorage.setItem('gc_last_country', countryCode);
        updateFlag(countryCode);
        updateFavoriteButton();
        renderFavoritesBar();

        dom.holidayList.innerHTML = '<div class="text-center py-4"><div class="spinner-border text-primary" role="status"></div></div>';
        const result = await window.HolidayAPI.fetchPublicHolidays(year, countryCode);
        state.allHolidays = result.data;

        showStatus(
            result.source === 'fallback'
                ? 'Offline or API rate-limited mode active: showing built-in holiday dataset.'
                : ''
        );

        window.CalendarController.goToDate(year, dom.monthSelect.value);
        applyFilters();
    }

    async function init() {
        initTheme();
        populateYears();
        dom.currentYear.textContent = String(new Date().getFullYear());

        if (typeof bootstrap !== 'undefined') {
            holidayModal = new bootstrap.Modal(document.getElementById('holidayModal'));
        }

        window.CalendarController.initCalendar(document.getElementById('calendar'), openHolidayModal);

        const countriesRes = await window.HolidayAPI.fetchAvailableCountries();
        state.countries = countriesRes.data;

        state.countries.forEach((c) => {
            const opt = document.createElement('option');
            opt.value = c.countryCode;
            opt.textContent = `${c.name} (${c.countryCode})`;
            if (c.countryCode === state.selectedCountry) opt.selected = true;
            dom.countrySelect.appendChild(opt);
        });

        dom.searchBtn.addEventListener('click', loadSelectedHolidays);
        dom.countrySelect.addEventListener('change', loadSelectedHolidays);
        dom.yearSelect.addEventListener('change', loadSelectedHolidays);
        dom.monthSelect.addEventListener('change', () => {
            window.CalendarController.goToDate(dom.yearSelect.value, dom.monthSelect.value);
            applyFilters();
        });
        dom.holidaySearch.addEventListener('input', applyFilters);
        dom.typeFilter.addEventListener('change', applyFilters);
        dom.languageSelect.addEventListener('change', (e) => applyTranslations(e.target.value));

        dom.favoriteCountryBtn.addEventListener('click', () => {
            const code = dom.countrySelect.value;
            if (!code) return;
            if (state.favorites.includes(code)) {
                state.favorites = state.favorites.filter((c) => c !== code);
            } else {
                state.favorites.push(code);
            }
            localStorage.setItem('gc_favorites', JSON.stringify(state.favorites));
            updateFavoriteButton();
            renderFavoritesBar();
        });

        dom.exportBtn.addEventListener('click', exportCsv);
        dom.exportJsonBtn.addEventListener('click', exportJson);
        dom.addToICal.addEventListener('click', (e) => {
            e.preventDefault();
            exportICal();
        });
        dom.addToGoogle.addEventListener('click', (e) => {
            e.preventDefault();
            if (!state.filteredHolidays.length) return;
            const today = dayjs().startOf('day');
            const target = state.filteredHolidays.find((h) => !dayjs(h.date).isBefore(today)) || state.filteredHolidays[0];
            window.open(buildGoogleCalendarUrl(target), '_blank', 'noopener,noreferrer');
        });

        await loadSelectedHolidays();
    }

    document.addEventListener('DOMContentLoaded', init);
})();
