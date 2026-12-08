# Routines

A personal daily dashboard for Egyptian cities: live weather, prayer times for the city you pick, and an outfit chosen from your own clothes. One Arabic, RTL single-page app.

What it shows:

- Current weather: temperature, feels-like, daily high and low, rain - live from Open-Meteo
- Prayer times, the next prayer and a countdown - live from Aladhan, using the Egyptian General Authority of Survey method
- Prayer times are calculated from the picked city's own coordinates: 29 Egyptian cities are built in (Cairo, Giza, 6th of October, Alexandria and the rest), each with its own latitude and longitude, and there is an online search for any other Egyptian city. The prayer card shows the coordinates the times were calculated from, so you can check which city they belong to
- The chosen city is remembered in the browser, and the countdown runs on that city's clock
- Clothes: add each piece once with a name, a type and how warm it is. The outfit line is then built from your own pieces, matched to the feels-like temperature and to rain instead of a generic sentence
- Gregorian and Hijri dates

The city and the clothes are saved in the browser (localStorage), on that device only. Nothing is sent anywhere except the weather and prayer-time requests.

The day schedule is still placeholder data written in `app.js` (`DEMO_EVENTS`); it is not connected to a calendar yet.

Files: `index.html`, `styles.css`, `app.js`. No build step and no dependencies - open `index.html` or serve the folder. It needs an internet connection for weather and prayer times.

Live site: https://mostafahalim1992-afk.github.io/routines/
