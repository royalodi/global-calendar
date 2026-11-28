/**
 * Holiday API client with Nager.Date integration, localStorage caching,
 * and built-in fallback dataset for offline reliability.
 */
(function (global) {
    const BASE_URL = 'https://date.nager.at/api/v3';
    const CACHE_PREFIX = 'globalcalendar_cache_v1_';

    const FALLBACK_COUNTRIES = [
        { countryCode: 'US', name: 'United States' },
        { countryCode: 'GB', name: 'United Kingdom' },
        { countryCode: 'CA', name: 'Canada' },
        { countryCode: 'AU', name: 'Australia' },
        { countryCode: 'DE', name: 'Germany' },
        { countryCode: 'FR', name: 'France' },
        { countryCode: 'JP', name: 'Japan' },
        { countryCode: 'IN', name: 'India' },
        { countryCode: 'LK', name: 'Sri Lanka' },
        { countryCode: 'SG', name: 'Singapore' },
        { countryCode: 'ES', name: 'Spain' },
        { countryCode: 'BR', name: 'Brazil' }
    ];

    const FALLBACK_HOLIDAYS = {
        US: [
            { month: '01-01', name: "New Year's Day", localName: "New Year's Day", types: ['Public'] },
            { month: '01-20', name: 'Martin Luther King Jr. Day', localName: 'MLK Day', types: ['Public'] },
            { month: '02-17', name: "Presidents' Day", localName: "Washington's Birthday", types: ['Public'] },
            { month: '05-26', name: 'Memorial Day', localName: 'Memorial Day', types: ['Public'] },
            { month: '06-19', name: 'Juneteenth National Independence Day', localName: 'Juneteenth', types: ['Public'] },
            { month: '07-04', name: 'Independence Day', localName: 'Independence Day', types: ['Public'] },
            { month: '09-01', name: 'Labor Day', localName: 'Labor Day', types: ['Public'] },
            { month: '11-11', name: 'Veterans Day', localName: 'Veterans Day', types: ['Public'] },
            { month: '11-27', name: 'Thanksgiving Day', localName: 'Thanksgiving Day', types: ['Public'] },
            { month: '12-25', name: 'Christmas Day', localName: 'Christmas Day', types: ['Public'] }
        ],
        GB: [
            { month: '01-01', name: "New Year's Day", localName: "New Year's Day", types: ['Public'] },
            { month: '04-18', name: 'Good Friday', localName: 'Good Friday', types: ['Public'] },
            { month: '04-21', name: 'Easter Monday', localName: 'Easter Monday', types: ['Bank'] },
            { month: '05-05', name: 'Early May Bank Holiday', localName: 'May Day', types: ['Bank'] },
            { month: '05-26', name: 'Spring Bank Holiday', localName: 'Spring Bank Holiday', types: ['Bank'] },
            { month: '08-25', name: 'Summer Bank Holiday', localName: 'Summer Bank Holiday', types: ['Bank'] },
            { month: '12-25', name: 'Christmas Day', localName: 'Christmas Day', types: ['Public'] },
            { month: '12-26', name: 'Boxing Day', localName: 'Boxing Day', types: ['Public'] }
        ],
        LK: [
            { month: '01-14', name: 'Tamil Thai Pongal Day', localName: 'Thai Pongal', types: ['Public'] },
            { month: '02-04', name: 'National Day', localName: 'Independence Day', types: ['Public'] },
            { month: '04-13', name: 'Day Prior to New Year', localName: 'New Year Eve', types: ['Public'] },
            { month: '04-14', name: 'Traditional New Year Day', localName: 'New Year Day', types: ['Public'] },
            { month: '05-01', name: 'May Day', localName: 'International Workers Day', types: ['Public'] },
            { month: '05-12', name: 'Vesak Full Moon Poya Day', localName: 'Vesak Poya', types: ['Public'] },
            { month: '12-25', name: 'Christmas Day', localName: 'Christmas Day', types: ['Public'] }
        ],
        JP: [
            { month: '01-01', name: "New Year's Day", localName: 'Ganjitsu', types: ['Public'] },
            { month: '02-11', name: 'Foundation Day', localName: 'Kenkoku Kinen no Hi', types: ['Public'] },
            { month: '04-29', name: 'Showa Day', localName: 'Showa no Hi', types: ['Public'] },
            { month: '05-03', name: 'Constitution Memorial Day', localName: 'Kenpo Kinenbi', types: ['Public'] },
            { month: '05-05', name: "Children's Day", localName: 'Kodomo no Hi', types: ['Public'] },
            { month: '11-03', name: 'Culture Day', localName: 'Bunka no Hi', types: ['Public'] },
            { month: '11-23', name: 'Labor Thanksgiving Day', localName: 'Kinro Kansha no Hi', types: ['Public'] }
        ]
    };

    function readCache(key) {
        try {
            const raw = localStorage.getItem(CACHE_PREFIX + key);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (Date.now() - parsed.timestamp > 24 * 60 * 60 * 1000) return null;
            return parsed.data;
        } catch {
            return null;
        }
    }

    function writeCache(key, data) {
        try {
            localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({
                timestamp: Date.now(),
                data
            }));
        } catch {
            // Ignore storage quota errors
        }
    }

    function buildFallbackHolidays(year, countryCode) {
        const template = FALLBACK_HOLIDAYS[countryCode] || [
            { month: '01-01', name: "New Year's Day", localName: "New Year's Day", types: ['Public'] },
            { month: '05-01', name: 'International Workers Day', localName: 'Labour Day', types: ['Public'] },
            { month: '12-25', name: 'Christmas Day', localName: 'Christmas Day', types: ['Public'] }
        ];
        return template.map((h) => ({
            date: `${year}-${h.month}`,
            name: h.name,
            localName: h.localName,
            countryCode,
            global: true,
            types: h.types
        }));
    }

    async function fetchAvailableCountries() {
        const cached = readCache('countries');
        if (cached) return { data: cached, source: 'cache' };

        try {
            const response = await axios.get(`${BASE_URL}/AvailableCountries`, { timeout: 6000 });
            const sorted = response.data.slice().sort((a, b) => a.name.localeCompare(b.name));
            writeCache('countries', sorted);
            return { data: sorted, source: 'api' };
        } catch {
            return { data: FALLBACK_COUNTRIES, source: 'fallback' };
        }
    }

    async function fetchPublicHolidays(year, countryCode) {
        const cacheKey = `holidays_${year}_${countryCode}`;
        const cached = readCache(cacheKey);
        if (cached) return { data: cached, source: 'cache' };

        try {
            const response = await axios.get(`${BASE_URL}/PublicHolidays/${year}/${countryCode}`, { timeout: 6000 });
            const holidays = Array.isArray(response.data) ? response.data : [];
            writeCache(cacheKey, holidays);
            return { data: holidays, source: 'api' };
        } catch {
            return { data: buildFallbackHolidays(year, countryCode), source: 'fallback' };
        }
    }

    function getFlagUrl(countryCode) {
        if (!countryCode) return 'assets/flags/global.svg';
        return `https://flagcdn.com/w80/${countryCode.toLowerCase()}.png`;
    }

    global.HolidayAPI = {
        fetchAvailableCountries,
        fetchPublicHolidays,
        getFlagUrl
    };
})(window);
