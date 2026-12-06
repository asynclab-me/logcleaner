# LogCleaner - Log Analyzer

![100% Client-Side](https://img.shields.io/badge/100%25-Client--Side-34C759?style=flat-square)
![No Backend](https://img.shields.io/badge/Backend-None-0A84FF?style=flat-square)
![MIT License](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)

LogCleaner is a lightweight, browser-based log analyzer that helps developers turn noisy application, server, and build logs into a clearer diagnostic view. It identifies log severity, groups repeated entries, supports keyword searching, and provides beginner-friendly explanations for known error patterns.

## Features

- **Analyze:** Parse pasted log text and identify errors, warnings, informational messages, debug messages, and other lines.
- **Filter:** Switch between all entries, errors only, errors and warnings, or a view that hides informational messages.
- **Search:** Find keywords inside filtered results, with matching text highlighted in the results.
- **ERROR_DB Insight:** Match supported error patterns with plain-English meanings and practical solution suggestions.
- **Privacy:** Process logs locally in your browser. Log content is not uploaded to a backend server.

## Demo

[Open the LogCleaner demo](https://your-username.github.io/logcleaner/)

> Replace `your-username` with your GitHub username after publishing.

## How to Use

1. Paste your application, server, or build logs into the **Raw Log Input** panel, or select **Load Sample Log** to try the analyzer.
2. Select **Analyze Log**. LogCleaner groups repeated entries, counts occurrences, and displays diagnostic summaries.
3. Use the severity filters and keyword search to narrow the results. Select **Copy Result** to copy the filtered report.

## Tech Stack

- HTML5
- CSS3
- JavaScript (Vanilla JavaScript; no framework)

## Project Structure

```text
logcleaner/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   └── error-db.js
├── assets/
│   └── favicon.svg
├── .gitignore
├── LICENSE
├── README.md
├── robots.txt
├── sitemap.xml
└── CNAME
```

## Run Locally

No build tools or package installation are required.

- **Option 1:** Open `index.html` directly in a modern web browser.
- **Option 2:** Open the project folder in Visual Studio Code and use the **Live Server** extension to serve `index.html` locally.

## Privacy

LogCleaner is designed to run entirely on the client side. The pasted log text is processed by JavaScript in your browser and is not sent to a LogCleaner backend. Avoid sharing sensitive logs in public repositories, screenshots, or support requests; browser-local processing does not remove sensitive information from the text itself.

## License

This project is distributed under the [MIT License](LICENSE). Update the copyright holder placeholder in `LICENSE` before publishing if needed.
