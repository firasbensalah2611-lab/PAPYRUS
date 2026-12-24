# PAPYRUS for Windows

The dashboard as a Windows app: its own icon and window, an alert for each new order, and customers' PDFs in their own window. It opens the live site, so every change to the dashboard shows up in the app without a new installer. It needs an internet connection.

This folder is its own small project. The website never uses it.

```bash
cd desktop
npm install
npm start          # opens the app on the live site
npm test           # the address rules
npm run dist       # makes dist/PAPYRUS-Setup.exe
```

`test/app.mjs` drives the whole app against a local copy of the site. How to run it is written at its top.

The app relies on `/{lang}/admin`, `/{lang}/admin/login`, `/api/document/{id}`, and on each order card being an `li` in `main` with an `h2` name and a link to `/admin/orders/{id}`. If the site moves to another address, change it in `main.js` and make a new installer.

The installer isn't signed, so Windows may show "Windows protected your PC" the first time. A code signing certificate removes that message.
