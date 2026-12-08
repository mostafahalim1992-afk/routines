# Routines

A personal daily dashboard for Egyptian cities: live weather and prayer times in one Arabic single-page web app.

What it shows:

- Current weather: temperature, feels-like, daily high and low, rain - live from Open-Meteo
- Prayer times, the next prayer and a countdown - live from Aladhan, using the Egyptian General Authority of Survey method
- Gregorian and Hijri dates, plus a city picker that remembers the chosen city in the browser

The day schedule in this version is placeholder data written in `app.js` (`DEMO_EVENTS`); it is not connected to a calendar yet.

Files: `index.html`, `styles.css`, `app.js`. No build step and no dependencies - open `index.html` or serve the folder. It needs an internet connection for weather and prayer times.

Live site: https://mostafahalim1992-afk.github.io/routines/
