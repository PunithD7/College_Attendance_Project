# College Website with Attendance Management System

This ZIP is prepared from the uploaded project. It includes the complete website frontend (including images), the Node.js/Express backend, database schema and account setup utility.

## Required software on each laptop

1. Node.js LTS (includes npm): https://nodejs.org/
2. MySQL Server 8.x: https://dev.mysql.com/downloads/installer/
3. MySQL Workbench (recommended, for importing the database): https://dev.mysql.com/downloads/workbench/
4. Visual Studio Code (for editing): https://code.visualstudio.com/
5. Chrome or another modern browser.

MySQL Server is required to run the attendance login and database features. Workbench is a convenient graphical tool; it is not the database server itself.

## First-time setup on a new laptop

### A. Extract the ZIP

Extract the entire ZIP to a normal folder, for example:
`C:\College_Attendance_Project`

Do not move files out of their folders. Keep `backend` and `public` side by side.

### B. Create the MySQL database

1. Open MySQL Workbench and connect to the local MySQL Server.
2. Open `backend/schema.sql`.
3. Execute the complete script (lightning bolt). It creates the `college_attendance` database and required tables.

### C. Create the local backend settings

1. Open the `backend` folder.
2. Make a copy of `.env.example` and rename the copy to `.env`.
3. Open `.env` and set the MySQL password to the password created on that laptop:
   - `DB_USER=root` (change if using another MySQL user)
   - `DB_PASSWORD=YOUR_MYSQL_PASSWORD`
   - Keep `DB_HOST=localhost`, `DB_PORT=3306`, `DB_NAME=college_attendance`.
4. Replace `SESSION_SECRET` with a long random value. Do not share `.env` with others.
5. To enable CampusGPT, create an OpenAI API key at https://platform.openai.com/api-keys and set `OPENAI_API_KEY=your_key_here` in this same local `.env` file. Set `OPENAI_MODEL=gpt-6-luna` or use another model available to your OpenAI API project. API usage may require billing to be enabled; a ChatGPT subscription does not automatically include API credits. Keep the key on the backend; never paste it into a webpage, chat, or shared file. You can leave it empty to run the rest of the website without AI chat.

### D. Install Node packages

Double-click `INSTALL_DEPENDENCIES.bat` once, or open a terminal in the `backend` folder and run:
`npm install`

This downloads the required packages. Internet is needed for this first installation.

### E. Create student and lecturer accounts

Open a terminal in the `backend` folder and run:
`node college-attendance-account-setup.cjs`

The script asks how many students to set up, then prompts for each student's login ID and name, the lecturer's login ID and name, and a password for each account. Choose passwords and keep them safe. At the confirmation prompt, type `YES`.

This creates the requested student and lecturer accounts, the Cryptography subject (Semester 5), and enrolls all of those students. It also disables the old STU001/LEC001 demo logins if those accounts exist. The account IDs and names are entered locally and are not stored in the setup script.

**Important:** This setup creates fresh accounts and the subject/enrolments. It does not copy existing attendance history or internal marks from another laptop. Those records need a separate MySQL database export/import if you want the same historical data.

### F. Start the website

Double-click `START_PROJECT.bat`, or in a terminal in `backend` run:
`npm start`

Keep the black terminal window open. Then open:
- Main website: http://localhost:3000/
- Attendance page: http://localhost:3000/attendance.html
- CampusGPT college assistant: http://localhost:3000/campusgpt.html

To stop the server, click the terminal window and press `Ctrl + C`.

## Editing in Visual Studio Code

Open the extracted `College_Attendance_Project` folder in VS Code. Website pages and images are in `public`. Backend code is in `backend`.

## Notes

- Every member needs their own local Node.js and MySQL installation. The website runs on their own laptop; no online hosting is needed.
- If port 3000 is already in use, close the other project using it before starting this one.
- Parent SMS/WhatsApp is a demo notification log only. This project version does not send real messages.
- Do not share `.env`, database passwords, or real student personal information publicly.
