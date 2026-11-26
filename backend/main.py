
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import joblib
import re
import ipaddress
import pandas as pd

from urllib.parse import urlparse
from nltk.corpus import stopwords

from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix
)


# =========================================
# CLOUDMAIL AI - FASTAPI APPLICATION
# =========================================

app = FastAPI(
    title="CloudMail AI",
    description="Intelligent Message and URL Security Assistant",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================
# LOAD TRAINED MODEL AND VECTORIZER
# =========================================

model = joblib.load("spam_model.pkl")
vectorizer = joblib.load("tfidf_vectorizer.pkl")

SPAM_THRESHOLD = getattr(model, "spam_threshold_", 0.5)

print("Machine Learning model loaded successfully!")
print("TF-IDF vectorizer loaded successfully!")
print(f"Spam decision threshold: {SPAM_THRESHOLD}")


# =========================================
# STOPWORDS
# =========================================

stop_words = set(stopwords.words("english"))
stop_words = stop_words - {"no", "nor", "not"}


# =========================================
# URL SECURITY CONFIGURATION
# =========================================

SHORTENERS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "ow.ly",
    "is.gd",
    "buff.ly",
    "cutt.ly",
    "rb.gy"
}

SUSPICIOUS_KEYWORDS = {
    "login",
    "verify",
    "verification",
    "account",
    "password",
    "bank",
    "wallet",
    "claim",
    "reward",
    "prize",
    "free",
    "urgent",
    "secure",
    "update",
    "confirm"
}


# =========================================
# URL DETECTION PATTERN
# =========================================

URL_PATTERN = re.compile(
    r"""(?ix)
    \b
    (?:
        https?://[^\s<>"']+
        |
        www\.[^\s<>"']+
        |
        (?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+
        (?:com|net|org|edu|gov|in|co|io|info|biz|xyz|online|site|app)
        (?:/[^\s<>"']*)?
    )
    """
)


# =========================================
# MESSAGE CLEANING
# =========================================

def clean_message(message):

    message = message.lower()

    message = re.sub(
        r'[^\w\s]',
        ' ',
        message
    )

    message = re.sub(
        r'\s+',
        ' ',
        message
    ).strip()

    words = [
        word
        for word in message.split()
        if word not in stop_words
    ]

    return " ".join(words)


# =========================================
# URL EXTRACTION
# =========================================

def extract_urls(message):

    matches = URL_PATTERN.findall(message)

    extracted_urls = []

    for url in matches:

        url = url.rstrip(".,!?;:)]}")

        if url and url not in extracted_urls:
            extracted_urls.append(url)

    return extracted_urls


# =========================================
# URL NORMALIZATION
# =========================================

def normalize_url(url):

    url = url.strip()

    if url.lower().startswith(("http://", "https://")):
        return url

    return "https://" + url


# =========================================
# URL ANALYSIS
# =========================================

def analyze_url(original_url):

    original_url = original_url.strip()

    has_protocol = bool(
        re.match(
            r"^https?://",
            original_url,
            re.IGNORECASE
        )
    )

    uses_https = original_url.lower().startswith("https://")
    uses_http = original_url.lower().startswith("http://")

    normalized_url = normalize_url(original_url)

    try:

        parsed = urlparse(normalized_url)
        domain = parsed.hostname

        if not domain:

            return {
                "url": original_url,
                "valid_format": False,
                "risk_score": 0,
                "risk_level": "Invalid URL",
                "https": False,
                "verification_status": "Not verified",
                "indicators": [
                    "Unable to identify a valid domain"
                ]
            }

        domain = domain.lower()

        indicators = []
        risk_score = 0

        # Missing protocol

        if not has_protocol:

            indicators.append(
                "Protocol not provided. HTTPS was assumed for parsing only."
            )

            risk_score += 5

        # HTTP connection

        if uses_http:

            indicators.append(
                "Uses HTTP instead of HTTPS"
            )

            risk_score += 15

        # IP address

        try:

            ipaddress.ip_address(domain)

            indicators.append(
                "Uses an IP address instead of a domain"
            )

            risk_score += 30

        except ValueError:
            pass

        # URL shortener

        if domain in SHORTENERS:

            indicators.append(
                "Uses a URL shortening service"
            )

            risk_score += 20

        # Suspicious keywords

        url_text = (
            parsed.netloc
            + parsed.path
            + parsed.query
        ).lower()

        found_keywords = [
            keyword
            for keyword in SUSPICIOUS_KEYWORDS
            if keyword in url_text
        ]

        if found_keywords:

            indicators.append(
                "Contains suspicious keywords: "
                + ", ".join(found_keywords)
            )

            risk_score += min(
                25,
                len(found_keywords) * 10
            )

        # Long URL

        if len(normalized_url) > 100:

            indicators.append(
                "Unusually long URL"
            )

            risk_score += 10

        # @ symbol

        if "@" in parsed.netloc:

            indicators.append(
                "Contains an unusual @ symbol"
            )

            risk_score += 25

        # Punycode

        if "xn--" in domain:

            indicators.append(
                "Contains a Punycode domain"
            )

            risk_score += 25

        # Multiple subdomains

        if len(domain.split(".")) > 3:

            indicators.append(
                "Contains multiple subdomains"
            )

            risk_score += 10

        risk_score = min(risk_score, 100)

        if risk_score >= 50:
            risk_level = "High"

        elif risk_score >= 20:
            risk_level = "Medium"

        else:
            risk_level = "Low"

        if not indicators:

            indicators.append(
                "No suspicious structural indicators detected"
            )

        return {
            "url": original_url,
            "normalized_url": normalized_url,
            "domain": domain,
            "valid_format": True,
            "https": uses_https,
            "risk_score": risk_score,
            "risk_level": risk_level,
            "verification_status": "Not verified",
            "indicators": indicators
        }

    except Exception:

        return {
            "url": original_url,
            "valid_format": False,
            "risk_score": 0,
            "risk_level": "Unable to analyze",
            "https": False,
            "verification_status": "Not verified",
            "indicators": [
                "URL parsing failed"
            ]
        }


