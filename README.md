# Student Attendance Management System

A professional and lightweight web-based attendance management system designed for educational institutions and classroom environments. This project allows staff or instructors to register students, record daily attendance, view attendance history, and export attendance data for reporting purposes.

## Project Overview

This system provides a simple yet effective solution for managing student presence in a classroom or academic setting. It combines a responsive frontend with a Node.js backend and a local SQLite database, making it easy to deploy and use without relying on complex enterprise software.

## Key Features

- Add and manage student records
- Mark attendance as present or absent for a selected date
- View attendance for the current day or any historical date
- Export attendance records as CSV for reporting
- Store data locally using SQLite for simplicity and portability

## Tech Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express.js
- Database: SQLite
- Package Management: npm

## Project Structure

- index.html — Main UI of the application
- style.css — Styling for the interface
- style.js — Client-side logic for attendance actions
- server.js — Backend API and database operations
- attendance.db — Local SQLite database file

## Installation and Setup

1. Install Node.js from https://nodejs.org/
2. Open the project folder in your terminal
3. Install dependencies:

   npm install

4. Start the application:

   npm start

5. Open http://localhost:3000 in your browser

## Development Mode

For live development with auto-restart:

npm run dev

## Notes

- Attendance data is stored locally in the SQLite database file named attendance.db
- The project is ideal for academic demonstrations, student projects, and small-scale attendance tracking use cases

## Authors

- Rishab Khakurel
- Swayam Ghimire

## License

This project is licensed under the MIT License.
