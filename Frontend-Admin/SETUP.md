# Attendance System Frontend

A comprehensive attendance management system with role-based access for students, staff, and administrators.

## Features

### Student Dashboard
- Mark daily attendance (manual or face recognition)
- View attendance history and statistics
- Track attendance percentage
- View semester-wise attendance reports
- Check today's attendance status

### Staff Dashboard
- View assigned classes
- Mark class attendance for students
- View class-wise attendance records
- Manage attendance modifications
- Generate attendance reports

### Admin Dashboard
- Manage all system users
- Create and manage classes
- View system-wide statistics
- Monitor overall attendance rates
- User role management

## Backend Configuration

This frontend connects to your existing backend API. Update the proxy configuration in `vite.config.ts` if your backend runs on a different port:

```typescript
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:3000', // Change this to your backend URL
      changeOrigin: true,
    },
  },
}
```

## API Integration

The frontend expects the following API endpoints from your backend:

### Authentication
- POST /api/auth/register - Register new user
- POST /api/auth/login - User login
- GET /api/auth/profile - Get user profile (Protected)
- PUT /api/auth/profile - Update profile (Protected)

### Student Attendance
- POST /api/attendance/mark - Mark attendance
- POST /api/attendance/mark/face - Mark with face recognition
- GET /api/attendance/history - Get attendance history
- GET /api/attendance/today - Check today's attendance
- GET /api/attendance/stats - Get statistics
- GET /api/attendance/semester/:semesterNo - Get semester attendance

### Staff Features
- GET /api/staff/classes - Get staff's classes
- GET /api/staff/class/:id/attendance - Get class attendance
- POST /api/staff/class/:id/attendance - Mark class attendance
- PUT /api/staff/attendance/:id - Modify attendance
- GET /api/staff/reports - Get reports

### Admin Features
- GET /api/admin/users - Get all users
- PUT /api/admin/users/:id - Update user
- POST /api/admin/classes - Create class
- GET /api/admin/stats - Get system statistics

## User Roles

The system supports three user roles:

1. **Student** - Can mark attendance and view their own records
2. **Staff** - Can manage classes and mark attendance for students
3. **Admin** - Has full system access and management capabilities

## Technology Stack

- React 18 with TypeScript
- React Router for navigation
- Tailwind CSS for styling
- Lucide React for icons
- Vite for build tooling

## Getting Started

1. Ensure your backend server is running
2. Update the proxy configuration in vite.config.ts if needed
3. The dev server will automatically connect to your backend API
