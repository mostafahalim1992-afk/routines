# Routines

A personal daily dashboard for Egyptian cities: live weather, prayer times for the city you pick, and an outfit chosen from your own clothes. One Arabic, RTL single-page app.

What it shows:

- Weather and prayer times follow the phone's location: the app asks the browser for the device position, names the place it is in, and keeps watching. When you move somewhere else it notices by itself and refreshes both
- If you would rather pin a city, the picker still has the 29 built-in Egyptian cities plus an online search; a picked city wins until you tap "موقعي الحالي"
- Current weather: temperature, feels-like, daily high and low, rain - live from Open-Meteo
- Prayer times, the next prayer and a countdown - live from Aladhan, using the Egyptian General Authority of Survey method
- Prayer times are calculated from the picked city's own coordinates: 29 Egyptian cities are built in (Cairo, Giza, 6th of October, Alexandria and the rest), each with its own latitude and longitude, and there is an online search for any other Egyptian city. The prayer card shows the coordinates the times were calculated from, so you can check which city they belong to
- The chosen city is remembered in the browser, and the countdown runs on that city's clock
- Clothes: add each piece once with a name, a type and how warm it is. The outfit line is then built from your own pieces, matched to the feels-like temperature and to rain instead of a generic sentence
- Qibla: the bearing to the Kaaba from wherever you are, with a compass rose. On a phone you can turn on the live compass and the needle follows the device; on a laptop it shows the angle from north
- Gregorian and Hijri dates

The city, the clothes and whether the app follows your location are saved in the browser (localStorage), on that device only. Nothing is sent anywhere except the weather, prayer-time and place-name lookups, which use the coordinates the browser gives.

The day schedule is still placeholder data written in `app.js` (`DEMO_EVENTS`); it is not connected to a calendar yet.

Files: `index.html`, `styles.css`, `app.js`. No build step and no dependencies - open `index.html` or serve the folder. It needs an internet connection for weather and prayer times.

Live site: https://mostafahalim1992-afk.github.io/routines/
