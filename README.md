# Solar Panel Placement MVP - Technical Tasks

Solarsys is a system where the user can select using a map some places in the world, build poligons and based on that positionate solar panels, searched on web so we use real solar panels data, on it and estimate the costs, solar eficience and etc

## Tech stack

This project is built using react, rails, postgres and docker for now

## 1. Map Selection and Navigation

### Frontend
- Integrate a satellite map component (e.g., Mapbox GL, Google Maps React).
- Implement zoom and pan controls on the map.
- Load satellite imagery as the base layer.
- Display user's current location or allow manual search.

### Backend
- No backend needed for this feature initially (map tiles served by third-party).

---

## 2. Area Selection

### Frontend
- Implement polygon drawing tool on the map.
- Allow users to draw, resize, and move the polygon.
- Visual feedback for the selected area (highlighted overlay).
- Store the coordinates of the polygon in React state.

### Backend
- No backend needed for this feature initially.

---

## 3. Solar Panel Catalog

### Frontend
- Create a side menu component to display solar panel models.
- Fetch solar panel data from backend API.
- Display panel name, dimensions, price, and power output.
- Implement loading and error states for data fetching.

### Backend
- Design and implement an API endpoint to return solar panel catalog data.
- Store solar panel data (name, dimensions, price, power output) in a database or static JSON for MVP.
- Implement a simple search/filter API if needed.

---

## 4. Panel Placement and Arrangement

### Frontend
- Enable drag-and-drop of solar panels from side menu onto the map.
- Allow positioning and rotation of panels within the selected polygon.
- Implement collision detection to prevent overlapping panels.
- Prevent panels from being placed outside the selected area.
- Store panel placement data (position, rotation, type) in React state.

### Backend
- No backend needed initially; all placement handled client-side.

---

## 5. Cost and Estimation

### Frontend
- Calculate total cost and power output based on placed panels.
- Display real-time updates of cost and power as panels are added/removed/moved.
- Show summary in a dedicated UI section.

### Backend
- Implement an API endpoint to calculate cost and power output given a list of placed panels (optional for MVP; can be done client-side initially).
- If calculations are done server-side, define input/output schema.

---

## 6. Data Integration

### Backend
- Implement a backend service or script to periodically fetch and update solar panel data from internet sources.
- Normalize and store updated panel data in the database.
- Provide API endpoint to serve updated data to frontend.

### Frontend
- Implement data refresh logic to update catalog when backend data changes (optional for MVP).

---

## 7. User Interface

### Frontend
- Design and implement a clean layout with map, side menu, and summary panel.
- Responsive design for different screen sizes.
- Implement user-friendly controls and tooltips.
- Handle error states and loading indicators gracefully.

### Backend
- No backend needed for UI.

---

# Summary of Backend API Endpoints for MVP

- `GET /api/solar-panels`  
  Returns list of solar panel models with dimensions, price, and power output.

- `POST /api/estimate` (optional)  
  Accepts list of placed panels with positions and types, returns total cost and power output.

---

# Suggested Tech Stack

- Frontend: React.js, Mapbox GL or Google Maps React, React DnD (drag and drop), CSS-in-JS or Tailwind CSS
- Backend: Ruby on Rails API, PostgreSQL or simple JSON storage for solar panel data
- Data fetching: Scheduled jobs or manual update scripts for solar panel market data

---

# Next Steps

- Set up React project with map integration and polygon drawing.
- Build backend API for solar panel catalog.
- Implement side menu and panel drag-and-drop.
- Add cost and power estimation logic.
- Polish UI and UX.