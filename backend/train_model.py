
import pandas as pd
import re
import joblib
import numpy as np

from nltk.corpus import stopwords

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split

from sklearn.naive_bayes import MultinomialNB, ComplementNB
from sklearn.linear_model import LogisticRegression

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix
)


# =========================================
# STEP 1: LOAD DATASET
# =========================================

file_path = "dataset/sms+spam+collection/SMSSpamCollection"

data = pd.read_csv(
    file_path,
    sep="\t",
    header=None,
    names=["label", "message"]
)

print("Dataset loaded successfully!")


# =========================================
# STEP 2: CONVERT LABELS
# =========================================

data["label"] = data["label"].map({
    "ham": 0,
    "spam": 1
})


# =========================================
# STEP 3: REMOVE DUPLICATES
# =========================================

data = data.drop_duplicates().reset_index(drop=True)

print("Total messages:", len(data))


# =========================================
# STEP 4: LOAD STOPWORDS
# =========================================

stop_words = set(stopwords.words("english"))

# Preserve important negation words
stop_words = stop_words - {"no", "nor", "not"}


# =========================================
# STEP 5: MESSAGE CLEANING
# =========================================

def clean_message(message):

    message = str(message).lower()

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


data["cleaned_message"] = data["message"].apply(
    clean_message
)


# =========================================
# STEP 6: SEPARATE INPUT AND OUTPUT
# =========================================

X = data["cleaned_message"]
y = data["label"]


# =========================================
# STEP 7: TRAIN / VALIDATION / TEST SPLIT
# =========================================

X_train_val, X_test, y_train_val, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

X_train, X_val, y_train, y_val = train_test_split(
    X_train_val,
    y_train_val,
    test_size=0.25,
    random_state=42,
    stratify=y_train_val
)

print("\nDataset split:")

print("Training messages:", len(X_train))
print("Validation messages:", len(X_val))
print("Testing messages:", len(X_test))


# =========================================
# STEP 8: TF-IDF VECTORIZER
# =========================================

vectorizer = TfidfVectorizer(
    max_features=15000,
    ngram_range=(1, 2),
    min_df=2,
    sublinear_tf=True
)

X_train_tfidf = vectorizer.fit_transform(X_train)

X_val_tfidf = vectorizer.transform(X_val)

X_test_tfidf = vectorizer.transform(X_test)


# =========================================
# STEP 9: DEFINE MODELS
# =========================================

models = {

    "Multinomial NB alpha 0.5": MultinomialNB(
        alpha=0.5
    ),

    "Multinomial NB alpha 1.0": MultinomialNB(
        alpha=1.0
    ),

    "Complement NB": ComplementNB(
        alpha=0.5
    ),

    "Logistic Regression C=0.5": LogisticRegression(
        C=0.5,
        max_iter=2000,
        random_state=42
    ),

    "Logistic Regression C=1.0": LogisticRegression(
        C=1.0,
        max_iter=2000,
        random_state=42
    ),

    "Logistic Regression C=2.0": LogisticRegression(
        C=2.0,
        max_iter=2000,
        random_state=42
    )

}


# =========================================
# STEP 10: THRESHOLD SETTINGS
# =========================================

MIN_SPAM_PRECISION = 0.85

thresholds = np.arange(
    0.05,
    0.96,
    0.01
)

validation_results = {}


# =========================================
# STEP 11: TRAIN & VALIDATE MODELS
# =========================================

for name, model in models.items():

    print("\n" + "=" * 60)
    print("MODEL:", name)
    print("=" * 60)

    model.fit(
        X_train_tfidf,
        y_train
    )

    probabilities = model.predict_proba(
        X_val_tfidf
    )

    spam_index = list(model.classes_).index(1)

    spam_probabilities = probabilities[:, spam_index]

    best_result = None

    for threshold in thresholds:

        predictions = (
            spam_probabilities >= threshold
        ).astype(int)

        precision = precision_score(
            y_val,
            predictions,
            zero_division=0
        )

        recall = recall_score(
            y_val,
            predictions,
            zero_division=0
        )

        f1 = f1_score(
            y_val,
            predictions,
            zero_division=0
        )

        if precision >= MIN_SPAM_PRECISION:

            result = {
                "threshold": float(threshold),
                "precision": precision,
                "recall": recall,
                "f1": f1
            }

            if best_result is None or (
                result["f1"],
                result["precision"],
                result["recall"]
            ) > (
                best_result["f1"],
                best_result["precision"],
                best_result["recall"]
            ):

                best_result = result

    if best_result is None:

        print(
            "No threshold satisfied minimum precision."
        )

        continue

    validation_results[name] = {
        "model": model,
        **best_result
    }

    print(
        "Threshold:",
        round(best_result["threshold"], 2)
    )

    print(
        "Spam Precision:",
        round(best_result["precision"] * 100, 2),
        "%"
    )

    print(
        "Spam Recall:",
        round(best_result["recall"] * 100, 2),
        "%"
    )

    print(
        "Spam F1:",
        round(best_result["f1"] * 100, 2),
        "%"
    )


