
import { useEffect, useState } from "react";
import "./App.css";

const badgeMessages = [
  "SMART MESSAGE SECURITY",
  "AI-POWERED MESSAGE CHECK",
  "SPAM PATTERN ANALYSIS",
  "SAFER MESSAGING"
];

function getRiskClass(level = "") {
  const normalized = level.toLowerCase();
  if (normalized === "low") return "risk-low";
  if (normalized === "medium") return "risk-medium";
  if (normalized === "high") return "risk-high";
  return "risk-unknown";
}

function URLReport({ urls }) {
  if (!urls || urls.length === 0) return null;

  return (
    <div className="url-report-list">
      {urls.map((item, index) => (
        <article
          className="url-report-card"
          key={`${item.normalized_url || item.url}-${index}`}
        >
          <div className="url-report-top">
            <span className="url-number">LINK {index + 1}</span>
            <span className={`risk-badge ${getRiskClass(item.risk_level)}`}>
              {item.risk_level || "Unknown"} Structural Risk
            </span>
          </div>

          <p className="url-address">{item.url || item.normalized_url}</p>

          <div className="url-domain-row">
            <span>Domain</span>
            <strong>{item.domain || "Not available"}</strong>
          </div>

          <div className="url-check-grid">
            <div className={item.valid_format ? "check-pass" : "check-fail"}>
              <span>{item.valid_format ? "✓" : "✕"}</span>
              Valid format
            </div>

            <div className={item.https ? "check-pass" : "check-fail"}>
              <span>{item.https ? "✓" : "!"}</span>
              HTTPS {item.https ? "Present" : "Not detected"}
            </div>
          </div>

          <div className="url-domain-row">
            <span>Live Security Verification</span>
            <strong>Not performed</strong>
          </div>

          <p className="verification-explanation">
            This website has not been checked against a live phishing or malware database.
          </p>

          <div className="url-indicators">
            <strong>Security Indicators</strong>

            {Array.isArray(item.indicators) && item.indicators.length > 0 ? (
              <ul>
                {item.indicators.map((indicator, indicatorIndex) => (
                  <li key={indicatorIndex}>{indicator}</li>
                ))}
              </ul>
            ) : (
              <p>No indicators provided.</p>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

function App() {
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [badgeIndex, setBadgeIndex] = useState(0);

  const [showHistory, setShowHistory] = useState(false);
  const [searchHistory, setSearchHistory] = useState("");
  const [historyFilter, setHistoryFilter] = useState("All");
  const [selectedHistory, setSelectedHistory] = useState(null);

  const [history, setHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("cloudmail-history") || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("cloudmail-history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    const timer = setInterval(() => {
      setBadgeIndex((old) => (old + 1) % badgeMessages.length);
    }, 3500);

    return () => clearInterval(timer);
  }, []);

  const URL_PATTERN =
    /(?:https?:\/\/|www\.)[^\s<>"']+|\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|net|org|edu|gov|in|co|io|info|biz|xyz|online|site|app)(?:\/[^\s<>"']*)?/gi;

  function isUrlOnly(text = "") {
    const matches = text.match(URL_PATTERN);

    if (!matches || matches.length === 0) {
      return false;
    }

    let remainingText = text;

    matches.forEach((url) => {
      remainingText = remainingText.replace(url, " ");
    });

    remainingText = remainingText
      .replace(/[\s.,!?;:()[\]{}<>]+/g, "")
      .trim();

    return remainingText.length === 0;
  }

  function openHistory() {
    setSelectedHistory(null);
    setSearchHistory("");
    setHistoryFilter("All");
    setShowHistory(true);
  }

  function closeHistory() {
    setShowHistory(false);
    setSelectedHistory(null);
  }

  async function handleAnalyze() {
    if (!message.trim()) {
      setError("Please enter a message or URL first.");
      setResult(null);
      setNotice("");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");
    setResult(null);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/analyze",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: message.trim()
          })
        }
      );

      if (!response.ok) {
        throw new Error(
          `Analysis failed. Server returned status ${response.status}.`
        );
      }

      const data = await response.json();

      const urls = Array.isArray(data.url_analysis)
        ? data.url_analysis
        : [];

      const urlCount = Number(
        data.urls_found ?? urls.length
      );

      const urlOnly =
        data.input_type === "url_only" ||
        data.url_only === true ||
        isUrlOnly(data.original_message || message);

      const updatedData = {
        ...data,
        urls_found: urlCount,
        url_analysis: urls,
        isUrlOnly: urlOnly
      };

      setResult(updatedData);

      if (urlOnly) {
        setNotice(
          "URL analysis completed. Review the structural risk indicators before opening this link."
        );
      } else if (data.prediction === "Spam") {
        setNotice(
          "This message looks suspicious. Avoid clicking unfamiliar links."
        );
      } else if (urlCount > 0) {
        setNotice(
          "This message looks like Ham, but contains links. Review the URL report separately."
        );
      } else {
        setNotice(
          "This message looks like a normal conversation according to the ML model."
        );
      }

      const newEntry = {
        id: Date.now(),
        message: data.original_message || message.trim(),
        date: new Date().toLocaleString(),
        prediction: data.prediction,
        spamProbability: data.spam_probability,
        hamProbability: data.ham_probability,
        cleanedMessage: data.cleaned_message,
        inputType: urlOnly ? "URL" : "Message",
        urlsFound: urlCount,
        urlAnalysis: urls
      };

      setHistory((old) => [newEntry, ...old]);

    } catch (err) {
      if (err instanceof TypeError) {
        setError(
          "Backend connection failed. Start the backend using: uvicorn main:app --reload"
        );
      } else {
        setError(
          err.message || "Something went wrong. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  function handleClear() {
    setMessage("");
    setResult(null);
    setNotice("");
    setError("");
  }

  function handleDelete(id) {
    setHistory((old) =>
      old.filter((item) => item.id !== id)
    );

    if (selectedHistory?.id === id) {
      setSelectedHistory(null);
    }
  }

  function handleClearHistory() {
    if (history.length === 0) return;

    const confirmed = window.confirm(
      "Delete all saved analysis history?"
    );

    if (confirmed) {
      setHistory([]);
      setSelectedHistory(null);
    }
  }

  const messageHistory = history.filter(
    (item) => item.inputType !== "URL"
  );

  const messageAnalyses = messageHistory.length;

  const spamCount = messageHistory.filter(
    (item) => item.prediction === "Spam"
  ).length;

  const hamCount = messageHistory.filter(
    (item) => item.prediction === "Ham"
  ).length;

  const urlCount = history.filter(
    (item) => item.inputType === "URL"
  ).length;

  const spamRate =
    messageAnalyses > 0
      ? ((spamCount / messageAnalyses) * 100).toFixed(1)
      : "0.0";

  const hamRate =
    messageAnalyses > 0
      ? ((hamCount / messageAnalyses) * 100).toFixed(1)
      : "0.0";

  const filteredHistory = history.filter((item) => {
    const matchesSearch = (item.message || "")
      .toLowerCase()
      .includes(searchHistory.toLowerCase());

    const matchesFilter =
      historyFilter === "All" ||
      (historyFilter === "URL" && item.inputType === "URL") ||
      (historyFilter === "Spam" &&
        item.inputType !== "URL" &&
        item.prediction === "Spam") ||
      (historyFilter === "Ham" &&
        item.inputType !== "URL" &&
        item.prediction === "Ham");

    return matchesSearch && matchesFilter;
  });

  const displayedProbability =
    result?.prediction === "Spam"
      ? result.spam_probability
      : result?.ham_probability;

  const selectedProbability =
    selectedHistory?.prediction === "Spam"
      ? selectedHistory.spamProbability
      : selectedHistory?.hamProbability;

  return (
    <div className="app">
      <div className="background-effects">
        <div className="glow glow-one"></div>
        <div className="glow glow-two"></div>
        <div className="glow glow-three"></div>
      </div>

      <header className="header">
        <div className="brand">
          <div className="brand-icon">
            <svg viewBox="0 0 48 48" fill="none">
              <path
                d="M24 4L40 10V21C40 31 33.5 39 24 44C14.5 39 8 31 8 21V10L24 4Z"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />

              <rect
                x="14"
                y="16"
                width="20"
                height="14"
                rx="2.5"
                stroke="currentColor"
                strokeWidth="2"
              />

              <path
                d="M15 18L24 25L33 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <span>
            CloudMail <strong>AI</strong>
          </span>
        </div>

        <div className="header-actions">
          <button
            className="history-btn"
            type="button"
            onClick={openHistory}
          >
            <span className="history-icon">↺</span>
            History

            {history.length > 0 && (
              <span className="history-count">
                {history.length}
              </span>
            )}
          </button>

          <span className="header-label">
            MESSAGE SECURITY
          </span>
        </div>
      </header>

      <main className="container">
        <section className="hero">
          <span className="hero-eyebrow" key={badgeIndex}>
            <span className="eyebrow-dot"></span>
            {badgeMessages[badgeIndex]}
          </span>

          <h1>
            Spam &amp; Ham{" "}
            <span className="hero-highlight">
              Detector
            </span>
          </h1>

          <p>
            Check messages and links for suspicious patterns before you reply or click.
          </p>
        </section>

        <div
          className={`analyzer-layout ${
            result && !result.isUrlOnly ? "has-result" : ""
          }`}
        >
          <section className="analyzer-card">
            <div className="card-top-line"></div>

            <div className="card-heading">
              <div>
                <span className="section-label">
                  MESSAGE &amp; URL ANALYSIS
                </span>

                <h2>Check your message or link</h2>

                <p>
                  Paste an SMS, email message, or website URL below.
                </p>
              </div>

              <div className="input-icon">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M3 6.5C3 5.67 3.67 5 4.5 5h15c.83 0 1.5.67 1.5 1.5v11c0 .83-.67 1.5-1.5 1.5h-15c-.83 0-1.5-.67-1.5-1.5v-11Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />

                  <path
                    d="m4 7 8 6 8-6"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            <label htmlFor="message">
              Your message or URL
            </label>

            <textarea
              id="message"
              placeholder="Paste your SMS, email, or URL here..."
              rows="5"
              maxLength={5000}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setError("");
                setResult(null);
                setNotice("");
              }}
            />

            <div className="input-footer">
              <span>Maximum 5,000 characters</span>
              <span>{message.length}/5000</span>
            </div>

            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}

            <div className="button-group">
              <button
                className="analyze-btn"
                type="button"
                onClick={handleAnalyze}
                disabled={loading}
              >
                {loading ? "Analyzing..." : "Analyze"}
                {!loading && <span>→</span>}
              </button>

              <button
                className="clear-btn"
                type="button"
                onClick={handleClear}
              >
                Clear
              </button>
            </div>
          </section>

          {result && !result.isUrlOnly && (
            <section className="result-column" aria-live="polite">
              <div
                className={`result-card ${
                  result.prediction === "Spam"
                    ? "result-spam"
                    : "result-ham"
                }`}
              >
                <span className="section-label">
                  MESSAGE ANALYSIS RESULT
                </span>

                <h2>
                  {result.prediction === "Spam"
                    ? "😱 Spam Message Detected!"
                    : "🥳 Ham Message!"}
                </h2>

                <p className="result-notice">
                  {notice}
                </p>

                <div className="probability-heading">
                  <span>
                    {result.prediction === "Spam"
                      ? "Spam probability"
                      : "Ham probability"}
                  </span>

                  <strong>{displayedProbability}%</strong>
                </div>

                <div className="probability-track">
                  <div
                    className={`probability-fill ${
                      result.prediction === "Spam"
                        ? "spam-fill"
                        : "ham-fill"
                    }`}
                    style={{
                      width: `${displayedProbability}%`
                    }}
                  ></div>
                </div>

                <div className="cleaned-message">
                  <strong>Processed message</strong>

                  <p>
                    {result.cleaned_message ||
                      "(No words remaining after preprocessing)"}
                  </p>
                </div>

                <p className="result-disclaimer">
                  This is a prediction from the trained ML model,
                  not a guarantee that a message or link is safe.
                </p>
              </div>
            </section>
          )}
        </div>

        {result && result.urls_found > 0 && (
          <section className="url-security-section" aria-live="polite">
            <div className="url-section-heading">
              <div>
                <span className="section-label">
                  LINK SECURITY CHECK
                </span>

                <h2>
                  {result.isUrlOnly
                    ? "URL Security Report"
                    : "Detected URL Security Report"}
                </h2>

                <p>
                  Review the structural risk indicators for each detected link.
                </p>
              </div>

              <div className="url-count">
                <strong>{result.urls_found}</strong>
                <span>URLs found</span>
              </div>
            </div>

            <URLReport urls={result.url_analysis} />

            <p className="url-disclaimer">
              <strong>Important:</strong> Low structural risk does not
              mean a website is safe. This tool checks URL structure
              and basic suspicious patterns only. It does not perform
              live phishing, malware, or reputation checks.
              Always verify unfamiliar links before opening them.
            </p>
          </section>
        )}

        {/* Model performance is intentionally not displayed to users. */}

        <p className="privacy-note">
          CloudMail AI · Intelligent Message Security Assistant
        </p>
      </main>

      <footer className="footer">
        <span>CloudMail AI</span>
        <span>© 2026</span>
      </footer>

      {showHistory && (
        <div
          className="history-overlay"
          onClick={closeHistory}
        >
          <aside
            className="history-panel"
            onClick={(e) => e.stopPropagation()}
            aria-label="Analysis History Dashboard"
          >
            <div className="history-header">
              <div>
                <span className="section-label">
                  YOUR ACTIVITY
                </span>

                <h2>Analysis History</h2>
                <p>Track your previous analyses.</p>
              </div>

              <button
                className="back-history-btn"
                type="button"
                onClick={closeHistory}
              >
                ← Back to Analyzer
              </button>
            </div>

            {selectedHistory ? (
              <div className="history-detail-view">
                <button
                  className="detail-back-btn"
                  type="button"
                  onClick={() => setSelectedHistory(null)}
                >
                  ← Back to History
                </button>

                <div
                  className={`detail-result-card ${
                    selectedHistory.inputType === "URL"
                      ? "url-only-result"
                      : selectedHistory.prediction === "Spam"
                        ? "result-spam"
                        : "result-ham"
                  }`}
                >
                  <span className="section-label">
                    SAVED ANALYSIS
                  </span>

                  <h3>
                    {selectedHistory.inputType === "URL"
                      ? "🔗 URL Analysis"
                      : selectedHistory.prediction === "Spam"
                        ? "😱 Spam Message"
                        : "🥳 Ham Message"}
                  </h3>

                  <p className="detail-date">
                    {selectedHistory.date}
                  </p>

                  {selectedHistory.inputType !== "URL" && (
                    <>
                      <div className="detail-probability">
                        <span>
                          {selectedHistory.prediction === "Spam"
                            ? "Spam probability"
                            : "Ham probability"}
                        </span>

                        <strong>
                          {selectedProbability ?? "—"}%
                        </strong>
                      </div>

                      <div className="probability-track">
                        <div
                          className={`probability-fill ${
                            selectedHistory.prediction === "Spam"
                              ? "spam-fill"
                              : "ham-fill"
                          }`}
                          style={{
                            width: `${Number(selectedProbability) || 0}%`
                          }}
                        ></div>
                      </div>
                    </>
                  )}
                </div>

                <div className="detail-message-card">
                  <span className="detail-label">
                    ORIGINAL INPUT
                  </span>

                  <p>{selectedHistory.message}</p>
                </div>

                {selectedHistory.inputType !== "URL" && (
                  <div className="detail-message-card">
                    <span className="detail-label">
                      PROCESSED MESSAGE
                    </span>

                    <p>
                      {selectedHistory.cleanedMessage ||
                        "No processed message available."}
                    </p>
                  </div>
                )}

                {selectedHistory.inputType !== "URL" && (
                  <div className="detail-probability-list">
                    <div>
                      <span>Spam probability</span>
                      <strong>
                        {selectedHistory.spamProbability ?? "—"}%
                      </strong>
                    </div>

                    <div>
                      <span>Ham probability</span>
                      <strong>
                        {selectedHistory.hamProbability ?? "—"}%
                      </strong>
                    </div>
                  </div>
                )}

                {(selectedHistory.urlAnalysis || []).length > 0 && (
                  <>
                    <div className="detail-url-heading">
                      <h3>URL Security Report</h3>
                      <span>
                        {selectedHistory.urlsFound || 0} URLs
                      </span>
                    </div>

                    <URLReport urls={selectedHistory.urlAnalysis} />

                    <p className="url-disclaimer">
                      <strong>Important:</strong> Low structural risk
                      does not mean a website is safe. Live phishing
                      and malware verification has not been performed.
                    </p>
                  </>
                )}

                <button
                  className="detail-delete-btn"
                  type="button"
                  onClick={() => handleDelete(selectedHistory.id)}
                >
                  Delete This Analysis
                </button>
              </div>
            ) : (
              <>
                <div className="history-stats">
                  <div className="history-stat-card total-stat">
                    <span className="stat-icon">📊</span>
                    <span className="stat-title">Message Analyses</span>
                    <strong>{messageAnalyses}</strong>
                  </div>

                  <div className="history-stat-card spam-stat">
                    <span className="stat-icon">😱</span>
                    <span className="stat-title">Spam Detected</span>
                    <strong>{spamCount}</strong>
                  </div>

                  <div className="history-stat-card ham-stat">
                    <span className="stat-icon">🥳</span>
                    <span className="stat-title">Ham Detected</span>
                    <strong>{hamCount}</strong>
                  </div>
                </div>

                <div className="history-chart-card">
                  <div className="chart-card-heading">
                    <div>
                      <h3>Analysis Overview</h3>
                      <p>
                        Spam vs Ham distribution · message checks only
                      </p>
                    </div>

                    <strong>{messageAnalyses}</strong>
                  </div>

                  <div className="distribution-track">
                    <div
                      className="distribution-spam"
                      style={{ width: `${spamRate}%` }}
                    ></div>

                    <div
                      className="distribution-ham"
                      style={{ width: `${hamRate}%` }}
                    ></div>
                  </div>

                  <div className="distribution-legend">
                    <span>
                      <i className="legend-dot spam-dot"></i>
                      Spam {spamRate}%
                    </span>

                    <span>
                      <i className="legend-dot ham-dot"></i>
                      Ham {hamRate}%
                    </span>
                  </div>

                  <p className="history-url-count">
                    🔗 URL-only analyses: {urlCount}
                  </p>
                </div>

                <div className="history-search">
                  <span>⌕</span>

                  <input
                    type="text"
                    placeholder="Search messages or URLs..."
                    value={searchHistory}
                    onChange={(e) =>
                      setSearchHistory(e.target.value)
                    }
                  />
                </div>

                <div className="history-filter-row">
                  {["All", "Spam", "Ham", "URL"].map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      className={`history-filter ${
                        historyFilter === filter ? "active" : ""
                      }`}
                      onClick={() => setHistoryFilter(filter)}
                    >
                      {filter === "All"
                        ? `All (${history.length})`
                        : filter === "Spam"
                          ? `😱 Spam (${spamCount})`
                          : filter === "Ham"
                            ? `🥳 Ham (${hamCount})`
                            : `🔗 URL (${urlCount})`}
                    </button>
                  ))}
                </div>

                <div className="history-list">
                  <div className="history-list-heading">
                    <h3>Recent Analyses</h3>
                    <span>{filteredHistory.length} records</span>
                  </div>

                  {filteredHistory.length === 0 ? (
                    <div className="empty-history">
                      <div className="empty-history-icon">↺</div>

                      <h3>No messages found</h3>

                      <p>
                        {history.length === 0
                          ? "Your checked messages and URLs will appear here."
                          : "Try another search or filter."}
                      </p>
                    </div>
                  ) : (
                    filteredHistory.map((item) => (
                      <div className="history-item" key={item.id}>
                        <div className="history-item-top">
                          <span
                            className={`result-badge ${
                              item.inputType === "URL"
                                ? "url-history-badge"
                                : item.prediction === "Spam"
                                  ? "spam-badge"
                                  : "ham-badge"
                            }`}
                          >
                            {item.inputType === "URL"
                              ? "🔗 URL"
                              : item.prediction === "Spam"
                                ? "😱 Spam"
                                : "🥳 Ham"}
                          </span>

                          <button
                            className="delete-entry"
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            aria-label="Delete analysis"
                          >
                            ×
                          </button>
                        </div>

                        <p className="history-message">
                          {item.message}
                        </p>

                        <div className="history-item-bottom">
                          <span className="history-date">
                            {item.date}
                          </span>

                          <button
                            className="view-details-btn"
                            type="button"
                            onClick={() => setSelectedHistory(item)}
                          >
                            View Details →
                          </button>
                        </div>

                        {item.inputType !== "URL" && (
                          <div className="history-item-probability">
                            <span>
                              {item.prediction === "Spam"
                                ? "Spam probability"
                                : "Ham probability"}
                            </span>

                            <strong>
                              {item.prediction === "Spam"
                                ? item.spamProbability ?? "—"
                                : item.hamProbability ?? "—"}%
                            </strong>
                          </div>
                        )}

                        {item.urlsFound > 0 && (
                          <div className="history-url-count">
                            🔗 {item.urlsFound} URL(s) detected
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div className="history-footer">
                  <button
                    className="clear-history-btn"
                    type="button"
                    onClick={handleClearHistory}
                    disabled={history.length === 0}
                  >
                    Clear All History
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

export default App;
