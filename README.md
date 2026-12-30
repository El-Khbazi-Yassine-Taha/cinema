# CinéStar: Cinema Management & Booking

A cinema web app with an admin space for management and statistics, and a simple booking space where customers pick their seats in a 3D cinema room.

## Features

**Customer**
- Choose a film, then a showtime
- Pick seats in a full-screen 3D room (rotate and zoom)
- See the screen from the selected seat
- Get a ticket and download it as an image

**Administrator**
- Dashboard with revenue, occupancy and reservation statistics
- Manage films, rooms, screenings, clients and reservations
- Export to CSV and PDF, reset data

**Both:** French, Arabic and English.

## Technologies

React, Vite, React Router, JavaScript (ES6+), Three.js. Data is stored in the browser (localStorage).

## Run the project

You need [Node.js](https://nodejs.org) (LTS version).

```bash
git clone https://github.com/El-Khbazi-Yassine-Taha/cinema.git
cd cinema
npm install
npm run dev
```

Then open the address shown in the terminal (usually http://127.0.0.1:5173).

## Demo accounts

| Role     | Email         | Password |
|----------|---------------|----------|
| Admin    | admin@app.com | admin123 |
| Customer | user@app.com  | user123  |

These are for demonstration only. The login runs in the browser and is not secure for real use.

## Structure

```
public/          data (JSON), logos, 3D model
src/
  cinema/        3D room
  components/    React components
  controllers/   application logic
  models/        data classes
  pages/         screens
  services/      data, authentication, exports
  i18n/          translations
  utils/         helpers
```

## 3D model

The cinema room (`cinema.glb`) comes from [Boudhim-Badr-Eddine/cinema-3d-model](https://github.com/Boudhim-Badr-Eddine/cinema-3d-model).

## Note

Bookings are saved in each browser, so they are not shared between computers.

EMSI 2026–2027