# =========================================
# STEP 12: SELECT BEST MODEL
# =========================================

if not validation_results:

    raise RuntimeError(
        "No model met the minimum precision requirement."
    )

best_name = max(
    validation_results,
    key=lambda name: (
        validation_results[name]["f1"],
        validation_results[name]["precision"],
        validation_results[name]["recall"]
    )
)

best_result = validation_results[best_name]

best_model = best_result["model"]

best_threshold = best_result["threshold"]

print("\n" + "=" * 60)
print("SELECTED MODEL:", best_name)
print("SELECTED THRESHOLD:", round(best_threshold, 2))
print("=" * 60)


# =========================================
# STEP 13: FINAL TEST EVALUATION
# =========================================

test_probabilities = best_model.predict_proba(
    X_test_tfidf
)

spam_index = list(best_model.classes_).index(1)

spam_probabilities = test_probabilities[:, spam_index]

test_predictions = (
    spam_probabilities >= best_threshold
).astype(int)


test_accuracy = accuracy_score(
    y_test,
    test_predictions
)

test_precision = precision_score(
    y_test,
    test_predictions,
    zero_division=0
)

test_recall = recall_score(
    y_test,
    test_predictions,
    zero_division=0
)

test_f1 = f1_score(
    y_test,
    test_predictions,
    zero_division=0
)


print("\nFINAL TEST RESULTS")

print(
    "Accuracy:",
    round(test_accuracy * 100, 2),
    "%"
)

print(
    "Spam Precision:",
    round(test_precision * 100, 2),
    "%"
)

print(
    "Spam Recall:",
    round(test_recall * 100, 2),
    "%"
)

print(
    "Spam F1 Score:",
    round(test_f1 * 100, 2),
    "%"
)

print("\nConfusion Matrix:")

print(
    confusion_matrix(
        y_test,
        test_predictions,
        labels=[0, 1]
    )
)


# =========================================
# STEP 14: SAVE MODEL AND VECTORIZER
# =========================================

best_model.spam_threshold_ = best_threshold

joblib.dump(
    best_model,
    "spam_model.pkl"
)

joblib.dump(
    vectorizer,
    "tfidf_vectorizer.pkl"
)

print("\nModel saved successfully!")

print("Vectorizer saved successfully!")

print(
    "Saved Spam threshold:",
    round(best_threshold, 2)
)


# =========================================
# STEP 15: TEST A SAMPLE MESSAGE
# =========================================

test_message = "Congratulations! You got 10000 price"

cleaned_message = clean_message(
    test_message
)

message_vector = vectorizer.transform(
    [cleaned_message]
)

sample_probabilities = best_model.predict_proba(
    message_vector
)[0]

spam_index = list(best_model.classes_).index(1)

ham_index = list(best_model.classes_).index(0)

spam_probability = sample_probabilities[spam_index]

ham_probability = sample_probabilities[ham_index]

prediction = (
    1 if spam_probability >= best_threshold else 0
)

print("\n" + "=" * 60)
print("MESSAGE DIAGNOSTICS")
print("=" * 60)

print("Original:", test_message)

print("Cleaned:", cleaned_message)

print(
    "Prediction:",
    "Spam" if prediction == 1 else "Ham"
)

print(
    "Spam probability:",
    round(spam_probability * 100, 2),
    "%"
)

print(
    "Ham probability:",
    round(ham_probability * 100, 2),
    "%"
)

print(
    "Threshold:",
    round(best_threshold * 100, 2),
    "%"
)

print("\nExperiment completed successfully!")
