/**
 * FullCalendar integration controller for GlobalCalendar.
 */
(function (global) {
    let calendarInstance = null;

    function initCalendar(containerEl, onEventClick) {
        if (!containerEl || typeof FullCalendar === 'undefined') return null;

        calendarInstance = new FullCalendar.Calendar(containerEl, {
            initialView: 'dayGridMonth',
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,listMonth'
            },
            height: 'auto',
            navLinks: false,
            dayMaxEvents: 3,
            eventClick(info) {
                info.jsEvent.preventDefault();
                if (typeof onEventClick === 'function') {
                    onEventClick(info.event.extendedProps.holiday);
                }
            }
        });

        calendarInstance.render();
        return calendarInstance;
    }

    function setEvents(holidays) {
        if (!calendarInstance) return;
        calendarInstance.removeAllEvents();

        const events = holidays.map((holiday) => {
            const isPublic = (holiday.types || []).includes('Public');
            return {
                title: holiday.name,
                start: holiday.date,
                allDay: true,
                backgroundColor: isPublic ? '#2563eb' : '#0ea5e9',
                borderColor: isPublic ? '#1d4ed8' : '#0284c7',
                extendedProps: { holiday }
            };
        });

        calendarInstance.addEventSource(events);
    }

    function goToDate(year, month) {
        if (!calendarInstance) return;
        const targetMonth = month === 'all' ? 0 : Number(month);
        const paddedMonth = String(targetMonth + 1).padStart(2, '0');
        calendarInstance.gotoDate(`${year}-${paddedMonth}-01`);
    }

    global.CalendarController = {
        initCalendar,
        setEvents,
        goToDate
    };
})(window);
