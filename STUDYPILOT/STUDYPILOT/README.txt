STUDYPILOT — Local Development Package
======================================

RUNNING
1. Extract the STUDYPILOT folder.
2. Open the folder in VS Code.
3. Start Live Server from index.html.
4. On your phone, open http://YOUR-LAPTOP-IP:3000 (use the port shown by Live Server).
5. Keep both devices on the same Wi-Fi for local-network access.

PWA INSTALLATION
- Open the site in Chrome on Android using the laptop's network address.
- Use Chrome menu > Add to Home screen / Install app when available.
- For production installation and service-worker reliability, serve the app over HTTPS.

REMINDERS
- The Reminders module combines custom reminders, assessments, dated tasks and planner activities.
- Enable notifications inside Reminders.
- This frontend prototype checks reminders while the page/PWA is running. Browser/Android may suspend background pages.
- Reliable scheduled notifications when the app/browser is fully closed require a backend push service and subscription storage; this package does not include that server.

DATA
- Records are stored in this browser's localStorage. No account, cloud database or multi-device sync is included.
- Do not clear browser site data if you want to retain your records.


STUDY SESSIONS MODULE
- Select a registered unit, enter a session title and topic, choose a study method and set a target duration.
- Start, pause/resume, finish and save, or cancel a session.
- Active sessions are saved locally and restored as paused if the page is refreshed or reopened.
- Review total time, completed sessions, average duration and time studied in the last seven days.
- Search and filter session history, edit titles/notes, delete individual records, clear history or export CSV.
- Session history and active-session recovery are stored in this browser's localStorage.
