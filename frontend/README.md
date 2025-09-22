# CrowdFlow - Live Crowd Density Mapping

A beautiful, modern web application that visualizes live crowd density on an interactive map with real-time updates and elegant UI components.

![CrowdFlow Screenshot](https://via.placeholder.com/800x400/3b82f6/ffffff?text=CrowdFlow+Live+Demo)

## ✨ Features

- **Real-time crowd visualization** with color-coded density circles
- **Interactive map** powered by Leaflet with custom styling
- **Beautiful glassmorphism UI** with floating overlays
- **Live data updates** every 30 seconds with graceful fallback
- **Location search** and geolocation support
- **Responsive design** optimized for all devices
- **Modern animations** using Framer Motion

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm (or bun)
- Python 3.8+ (for backend)

### Frontend Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will be available at `http://localhost:8080`

### Backend Setup (Optional)

The app includes fallback data, but for full functionality:

```bash
# Create Django project (in a separate directory)
mkdir crowdflow-backend && cd crowdflow-backend
django-admin startproject crowdflow .
cd crowdflow

# Create API app
python manage.py startapp api

# Configure CORS and create the endpoint
# See backend implementation details below
```

## 🎨 Design System

CrowdFlow uses a carefully crafted design system with:

- **HSL color variables** for consistent theming
- **Glassmorphism effects** with backdrop blur
- **Density color ramp**: Blue (low) → Yellow → Orange → Red (critical)
- **Smooth animations** and micro-interactions
- **Semantic design tokens** throughout

## 🗺️ Map Features

- **Leaflet integration** with Carto light tiles
- **Custom crowd markers** with intensity-based sizing
- **Interactive popups** showing location details
- **Geolocation support** with Times Square fallback
- **Search functionality** for locations
- **Custom zoom controls** positioned bottom-right

## 📊 Data Flow

1. **API Integration**: Fetches from `/api/crowd-data/` every 30s
2. **Fallback System**: Uses sample NYC data if API fails
3. **Real-time Updates**: Smooth marker updates without re-rendering map
4. **Error Handling**: Non-blocking error notifications

### Expected API Response Format

```json
{
  "data": [
    {
      "lat": 40.7589,
      "lng": -73.9851,
      "intensity": 0.9,
      "location": "Times Square"
    }
  ]
}
```

## 🛠️ Technical Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS with HSL variables
- **UI Components**: shadcn/ui with custom variants
- **Map**: Leaflet (vanilla, not react-leaflet)
- **Animations**: Framer Motion
- **State**: React hooks with custom data fetching

## 🔧 Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Testing Features

The app exposes global functions for quick testing:

```javascript
// In browser console
window.searchLocation('Times Square')
window.centerToLocation() // Uses geolocation
```

## 🎯 Key Implementation Details

- **Leaflet marker fix** for default icon URLs
- **Z-index management** for proper overlay stacking
- **Pointer events handling** for clickable overlays
- **Robust error handling** with toast notifications
- **Performance optimized** marker updates

## 📱 UI Components

### Floating Overlays
- **SearchBar** (top-center): Location search with autocomplete
- **AppTitle** (top-left): Branded app title with icon
- **StatusIndicator** (top-right): Live status with timestamp
- **CrowdLegend** (bottom-left): Density color reference
- **LocationButton** (bottom-right): Geolocation trigger

### Interactive Elements
- **Density circles**: Click for location popup
- **Search**: Enter location names to center map
- **Locate button**: Centers to user location
- **Zoom controls**: Custom positioned controls

## 🌐 SEO & Accessibility

- Semantic HTML structure
- Proper meta tags and Open Graph
- Keyboard navigation support
- Screen reader friendly
- Mobile-first responsive design

## 🔮 Future Enhancements

- Real-time WebSocket updates
- Historical density data
- Crowd prediction algorithms
- Multi-city support
- User authentication
- Custom density thresholds

## 📄 License

MIT License - feel free to use this project as a foundation for your own crowd analytics applications.

---

Built with ❤️ using modern web technologies and beautiful design principles.
