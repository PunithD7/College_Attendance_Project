# College Attendance Module (Starter)

This module is designed to be added alongside an existing HTML/CSS/JavaScript college website. It does not rebuild the existing pages.

## Stack
- Frontend: HTML, CSS, JavaScript
- Backend: Node.js + Express
- Database: MySQL
- Authentication: server-side sessions + bcrypt password hashes

## Requirements
Install Node.js LTS and MySQL Server (or use XAMPP's MySQL/MariaDB). Create the database by running `backend/schema.sql`.

## Setup
1. Open a terminal in `backend/`.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set your MySQL details and a long random SESSION_SECRET.
4. Run `npm run seed-demo` to create demo users.
5. Run `npm start`.
6. Open `http://localhost:3000/attendance.html`.

Demo accounts (created by seed script):
- Student: `STU001` / `Student@123`
- Lecturer: `LEC001` / `Lecturer@123`

Change these demo passwords before using any real data. This is a learning/demo starter, not production-ready deployment.

## Connect to the existing website
Add a link to the existing Attendance menu:
`<a href="/attendance.html">Attendance</a>`

When the server is running, it serves the `public/` folder. Copy your existing website's files into `public/` only after backing them up, or change `express.static()` in `server.js` to point at your existing website folder. Do not overwrite your friends' files.

## Features in this starter
- Student and lecturer login
- Student attendance history and subject-wise percentage
- Lecturer attendance marking for a subject/date
- Internal marks entry
- Notification log stub when an absent record is submitted

## Parent SMS/WhatsApp
The starter records an event in the notification log but does not send real messages yet. Real SMS/WhatsApp delivery requires an approved provider, credentials, consent/legal compliance, and testing. Never put provider secrets in frontend JavaScript. Add provider code only in `backend/services/notifications.js`.

## CampusGPT college assistant
CampusGPT is available from the site-wide assistant button and at `http://localhost:3000/campusgpt.html`. It includes saved conversations, suggested questions, a local college knowledge base, source labels, and an OpenAI ChatGPT API connection test.

To connect the OpenAI API, create an API key at [OpenAI API keys](https://platform.openai.com/api-keys), then add it to the **local** `backend/.env` file:

```env
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-6-luna
```

Restart the backend after changing `.env`. The key is used only by the server and is never sent to the browser. OpenAI API usage may require billing to be enabled; a ChatGPT subscription does not automatically include API credits. Do not paste the key into chat, commit it, or share `.env`. Chat history and knowledge entries are stored in the current browser only, but prompts and selected references are sent to OpenAI to generate replies. The assistant has basic information about Vivekananda Institute of Management; verify admissions, fees, schedules, and other current policies with the college office.

## Important limitations
- This starter seeds only demo users and sample data; add proper admin/user management before real deployment.
- Lecturer-to-subject access is checked in the API.
- Attendance sessions are unique per subject/date; if you need multiple periods per subject per day, add a `session_label` or `period_number` to the schema and API.
- Do not store plaintext passwords.
