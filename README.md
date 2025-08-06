# Todo Task Management App

A modern, feature-rich todo application built with React Native and Node.js, featuring Material Design UI, authentication, real-time updates, and smart notifications.

## Features

### 🎨 Modern UI/UX
- **Material Design 3** inspired interface
- **Light & Dark Mode** support with system preference detection
- **Clean, intuitive navigation** with bottom tabs
- **Smooth animations** and transitions
- **Responsive design** for all screen sizes

### 🔐 Authentication & Security
- **Email & Password** authentication
- **Google OAuth** integration
- **JWT-based** session management
- **Secure password** requirements with strength indicator
- **Password reset** functionality

### 📝 Task Management
- **Create, edit, delete** tasks with rich details
- **Priority levels** (High, Medium, Low) with color coding
- **Categories** (Personal, Work, Shopping, Health, Education, Travel, Other)
- **Due dates & reminders** with smart notifications
- **Subtasks** for breaking down complex tasks
- **Tags** for better organization
- **Bulk operations** for managing multiple tasks

### 🔔 Smart Notifications
- **Local push notifications** for reminders
- **Due date alerts** (1 hour before due time)
- **Overdue task** notifications
- **Customizable notification** preferences

### 📊 Analytics & Insights
- **Task completion** statistics
- **Category-wise** task distribution
- **Priority-based** analytics
- **Time-based** insights (today, week, month)
- **Progress tracking** with visual charts

### 🔄 Advanced Features
- **Search & Filter** tasks by multiple criteria
- **Sort** by date, priority, category, or title
- **Swipe gestures** for quick actions
- **Pull-to-refresh** for data updates
- **Offline support** with sync when online
- **Export/Import** task data

## Tech Stack

### Frontend (React Native)
- **React Native** 0.72.6 with Expo 49
- **React Navigation** 6 for navigation
- **React Native Paper** for Material Design components
- **React Native Reanimated** for smooth animations
- **AsyncStorage** for local data persistence
- **Expo Notifications** for push notifications

### Backend (Node.js)
- **Express.js** web framework
- **MongoDB** with Mongoose ODM (primary database)
- **MySQL** support (alternative database)
- **JWT** for authentication
- **Passport.js** for OAuth strategies
- **bcryptjs** for password hashing
- **express-validator** for input validation
- **helmet** for security headers
- **cors** for cross-origin requests

## Installation & Setup

### Prerequisites
- Node.js 16+ and npm/yarn
- MongoDB running locally or cloud instance
- Expo CLI installed globally
- Android Studio (for Android) or Xcode (for iOS)

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` and update the values:
   ```env
   PORT=3000
   NODE_ENV=development
   
   # MongoDB
   MONGODB_URI=mongodb://localhost:27017/todo_app
   
   # JWT
   JWT_SECRET=your-super-secret-jwt-key
   JWT_EXPIRE=7d
   JWT_COOKIE_EXPIRE=7
   
   # Google OAuth
   GOOGLE_CLIENT_ID=your-google-client-id
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   ```

4. **Start the server:**
   ```bash
   npm run dev
   ```

The backend will run on `http://localhost:3000`

### Frontend Setup

1. **Navigate to root directory and install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Update `.env` file:
   ```env
   API_BASE_URL=http://localhost:3000/api
   GOOGLE_CLIENT_ID=your-google-client-id
   ```

3. **Start the Expo development server:**
   ```bash
   npm start
   ```

4. **Run on device/simulator:**
   - Press 'a' for Android
   - Press 'i' for iOS
   - Scan QR code with Expo Go app

## Database Setup

### MongoDB (Recommended)
1. Install MongoDB locally or use MongoDB Atlas
2. Update `MONGODB_URI` in backend `.env`
3. The app will automatically create collections

### MySQL (Alternative)
1. Install MySQL and create database
2. Update MySQL configuration in backend `.env`
3. Uncomment MySQL initialization in `backend/config/database.js`

## Project Structure

```
todo_app/
├── backend/                 # Node.js backend
│   ├── config/             # Database, passport config
│   ├── middleware/         # Auth, error handling
│   ├── models/            # MongoDB/MySQL models
│   ├── routes/            # API routes
│   └── server.js          # Entry point
├── src/                   # React Native frontend
│   ├── components/        # Reusable components
│   ├── context/          # React context providers
│   ├── navigation/       # Navigation configuration
│   ├── screens/          # Screen components
│   ├── theme/           # Theme configuration
│   └── utils/           # Utility functions
├── App.js               # Main app component
└── package.json         # Dependencies
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/updatedetails` - Update user details
- `PUT /api/auth/updatepassword` - Update password
- `GET /api/auth/google` - Google OAuth

### Todos
- `GET /api/todos` - Get all todos (with filtering, sorting, pagination)
- `POST /api/todos` - Create new todo
- `GET /api/todos/:id` - Get single todo
- `PUT /api/todos/:id` - Update todo
- `DELETE /api/todos/:id` - Delete todo
- `PATCH /api/todos/:id/toggle` - Toggle completion
- `POST /api/todos/:id/subtasks` - Add subtask
- `PUT /api/todos/:id/subtasks/:subtaskId` - Update subtask
- `DELETE /api/todos/:id/subtasks/:subtaskId` - Delete subtask
- `PATCH /api/todos/bulk` - Bulk update todos
- `GET /api/todos/stats/overview` - Get statistics

## Development

### Running in Development Mode
```bash
# Backend
cd backend && npm run dev

# Frontend
npm start
```

### Building for Production
```bash
# Backend
cd backend && npm start

# Frontend - Build APK
expo build:android

# Frontend - Build IPA
expo build:ios
```

## Features in Detail

### Smart Notifications
- **Reminder Notifications**: Set custom reminder times for tasks
- **Due Date Alerts**: Automatic notifications 1 hour before due time
- **Overdue Reminders**: Daily reminders for overdue incomplete tasks
- **Completion Celebrations**: Motivational notifications on task completion

### Advanced Filtering
- **Completion Status**: Show completed, pending, or all tasks
- **Priority Levels**: Filter by high, medium, or low priority
- **Categories**: Filter by personal, work, shopping, etc.
- **Due Dates**: Show today's, tomorrow's, this week's, or overdue tasks
- **Text Search**: Search in titles, descriptions, and tags

### Data Persistence
- **Local Storage**: Critical data cached locally for offline access
- **Auto-Sync**: Automatic synchronization when connection is restored
- **Optimistic Updates**: Immediate UI updates with rollback on failure

## Security Features

- **Password Hashing**: bcrypt with salt rounds
- **JWT Tokens**: Secure session management
- **Input Validation**: Server-side validation for all inputs
- **Rate Limiting**: API rate limiting to prevent abuse
- **CORS Protection**: Configured for security
- **Helmet**: Security headers for all responses

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support, email support@todoapp.com or create an issue in the repository.

## Roadmap

- [ ] **Collaborative Tasks** - Share tasks with team members
- [ ] **File Attachments** - Add files to tasks
- [ ] **Voice Notes** - Record voice memos for tasks
- [ ] **Calendar Integration** - Sync with Google Calendar
- [ ] **Widget Support** - Home screen widgets
- [ ] **Apple Watch/Wear OS** - Companion apps
- [ ] **Backup & Restore** - Cloud backup functionality
- [ ] **Template Tasks** - Create reusable task templates
- [ ] **Habit Tracking** - Track daily habits and routines
- [ ] **Time Tracking** - Track time spent on tasks

---

Built with ❤️ using React Native and Node.js
