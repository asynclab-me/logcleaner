    /* ==========================================================================
       2. APPLICATION STATE & DOM REFERENCES
       ========================================================================== */
    const state = {
      hasAnalyzed: false,
      totalLines: 0,
      errorCount: 0,
      warningCount: 0,
      firstErrorLine: null,
      groupedEntries: [], // Deduplicated & frequency-sorted log entries
      activeFilter: "hide-info", // Default hides INFO & DEBUG lines
      searchQuery: ""
    };

    const dom = {
      logInput: document.getElementById("logInput"),
      rawLineCount: document.getElementById("rawLineCount"),
      analyzeBtn: document.getElementById("analyzeBtn"),
      clearBtn: document.getElementById("clearBtn"),
      copyBtn: document.getElementById("copyBtn"),
      copyBtnText: document.getElementById("copyBtnText"),
      loadSampleBtn: document.getElementById("loadSampleBtn"),
      summaryText: document.getElementById("summaryText"),
      pillErrors: document.getElementById("pillErrors"),
      pillWarnings: document.getElementById("pillWarnings"),
      pillTotal: document.getElementById("pillTotal"),
      pillFirstError: document.getElementById("pillFirstError"),
      filterButtons: document.querySelectorAll(".filter-btn"),
      countAll: document.getElementById("countAll"),
      countErrors: document.getElementById("countErrors"),
      countErrorWarn: document.getElementById("countErrorWarn"),
      countHideInfo: document.getElementById("countHideInfo"),
      searchInput: document.getElementById("searchInput"),
      searchClearBtn: document.getElementById("searchClearBtn"),
      resultsList: document.getElementById("resultsList"),
      toast: document.getElementById("toast")
    };

    /* ==========================================================================
       3. CLASSIFICATION & LOG PARSING LOGIC
       ========================================================================== */

    /**
     * Categorizes a single log line according to priority:
     * 1. Error: ERROR, Exception, FATAL, FAILED, Crash
     * 2. Warning: WARNING, WARN
     * 3. Info: INFO, DEBUG (hidden by default)
     * 4. Other: General unprefixed lines
     */
    function classifyLine(line) {
      if (/\b(ERROR|Exception|FATAL|FAILED|Crash)\b/i.test(line) || /Exception/i.test(line)) {
        return "error";
      }
      if (/\b(WARNING|WARN)\b/i.test(line)) {
        return "warning";
      }
      if (/\b(INFO|DEBUG)\b/i.test(line)) {
        return "info";
      }
      return "other";
    }

    /**
     * Normalizes a log line by stripping leading timestamps so identical errors
     * occurring at different timestamps are accurately grouped and counted.
     */
    function normalizeForGrouping(line) {
      return line
        .replace(/^\[?\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?Z?\]?\s*/i, "")
        .replace(/^\[?\d{2}:\d{2}:\d{2}(?:[.,]\d+)?\]?\s*/i, "")
        .trim();
    }

    /**
     * Matches an error line against ERROR_DB entries.
     * Uses word boundaries for numeric HTTP codes (404, 500) to avoid matching timestamps.
     */
    function findErrorSuggestion(line) {
      for (let i = 0; i < ERROR_DB.length; i++) {
        const entry = ERROR_DB[i];
        const kw = entry.keyword;
        if (/^\d+$/.test(kw)) {
          const numRegex = new RegExp("\\b" + kw + "\\b");
          if (numRegex.test(line)) {
            return entry;
          }
        } else if (line.toLowerCase().includes(kw.toLowerCase())) {
          return entry;
        }
      }
      return null;
    }

    /**
     * Parses raw text from the textarea, updates summary counters, groups duplicates,
     * and sorts the most frequent errors to the top.
     */
    function analyzeLogs(showNotification = true) {
      const rawText = dom.logInput.value;

      if (!rawText.trim()) {
        if (showNotification) {
          showToast("Please paste a log first, or click 'Load Sample Log'.");
          dom.logInput.focus();
        }
        return;
      }

      const lines = rawText.split(/\r?\n/);
      let totalNonEmptyLines = 0;
      let totalErrors = 0;
      let totalWarnings = 0;
      let firstErrorLine = null;

      // Map keyed by category + normalized text to count occurrences
      const groupMap = new Map();

      lines.forEach((rawLine, index) => {
        const lineNumber = index + 1;
        if (!rawLine.trim()) return; // Skip purely blank lines

        totalNonEmptyLines++;
        const category = classifyLine(rawLine);

        if (category === "error") {
          totalErrors++;
          if (firstErrorLine === null) {
            firstErrorLine = lineNumber;
          }
        } else if (category === "warning") {
          totalWarnings++;
        }

        const normalizedKey = category + "::" + normalizeForGrouping(rawLine);

        if (groupMap.has(normalizedKey)) {
          const existing = groupMap.get(normalizedKey);
          existing.count += 1;
          existing.lineNumbers.push(lineNumber);
        } else {
          groupMap.set(normalizedKey, {
            category,
            sampleLine: rawLine.trim(),
            count: 1,
            firstLine: lineNumber,
            lineNumbers: [lineNumber],
            suggestion: category === "error" ? findErrorSuggestion(rawLine) : null
          });
        }
      });

      // Sort: Errors first (highest frequency at top), then Warnings (highest frequency), then Others/Info
      const categoryPriority = { error: 1, warning: 2, other: 3, info: 4 };
      const sortedEntries = Array.from(groupMap.values()).sort((a, b) => {
        if (categoryPriority[a.category] !== categoryPriority[b.category]) {
          return categoryPriority[a.category] - categoryPriority[b.category];
        }
        if (b.count !== a.count) {
          return b.count - a.count;
        }
        return a.firstLine - b.firstLine;
      });

      state.hasAnalyzed = true;
      state.totalLines = totalNonEmptyLines;
      state.errorCount = totalErrors;
      state.warningCount = totalWarnings;
      state.firstErrorLine = firstErrorLine;
      state.groupedEntries = sortedEntries;

      updateSummaryUI();
      updateFilterCounts();
      renderResults();

      if (showNotification) {
        showToast(`Analyzed ${totalNonEmptyLines} lines — found ${totalErrors} error(s).`);
      }
    }

    /* ==========================================================================
       4. UI RENDERING & SEARCH HIGHLIGHTING
       ========================================================================== */

    function updateSummaryUI() {
      const firstLineLabel = state.firstErrorLine !== null ? state.firstErrorLine : "None";
      dom.summaryText.textContent =
        `Found ${state.errorCount} Errors, ${state.warningCount} Warnings, ${state.totalLines} Total Lines. First error on line ${firstLineLabel}`;

      dom.pillErrors.textContent = `${state.errorCount} Errors`;
      dom.pillWarnings.textContent = `${state.warningCount} Warnings`;
      dom.pillTotal.textContent = `${state.totalLines} Total Lines`;
      dom.pillFirstError.textContent = `First Error: ${state.firstErrorLine !== null ? "Line " + state.firstErrorLine : "None"}`;
    }

    function updateFilterCounts() {
      let all = 0;
      let errors = 0;
      let errorWarn = 0;
      let hideInfo = 0;

      state.groupedEntries.forEach((item) => {
        all++;
        if (item.category === "error") errors++;
        if (item.category === "error" || item.category === "warning") errorWarn++;
        if (item.category !== "info") hideInfo++;
      });

      dom.countAll.textContent = all;
      dom.countErrors.textContent = errors;
      dom.countErrorWarn.textContent = errorWarn;
      dom.countHideInfo.textContent = hideInfo;
    }

    /**
     * Filters state.groupedEntries according to active filter pill & search query.
     */
    function getFilteredEntries() {
      const query = state.searchQuery.trim().toLowerCase();

      return state.groupedEntries.filter((item) => {
        // 1. Category filter
        if (state.activeFilter === "errors" && item.category !== "error") return false;
        if (state.activeFilter === "error-warning" && item.category !== "error" && item.category !== "warning") return false;
        if (state.activeFilter === "hide-info" && item.category === "info") return false;

        // 2. Keyword search filter
        if (query) {
          const inLine = item.sampleLine.toLowerCase().includes(query);
          const inSuggestion = item.suggestion &&
            (item.suggestion.keyword.toLowerCase().includes(query) ||
             item.suggestion.meaning.toLowerCase().includes(query) ||
             item.suggestion.solution.toLowerCase().includes(query));
          if (!inLine && !inSuggestion) return false;
        }

        return true;
      });
    }

    /**
     * Safely appends text with highlighted search matches into a parent element
     * without using unsafe innerHTML on user log input.
     */
    function appendHighlightedText(container, text, query) {
      if (!query) {
        container.textContent = text;
        return;
      }

      const lowerText = text.toLowerCase();
      const lowerQuery = query.toLowerCase();
      let startIndex = 0;
      let matchIndex = lowerText.indexOf(lowerQuery, startIndex);

      while (matchIndex !== -1) {
        if (matchIndex > startIndex) {
          container.appendChild(document.createTextNode(text.slice(startIndex, matchIndex)));
        }
        const mark = document.createElement("mark");
        mark.className = "search-highlight";
        mark.textContent = text.slice(matchIndex, matchIndex + query.length);
        container.appendChild(mark);

        startIndex = matchIndex + query.length;
        matchIndex = lowerText.indexOf(lowerQuery, startIndex);
      }

      if (startIndex < text.length) {
        container.appendChild(document.createTextNode(text.slice(startIndex)));
      }
    }

    function renderResults() {
      dom.resultsList.innerHTML = "";

      if (!state.hasAnalyzed) {
        dom.resultsList.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#A1A1AA" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
              </svg>
            </div>
            <h3>Ready to Clean Your Logs</h3>
            <p>Paste your application, server, or build logs on the left and tap <strong>Analyze Log</strong> to extract errors and plain-English solutions.</p>
          </div>
        `;
        return;
      }

      const filtered = getFilteredEntries();

      if (filtered.length === 0) {
        dom.resultsList.innerHTML = `
          <div class="empty-state">
            <h3>No Matching Log Lines</h3>
            <p>Try switching the filter button above (such as <strong>[All]</strong>) or clearing your search keyword.</p>
          </div>
        `;
        return;
      }

      const fragment = document.createDocumentFragment();
      const query = state.searchQuery.trim();

      filtered.forEach((item) => {
        const card = document.createElement("article");
        card.className = `log-item cat-${item.category}`;

        // Meta Header Row
        const meta = document.createElement("div");
        meta.className = "log-item-meta";

        const metaLeft = document.createElement("div");
        metaLeft.className = "meta-left";

        const catBadge = document.createElement("span");
        catBadge.className = `badge-cat badge-${item.category}`;
        catBadge.textContent = item.category === "other" ? "LOG" : item.category.toUpperCase();
        metaLeft.appendChild(catBadge);

        const lineTag = document.createElement("span");
        lineTag.className = "line-tag";
        if (item.count > 1) {
          const previewLines = item.lineNumbers.slice(0, 4).join(", ");
          const extra = item.lineNumbers.length > 4 ? ` +${item.lineNumbers.length - 4} more` : "";
          lineTag.textContent = `Lines ${previewLines}${extra}`;
        } else {
          lineTag.textContent = `Line ${item.firstLine}`;
        }
        metaLeft.appendChild(lineTag);

        meta.appendChild(metaLeft);

        // Occurrence Counter Badge (shown on all errors or any repeated lines)
        if (item.category === "error" || item.count > 1) {
          const freqBadge = document.createElement("span");
          freqBadge.className = item.category === "warning" ? "freq-badge warn-freq" : "freq-badge";
          freqBadge.textContent = `${item.count}× ${item.count === 1 ? "occurrence" : "occurrences"}`;
          meta.appendChild(freqBadge);
        }

        card.appendChild(meta);

        // Log Line Body
        const lineText = document.createElement("div");
        lineText.className = "log-line-text";
        appendHighlightedText(lineText, item.sampleLine, query);
        card.appendChild(lineText);

        // ERROR_DB Beginner Suggestion Box (only if matched in ERROR_DB)
        if (item.suggestion) {
          const box = document.createElement("div");
          box.className = "solution-box";

          const meaningRow = document.createElement("div");
          meaningRow.className = "solution-row";
          const meaningLabel = document.createElement("span");
          meaningLabel.className = "solution-label";
          meaningLabel.textContent = "Meaning:";
          meaningRow.appendChild(meaningLabel);
          meaningRow.appendChild(document.createTextNode(item.suggestion.meaning));

          const solutionRow = document.createElement("div");
          solutionRow.className = "solution-row";
          const solutionLabel = document.createElement("span");
          solutionLabel.className = "solution-label fix";
          solutionLabel.textContent = "Solution:";
          solutionRow.appendChild(solutionLabel);
          solutionRow.appendChild(document.createTextNode(item.suggestion.solution));

          box.appendChild(meaningRow);
          box.appendChild(solutionRow);
          card.appendChild(box);
        }

        fragment.appendChild(card);
      });

      dom.resultsList.appendChild(fragment);
    }

    /* ==========================================================================
       5. CLIPBOARD COPY, CLEAR, SAMPLE DATA & TOAST HELPERS
       ========================================================================== */
    let toastTimer = null;

    function showToast(message) {
      dom.toast.textContent = message;
      dom.toast.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        dom.toast.classList.remove("show");
      }, 2600);
    }

    function updateRawLineIndicator() {
      const val = dom.logInput.value;
      const count = val.trim() ? val.split(/\r?\n/).length : 0;
      dom.rawLineCount.textContent = `${count} ${count === 1 ? "line" : "lines"}`;
    }

    function copyResultsToClipboard() {
      if (!state.hasAnalyzed) {
        showToast("Nothing to copy yet — analyze a log first.");
        return;
      }

      const filtered = getFilteredEntries();
      const outputLines = [
        "=== LogCleaner Report ===",
        dom.summaryText.textContent,
        ""
      ];

      filtered.forEach((item) => {
        const countTag = item.count > 1 ? ` [${item.count}x]` : "";
        outputLines.push(`[${item.category.toUpperCase()}]${countTag} (Line ${item.firstLine}) ${item.sampleLine}`);
        if (item.suggestion) {
          outputLines.push(`   -> Meaning: ${item.suggestion.meaning}`);
          outputLines.push(`   -> Solution: ${item.suggestion.solution}`);
        }
      });

      const finalText = outputLines.join("\n");

      // Reliable clipboard helper supporting modern browsers and sandboxed iframes
      const markCopied = () => {
        dom.copyBtn.classList.add("btn-success-state");
        dom.copyBtnText.textContent = "Copied!";
        showToast("Filtered results copied to clipboard!");
        setTimeout(() => {
          dom.copyBtn.classList.remove("btn-success-state");
          dom.copyBtnText.textContent = "Copy Result";
        }, 2000);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(finalText).then(markCopied).catch(() => {
          fallbackCopyText(finalText, markCopied);
        });
      } else {
        fallbackCopyText(finalText, markCopied);
      }
    }

    function fallbackCopyText(text, onSuccess) {
      const tempArea = document.createElement("textarea");
      tempArea.value = text;
      tempArea.style.position = "fixed";
      tempArea.style.opacity = "0";
      document.body.appendChild(tempArea);
      tempArea.select();
      try {
        document.execCommand("copy");
        onSuccess();
      } catch (err) {
        showToast("Unable to copy automatically. Please select and copy manually.");
      }
      document.body.removeChild(tempArea);
    }

    function clearAll() {
      dom.logInput.value = "";
      dom.searchInput.value = "";
      dom.searchClearBtn.classList.remove("visible");

      state.hasAnalyzed = false;
      state.totalLines = 0;
      state.errorCount = 0;
      state.warningCount = 0;
      state.firstErrorLine = null;
      state.groupedEntries = [];
      state.searchQuery = "";

      updateRawLineIndicator();
      updateSummaryUI();
      updateFilterCounts();
      renderResults();
      showToast("Cleared input and results.");
    }

    const SAMPLE_LOG = `2026-12-06 16:10:01 INFO  [main] Starting LogCleaner demo microservice v2.4.1
2026-12-06 16:10:02 DEBUG [config] Loaded environment profile: production
2026-12-06 16:10:03 INFO  [db] Initializing PostgreSQL connection pool on port 5432
2026-12-06 16:10:04 ERROR [db] Connection refused: unable to reach database host 10.0.0.14:5432
2026-12-06 16:10:05 INFO  [auth] Checking session cache health...
2026-12-06 16:10:06 WARN  [cache] Redis response latency exceeded 450ms threshold
2026-12-06 16:10:07 ERROR [db] Connection refused: unable to reach database host 10.0.0.14:5432
2026-12-06 16:10:08 DEBUG [worker] Polling background queue batch #104
2026-12-06 16:10:09 ERROR [api] java.lang.NullPointerException: Cannot invoke "User.getEmail()" because "currentUser" is null
2026-12-06 16:10:10 INFO  [http] GET /health 200 OK (4ms)
2026-12-06 16:10:11 ERROR [db] Connection refused: unable to reach database host 10.0.0.14:5432
2026-12-06 16:10:12 WARNING [storage] Disk usage on /var/log reached 84%
2026-12-06 16:10:13 ERROR [http] HTTP 404 Not Found: /api/v2/invoices/export-csv
2026-12-06 16:10:14 ERROR [build] Failed to compile src/components/Dashboard.tsx - SyntaxError: Unexpected token '}'
2026-12-06 16:10:15 FATAL [jvm] java.lang.OutOfMemoryError: Java heap space exceeded 2048MB
2026-12-06 16:10:16 INFO  [worker] Shutting down idle threads gracefully`;

    /* ==========================================================================
       6. EVENT LISTENERS
       ========================================================================== */
    dom.logInput.addEventListener("input", updateRawLineIndicator);

    // Auto-analyze right after pasting a log for effortless UX
    dom.logInput.addEventListener("paste", () => {
      setTimeout(() => {
        updateRawLineIndicator();
        analyzeLogs(true);
      }, 20);
    });

    dom.analyzeBtn.addEventListener("click", () => analyzeLogs(true));
    dom.clearBtn.addEventListener("click", clearAll);
    dom.copyBtn.addEventListener("click", copyResultsToClipboard);

    dom.loadSampleBtn.addEventListener("click", () => {
      dom.logInput.value = SAMPLE_LOG;
      updateRawLineIndicator();
      analyzeLogs(true);
    });

    // Filter pill click handling
    dom.filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        dom.filterButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.activeFilter = btn.dataset.filter;
        renderResults();
      });
    });

    // Search input handling
    dom.searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      dom.searchClearBtn.classList.toggle("visible", state.searchQuery.length > 0);
      renderResults();
    });

    dom.searchClearBtn.addEventListener("click", () => {
      dom.searchInput.value = "";
      state.searchQuery = "";
      dom.searchClearBtn.classList.remove("visible");
      dom.searchInput.focus();
      renderResults();
    });