# =========================================
# MODEL PERFORMANCE EVALUATION
# =========================================

def get_model_performance():

    file_path = "dataset/sms+spam+collection/SMSSpamCollection"

    data = pd.read_csv(
        file_path,
        sep="\t",
        header=None,
        names=["label", "message"]
    )

    # Convert labels into numerical values

    data["label"] = data["label"].map({
        "ham": 0,
        "spam": 1
    })

    # Remove duplicate messages

    data = data.drop_duplicates()

    # Clean messages using the same cleaning function

    data["cleaned_message"] = data["message"].apply(
        clean_message
    )

    X = data["cleaned_message"]
    y = data["label"]

    # Recreate original test split

    X_train_val, X_test, y_train_val, y_test = train_test_split(
        X,
        y,
        test_size=0.20,
        random_state=42,
        stratify=y
    )

    # Transform test messages using the saved vectorizer

    X_test_tfidf = vectorizer.transform(X_test)

    # Predict using the saved model

    probabilities = model.predict_proba(
        X_test_tfidf
    )

    spam_index = list(model.classes_).index(1)

    spam_probabilities = probabilities[:, spam_index]

    # Apply saved spam threshold

    predictions = (
        spam_probabilities >= SPAM_THRESHOLD
    ).astype(int)

    # Calculate metrics

    accuracy = accuracy_score(
        y_test,
        predictions
    )

    precision = precision_score(
        y_test,
        predictions,
        zero_division=0
    )

    recall = recall_score(
        y_test,
        predictions,
        zero_division=0
    )

    f1 = f1_score(
        y_test,
        predictions,
        zero_division=0
    )

    matrix = confusion_matrix(
        y_test,
        predictions,
        labels=[0, 1]
    )

    # Return evaluation results

    return {

        "accuracy": round(accuracy * 100, 2),

        "precision": round(precision * 100, 2),

        "recall": round(recall * 100, 2),

        "f1_score": round(f1 * 100, 2),

        "confusion_matrix": {

            "true_ham_predicted_ham": int(matrix[0][0]),

            "true_ham_predicted_spam": int(matrix[0][1]),

            "true_spam_predicted_ham": int(matrix[1][0]),

            "true_spam_predicted_spam": int(matrix[1][1])
        },

        "test_samples": int(len(y_test)),

        "threshold": round(
            SPAM_THRESHOLD * 100,
            2
        )
    }


# =========================================
# REQUEST MODEL
# =========================================

class MessageRequest(BaseModel):

    message: str


# =========================================
# HOME API
# =========================================

@app.get("/")
def home():

    return {
        "message": "Welcome to CloudMail AI Backend!",
        "status": "Running"
    }


# =========================================
# MODEL PERFORMANCE API
# =========================================

@app.get("/model-performance")
def model_performance():

    return get_model_performance()


# =========================================
# MESSAGE ANALYSIS API
# =========================================

@app.post("/analyze")
def analyze_message(data: MessageRequest):

    original_message = data.message.strip()

    if not original_message:

        return {
            "status": "Please enter a message or URL"
        }

    # Extract URLs

    extracted_urls = extract_urls(
        original_message
    )

    # Analyze URLs separately

    url_results = [
        analyze_url(url)
        for url in extracted_urls
    ]

    # Remove URLs to check remaining text

    remaining_text = original_message

    for url in extracted_urls:

        remaining_text = remaining_text.replace(
            url,
            " "
        )

    remaining_text = re.sub(
        r"[\s.,!?;:()[\]{}<>]+",
        "",
        remaining_text
    )

    url_only = bool(extracted_urls) and not remaining_text

    # URL-only input

    if url_only:

        return {

            "original_message": original_message,

            "cleaned_message": "",

            "input_type": "url_only",

            "url_only": True,

            "prediction": "Not applicable",

            "spam_probability": None,

            "ham_probability": None,

            "decision_threshold": round(
                SPAM_THRESHOLD * 100,
                2
            ),

            "urls_found": len(url_results),

            "url_analysis": url_results,

            "status": "URL analysis completed successfully"
        }

    # Remove URLs before message classification

    message_without_urls = URL_PATTERN.sub(
        " ",
        original_message
    )

    cleaned_message = clean_message(
        message_without_urls
    )

    # ML classification

    message_tfidf = vectorizer.transform(
        [cleaned_message]
    )

    probabilities = model.predict_proba(
        message_tfidf
    )[0]

    # Identify probability indices

    spam_index = list(model.classes_).index(1)

    ham_index = list(model.classes_).index(0)

    spam_probability_raw = probabilities[spam_index]

    ham_probability_raw = probabilities[ham_index]

    spam_probability = round(
        float(spam_probability_raw) * 100,
        2
    )

    ham_probability = round(
        float(ham_probability_raw) * 100,
        2
    )

    # Apply threshold

    prediction = (
        1 if spam_probability_raw >= SPAM_THRESHOLD else 0
    )

    result = "Spam" if prediction == 1 else "Ham"

    # Return response

    return {

        "original_message": original_message,

        "cleaned_message": cleaned_message,

        "input_type": "message",

        "url_only": False,

        "prediction": result,

        "spam_probability": spam_probability,

        "ham_probability": ham_probability,

        "decision_threshold": round(
            SPAM_THRESHOLD * 100,
            2
        ),

        "urls_found": len(url_results),

        "url_analysis": url_results,

        "status": "Analysis completed successfully"
    }
