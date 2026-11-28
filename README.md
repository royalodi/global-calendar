# GlobalCalendar

> International Public Holiday Planner & Multi-Format Calendar Exporter

![HTML5 / CSS3](https://img.shields.io/badge/HTML5_%2F_CSS3-1e293b?style=flat-square) ![Bootstrap 5](https://img.shields.io/badge/Bootstrap_5-1e293b?style=flat-square) ![FullCalendar v5](https://img.shields.io/badge/FullCalendar_v5-1e293b?style=flat-square) ![Nager.Date API](https://img.shields.io/badge/Nager.Date_API-1e293b?style=flat-square) ![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

## Overview
GlobalCalendar is an interactive international holiday planner that fetches public holidays worldwide using the Nager.Date v3 API with automatic `localStorage` caching and a built-in offline dataset fallback.

## Features
- **Interactive FullCalendar View:** Switch between Month Grid and List views with clickable holiday detail modals.
- **Country, Year, Month & Type Filtering:** Filter holidays by keyword, month, and classification (`Public`, `Bank`, `Observance`).
- **Live Next-Holiday Countdown:** Automatically calculates days remaining until the next upcoming holiday.
- **Pinned Countries & Multi-Language UI:** Save favorite countries and toggle between English, Spanish, French, and German labels.
- **Exports & Calendar Sync:** Export filtered holidays as `.csv`, `.json`, or `.ics` (iCal), or open directly in Google Calendar.
- **Dark / Light Theme:** Persisted theme preference via `localStorage`.

## How to Run

1. **Clone the repository:**
   ```bash
   git clone https://github.com/royalodi/global-calendar.git
   cd global-calendar
   ```

2. **Launch locally:**
   Open `index.html` in a browser or serve via any static HTTP server (`npx serve .`).

## License
Distributed under the **MIT License**.
